# EduSync - Event routes
# Teacher makes events. Student reserves a seat. One seat per student.

from datetime import datetime, timezone
from uuid import UUID
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_teacher, require_student
from app.models.user import User, UserRole
from app.models.event import Event, EventRSVP
from app.schemas.teacher import EventCreate, EventUpdate, EventOut, ReservationOut

router = APIRouter(prefix="/events", tags=["Events"])


def require_staff(user: User = Depends(get_current_user)) -> User:
    if user.role not in (UserRole.TEACHER, UserRole.ADMIN):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Teachers and admin only")
    return user


def _naive_utc(dt: datetime) -> datetime:
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def _seats_taken(db: Session, event_id) -> int:
    return db.query(func.count(EventRSVP.id)).filter(EventRSVP.event_id == event_id).scalar() or 0


def _to_out(db: Session, e: Event, user_id=None) -> EventOut:
    taken = _seats_taken(db, e.id)
    reserved = False
    if user_id:
        reserved = (
            db.query(EventRSVP.id)
            .filter(EventRSVP.event_id == e.id, EventRSVP.student_id == user_id)
            .first()
            is not None
        )
    return EventOut(
        id=e.id,
        title=e.title,
        description=e.description,
        location=e.location,
        event_date=e.event_date,
        seat_limit=e.seat_limit,
        seats_taken=taken,
        seats_left=max(e.seat_limit - taken, 0),
        created_by=e.created_by,
        i_reserved=reserved,
    )


def _get_own_event(db: Session, event_id: UUID, teacher: User) -> Event:
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Event not found")
    if event.created_by != teacher.id and teacher.role != UserRole.ADMIN:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can manage only your own events")
    return event


# ---------- Anyone logged in ----------
@router.get("", response_model=List[EventOut])
def list_events(
    mine: bool = False,
    include_past: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    q = db.query(Event)
    if not include_past:
        q = q.filter(Event.event_date >= datetime.utcnow())
    if mine:
        q = q.filter(Event.created_by == user.id)
    events = q.order_by(Event.event_date.asc()).all()
    return [_to_out(db, e, user.id) for e in events]


# ---------- Teacher ----------
@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED)
def create_event(
    data: EventCreate,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_staff),
):
    event = Event(
        title=data.title,
        description=data.description,
        location=data.location,
        event_date=_naive_utc(data.event_date),
        seat_limit=data.seat_limit,
        created_by=teacher.id,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return _to_out(db, event, teacher.id)


@router.put("/{event_id}", response_model=EventOut)
def update_event(
    event_id: UUID,
    data: EventUpdate,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_staff),
):
    event = _get_own_event(db, event_id, teacher)
    changes = data.model_dump(exclude_unset=True)

    if "seat_limit" in changes and changes["seat_limit"] is not None:
        if changes["seat_limit"] < _seats_taken(db, event.id):
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Seat limit is lower than seats already reserved")
    if "event_date" in changes and changes["event_date"] is not None:
        changes["event_date"] = _naive_utc(changes["event_date"])

    for key, value in changes.items():
        if value is not None:
            setattr(event, key, value)

    db.commit()
    db.refresh(event)
    return _to_out(db, event, teacher.id)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_staff),
):
    event = _get_own_event(db, event_id, teacher)
    db.query(EventRSVP).filter(EventRSVP.event_id == event.id).delete()
    db.delete(event)
    db.commit()


@router.get("/{event_id}/reservations", response_model=List[ReservationOut])
def list_reservations(
    event_id: UUID,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_staff),
):
    event = _get_own_event(db, event_id, teacher)
    rows = (
        db.query(EventRSVP, User)
        .join(User, User.id == EventRSVP.student_id)
        .filter(EventRSVP.event_id == event.id)
        .order_by(EventRSVP.created_at.asc())
        .all()
    )
    return [
        ReservationOut(
            student_id=u.id,
            student_name=u.full_name,
            student_email=u.email,
            reserved_at=r.created_at,
        )
        for r, u in rows
    ]


# ---------- Student ----------
@router.post("/{event_id}/rsvp", response_model=EventOut)
def reserve_seat(
    event_id: UUID,
    db: Session = Depends(get_db),
    student: User = Depends(require_student),
):
    # Lock the event row so two students cannot grab the last seat together
    event = db.query(Event).filter(Event.id == event_id).with_for_update().first()
    if not event:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Event not found")
    if event.event_date < datetime.utcnow():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Event is already over")

    already = (
        db.query(EventRSVP.id)
        .filter(EventRSVP.event_id == event.id, EventRSVP.student_id == student.id)
        .first()
    )
    if already:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "You already reserved a seat")

    if _seats_taken(db, event.id) >= event.seat_limit:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Event is full")

    db.add(EventRSVP(event_id=event.id, student_id=student.id))
    db.commit()
    db.refresh(event)
    return _to_out(db, event, student.id)


@router.delete("/{event_id}/rsvp", response_model=EventOut)
def cancel_seat(
    event_id: UUID,
    db: Session = Depends(get_db),
    student: User = Depends(require_student),
):
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Event not found")

    db.query(EventRSVP).filter(
        EventRSVP.event_id == event.id, EventRSVP.student_id == student.id
    ).delete()
    db.commit()
    return _to_out(db, event, student.id)
