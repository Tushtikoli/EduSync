# Private chat: only the sender and receiver can read a message.
from collections import Counter
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.chat import ChatMessage, ChatRead
from app.models.user import User, UserRole
from app.services.moderation import MAX_STRIKES, count_strikes, find_bad_words, scan_text

router = APIRouter(prefix="/chat", tags=["Chat"])


class MessageIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


def iso(dt):
    return dt.isoformat() + "Z" if dt else None


def check_clean(db: Session, me: User, text: str):
    """Block foul words. Students get a red flag."""
    if find_bad_words(text):
        if me.role == UserRole.STUDENT:
            scan_text(db, me.id, text)
            n = count_strikes(db, me.id)
            raise HTTPException(400, f"Message blocked. Red flag {n} of {MAX_STRIKES}.")
        raise HTTPException(400, "Message blocked: foul language.")


def unread_info(db: Session, me: User):
    """Count unread messages per sender. Unread = newer than the last time I opened that chat."""
    reads = {r.other_id: r.read_at for r in db.query(ChatRead).filter(ChatRead.user_id == me.id).all()}
    rows = (
        db.query(ChatMessage.sender_id, ChatMessage.created_at, ChatMessage.deleted)
        .filter(ChatMessage.receiver_id == me.id)
        .all()
    )
    counts, newest = Counter(), {}
    for sender_id, created, deleted in rows:
        if deleted:
            continue  # unsent messages do not count
        if created and created > reads.get(sender_id, datetime.min):
            counts[sender_id] += 1
            if sender_id not in newest or created > newest[sender_id]:
                newest[sender_id] = created
    latest = max(newest, key=newest.get) if newest else None
    return counts, latest


@router.get("/users")
def users(db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    people = db.query(User).filter(User.is_active.is_(True)).order_by(User.full_name).all()
    names = Counter(u.full_name.strip().lower() for u in people)
    counts, _ = unread_info(db, me)

    # newest message with each person (for the preview line)
    last = {}
    recent = (
        db.query(ChatMessage)
        .filter(or_(ChatMessage.sender_id == me.id, ChatMessage.receiver_id == me.id))
        .order_by(ChatMessage.created_at.desc())
        .limit(500)
        .all()
    )
    for m in recent:
        other = m.receiver_id if m.sender_id == me.id else m.sender_id
        if other not in last:
            body = "Message unsent" if m.deleted else m.text
            body = body if len(body) <= 40 else body[:40] + "..."
            last[other] = ("You: " + body if m.sender_id == me.id and not m.deleted else body, iso(m.created_at))

    return [
        {"id": str(u.id), "name": u.full_name, "role": u.role.value, "unread": counts.get(u.id, 0),
         "last_text": last.get(u.id, (None, None))[0], "last_at": last.get(u.id, (None, None))[1],
         # email only when two people share a name
         "email": u.email if names[u.full_name.strip().lower()] > 1 else None}
        for u in people if u.id != me.id
    ]


@router.get("/unread")
def unread(db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    counts, latest = unread_info(db, me)
    return {"total": sum(counts.values()), "by_user": {str(k): v for k, v in counts.items()},
            "latest_sender": str(latest) if latest else None}


@router.get("/{other_id}")
def history(other_id: UUID, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    rows = (
        db.query(ChatMessage)
        .filter(or_(
            and_(ChatMessage.sender_id == me.id, ChatMessage.receiver_id == other_id),
            and_(ChatMessage.sender_id == other_id, ChatMessage.receiver_id == me.id),
        ))
        .order_by(ChatMessage.created_at.desc())
        .limit(100)
        .all()
    )
    # opening the chat marks it as read
    mark = db.query(ChatRead).filter(ChatRead.user_id == me.id, ChatRead.other_id == other_id).first()
    if mark:
        mark.read_at = datetime.utcnow()
    else:
        db.add(ChatRead(user_id=me.id, other_id=other_id, read_at=datetime.utcnow()))
    db.commit()
    return [
        {"id": str(m.id), "mine": m.sender_id == me.id,
         "text": "" if m.deleted else m.text, "deleted": bool(m.deleted),
         "edited": m.edited_at is not None, "at": iso(m.created_at)}
        for m in reversed(rows)
    ]


@router.post("/{other_id}")
def send(other_id: UUID, body: MessageIn, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    text = body.text.strip()
    other = db.query(User).filter(User.id == other_id, User.is_active.is_(True)).first()
    if not text or not other or other.id == me.id:
        raise HTTPException(400, "Cannot send this message")
    check_clean(db, me, text)
    db.add(ChatMessage(sender_id=me.id, receiver_id=other.id, text=text))
    db.commit()
    return {"ok": True}


@router.patch("/message/{msg_id}")
def edit(msg_id: UUID, body: MessageIn, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    """Only the sender can edit, and only a message that is not unsent."""
    m = db.query(ChatMessage).filter(ChatMessage.id == msg_id, ChatMessage.sender_id == me.id).first()
    text = body.text.strip()
    if not m or m.deleted or not text:
        raise HTTPException(400, "Cannot edit this message")
    check_clean(db, me, text)
    m.text = text
    m.edited_at = datetime.utcnow()
    db.commit()
    return {"ok": True}


@router.delete("/message/{msg_id}")
def unsend(msg_id: UUID, db: Session = Depends(get_db), me: User = Depends(get_current_user)):
    """Unsend for everyone. Only the sender can do it. Text is wiped, a grey note stays."""
    m = db.query(ChatMessage).filter(ChatMessage.id == msg_id, ChatMessage.sender_id == me.id).first()
    if not m:
        raise HTTPException(404, "Message not found")
    m.deleted = True
    m.text = ""
    db.commit()
    return {"ok": True}
