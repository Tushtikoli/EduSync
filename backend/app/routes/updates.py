# EduSync - Campus Updates routes
# Everyone logged in can read and post (photo + caption).
# 24 hours or permanent. Teacher can delete any update. Student only own.

import uuid
from datetime import datetime, timedelta
from pathlib import Path
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User, UserRole
from app.models.campus_update import CampusUpdate

router = APIRouter(prefix="/updates", tags=["Campus Updates"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "updates"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_BYTES = 5 * 1024 * 1024  # 5 MB
EXT_FOR_TYPE = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}


class UpdateOut(BaseModel):
    id: UUID
    caption: str
    image_url: str
    event_title: Optional[str] = None
    permanent: bool
    created_at: datetime
    expires_at: Optional[datetime] = None
    author_id: UUID
    author_name: str
    author_role: str
    can_delete: bool


def _looks_like_image(data: bytes) -> bool:
    # Check the real file bytes, not only the name the browser sent
    return (
        data[:3] == b"\xff\xd8\xff"                          # jpeg
        or data[:8] == b"\x89PNG\r\n\x1a\n"                  # png
        or data[:4] == b"GIF8"                               # gif
        or (data[:4] == b"RIFF" and data[8:12] == b"WEBP")   # webp
    )


def _is_teacher(user: User) -> bool:
    return user.role == UserRole.TEACHER


def _is_staff(user: User) -> bool:
    return user.role in (UserRole.TEACHER, UserRole.ADMIN)


def _remove_file(name: str) -> None:
    try:
        (UPLOAD_DIR / Path(name).name).unlink(missing_ok=True)
    except OSError:
        pass


def _to_out(row: CampusUpdate, author: User, me: User) -> UpdateOut:
    return UpdateOut(
        id=row.id,
        caption=row.caption,
        image_url=f"/uploads/updates/{row.image_path}",
        event_title=row.event_title,
        permanent=row.permanent,
        created_at=row.created_at,
        expires_at=row.expires_at,
        author_id=row.author_id,
        author_name=author.full_name,
        author_role="Admin" if author.role == UserRole.ADMIN else ("Teacher" if _is_teacher(author) else "Student"),
        can_delete=_is_staff(me) or row.author_id == me.id,
    )


@router.get("", response_model=List[UpdateOut])
def list_updates(
    db: Session = Depends(get_db),
    me: User = Depends(get_current_user),
):
    now = datetime.utcnow()

    # Clean up expired updates (file + row)
    old = (
        db.query(CampusUpdate)
        .filter(CampusUpdate.expires_at.isnot(None), CampusUpdate.expires_at <= now)
        .all()
    )
    for row in old:
        _remove_file(row.image_path)
        db.delete(row)
    if old:
        db.commit()

    rows = (
        db.query(CampusUpdate, User)
        .join(User, User.id == CampusUpdate.author_id)
        .order_by(CampusUpdate.created_at.desc())
        .limit(60)
        .all()
    )
    return [_to_out(r, u, me) for r, u in rows]


@router.post("", response_model=UpdateOut, status_code=status.HTTP_201_CREATED)
async def create_update(
    caption: str = Form(...),
    permanent: bool = Form(False),
    event_title: Optional[str] = Form(None),
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    me: User = Depends(get_current_user),
):
    caption = caption.strip()
    if not caption or len(caption) > 300:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Write a short description (max 300 letters)")

    ext = EXT_FOR_TYPE.get((image.content_type or "").lower())
    if not ext:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Only JPG, PNG, WEBP or GIF photos")

    data = await image.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "Photo too big. Max 5 MB")
    if not _looks_like_image(data):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This file is not a real photo")

    name = f"{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / name).write_bytes(data)

    title = (event_title or "").strip()[:120] or None
    now = datetime.utcnow()
    row = CampusUpdate(
        author_id=me.id,
        caption=caption,
        image_path=name,
        event_title=title,
        permanent=permanent,
        created_at=now,
        expires_at=None if permanent else now + timedelta(hours=24),
    )
    try:
        db.add(row)
        db.commit()
        db.refresh(row)
    except Exception:
        db.rollback()
        _remove_file(name)  # do not leave a photo with no database row
        raise
    return _to_out(row, me, me)


@router.delete("/{update_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_update(
    update_id: UUID,
    db: Session = Depends(get_db),
    me: User = Depends(get_current_user),
):
    row = db.query(CampusUpdate).filter(CampusUpdate.id == update_id).first()
    if not row:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Update not found")
    if not (_is_staff(me) or row.author_id == me.id):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can delete only your own update")
    _remove_file(row.image_path)
    db.delete(row)
    db.commit()
