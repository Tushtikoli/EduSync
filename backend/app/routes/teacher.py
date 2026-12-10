# EduSync - Teacher routes: dashboard, flags, marksheets

from datetime import datetime
from uuid import UUID
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_teacher
from app.models.user import User, UserRole
from app.models.event import Event, EventRSVP
from app.models.flag import Flag
from app.models.marksheet import Marksheet, Mark
from app.schemas.teacher import (
    FlagCreate, FlagAction, FlagOut,
    MarksheetCreate, MarksheetOut, MarksUpload,
)
from app.services.moderation import count_strikes, raise_flag

router = APIRouter(prefix="/teacher", tags=["Teacher"])


# ---------------- Flags ----------------
def _flag_out(db: Session, f: Flag, student_name: str) -> FlagOut:
    return FlagOut(
        id=f.id,
        student_id=f.student_id,
        student_name=student_name,
        reason=f.reason,
        strikes=min(count_strikes(db, f.student_id), 3),
        status=f.status,
        created_at=f.created_at,
    )


def _open_flags(db: Session, limit: int = 50) -> List[FlagOut]:
    rows = (
        db.query(Flag, User)
        .join(User, User.id == Flag.student_id)
        .filter(Flag.status == "open")
        .order_by(Flag.created_at.desc())
        .limit(limit)
        .all()
    )
    return [_flag_out(db, f, u.full_name) for f, u in rows]


@router.get("/flags", response_model=List[FlagOut])
def list_flags(db: Session = Depends(get_db), teacher: User = Depends(require_teacher)):
    return _open_flags(db)


@router.post("/flags", response_model=FlagOut, status_code=status.HTTP_201_CREATED)
def create_flag(
    data: FlagCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_teacher),
):
    student = db.query(User).filter(User.id == data.student_id, User.role == UserRole.STUDENT).first()
    if not student:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Student not found")
    flag = raise_flag(db, student.id, data.reason, source="teacher")
    return _flag_out(db, flag, student.full_name)


@router.post("/flags/{flag_id}/action", response_model=FlagOut)
def act_on_flag(
    flag_id: UUID,
    data: FlagAction,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_teacher),
):
    flag = db.query(Flag).filter(Flag.id == flag_id).first()
    if not flag:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Flag not found")
    student = db.query(User).filter(User.id == flag.student_id).first()

    if data.action == "warn":
        flag.status = "warned"
    elif data.action == "suspend":
        flag.status = "suspended"
        if student:
            student.is_active = False
    else:  # dismiss
        flag.status = "dismissed"

    flag.resolved_by = teacher.id
    flag.resolved_at = datetime.utcnow()
    db.commit()
    db.refresh(flag)
    return _flag_out(db, flag, student.full_name if student else "Unknown")


# ---------------- Marksheets ----------------
def _marksheet_out(db: Session, m: Marksheet) -> MarksheetOut:
    count = db.query(func.count(Mark.id)).filter(Mark.marksheet_id == m.id).scalar() or 0
    return MarksheetOut(
        id=m.id, course=m.course, subject=m.subject, exam_name=m.exam_name,
        max_marks=m.max_marks, status=m.status, entries_count=count, created_at=m.created_at,
    )


def _own_marksheet(db: Session, marksheet_id: UUID, teacher: User) -> Marksheet:
    m = db.query(Marksheet).filter(Marksheet.id == marksheet_id).first()
    if not m:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Marksheet not found")
    if m.teacher_id != teacher.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Not your marksheet")
    return m


@router.get("/marksheets", response_model=List[MarksheetOut])
def list_marksheets(db: Session = Depends(get_db), teacher: User = Depends(require_teacher)):
    rows = (
        db.query(Marksheet)
        .filter(Marksheet.teacher_id == teacher.id)
        .order_by(Marksheet.created_at.desc())
        .all()
    )
    return [_marksheet_out(db, m) for m in rows]


@router.post("/marksheets", response_model=MarksheetOut, status_code=status.HTTP_201_CREATED)
def create_marksheet(
    data: MarksheetCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_teacher),
):
    m = Marksheet(
        teacher_id=teacher.id, course=data.course, subject=data.subject,
        exam_name=data.exam_name, max_marks=data.max_marks, status="pending",
    )
    db.add(m)
    db.commit()
    db.refresh(m)
    return _marksheet_out(db, m)


@router.post("/marksheets/{marksheet_id}/marks", response_model=MarksheetOut)
def upload_marks(
    marksheet_id: UUID,
    data: MarksUpload,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_teacher),
):
    m = _own_marksheet(db, marksheet_id, teacher)

    for entry in data.entries:
        if entry.marks_obtained > m.max_marks:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                f"Marks cannot be more than {m.max_marks}",
            )

    student_ids = [e.student_id for e in data.entries]
    valid = {
        row[0]
        for row in db.query(User.id)
        .filter(User.id.in_(student_ids), User.role == UserRole.STUDENT)
        .all()
    }
    if len(valid) != len(set(student_ids)):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Some student ids are not valid students")

    # Replace old marks with new
    db.query(Mark).filter(Mark.marksheet_id == m.id).delete()
    for entry in data.entries:
        db.add(Mark(marksheet_id=m.id, student_id=entry.student_id, marks_obtained=entry.marks_obtained))
    m.status = "published"
    db.commit()
    db.refresh(m)
    return _marksheet_out(db, m)


@router.get("/students")
def list_students(db: Session = Depends(get_db), teacher: User = Depends(require_teacher)):
    """Students list, so teacher can pick who gets marks."""
    rows = (
        db.query(User)
        .filter(User.role == UserRole.STUDENT, User.is_active == True)  # noqa: E712
        .order_by(User.full_name.asc())
        .all()
    )
    return [{"id": str(u.id), "full_name": u.full_name, "email": u.email} for u in rows]


# ---------------- Dashboard ----------------
@router.get("/dashboard")
def teacher_dashboard(db: Session = Depends(get_db), teacher: User = Depends(require_teacher)):
    marksheets_pending = (
        db.query(func.count(Marksheet.id))
        .filter(Marksheet.teacher_id == teacher.id, Marksheet.status == "pending")
        .scalar() or 0
    )

    events = (
        db.query(Event)
        .filter(Event.created_by == teacher.id, Event.event_date >= datetime.utcnow())
        .order_by(Event.event_date.asc())
        .limit(5)
        .all()
    )
    upcoming_events = []
    for e in events:
        taken = db.query(func.count(EventRSVP.id)).filter(EventRSVP.event_id == e.id).scalar() or 0
        upcoming_events.append({
            "id": str(e.id),
            "title": e.title,
            "event_date": e.event_date.isoformat(),
            "location": e.location,
            "seats_taken": taken,
            "seat_limit": e.seat_limit,
        })

    return {
        "teacher_name": teacher.full_name,
        "marksheets_pending": marksheets_pending,
        "flags": [f.model_dump(mode="json") for f in _open_flags(db, limit=5)],
        "upcoming_events": upcoming_events,
        # Need attendance + timetable files to make these real. Next step.
        "classes_today": None,
        "class_attendance": None,
        "live_classes": None,
    }
