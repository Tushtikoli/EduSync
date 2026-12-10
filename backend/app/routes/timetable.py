import re
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, field_validator
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_role
from app.models.timetable import TimetableSlot, DayOfWeek
from app.models.user import User, UserRole

router = APIRouter(prefix="/timetable", tags=["Timetable"])

# Only these 2 departments for now. Add more here later.
DEPARTMENTS = ["BSc IT", "BCom"]
TIME_RE = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")

# Teacher and admin can change timetable
require_staff = require_role(UserRole.TEACHER, UserRole.ADMIN)


class TimetableResponse(BaseModel):
    id: uuid.UUID
    day: str
    start_time: str
    end_time: str
    subject: str
    teacher_name: str
    room: str
    department: str
    semester: int

    class Config:
        from_attributes = True


class SlotCreate(BaseModel):
    day: DayOfWeek
    start_time: str
    end_time: str
    subject: str
    teacher_name: str
    room: str
    department: str
    semester: int = 5

    @field_validator("start_time", "end_time")
    @classmethod
    def check_time(cls, v):
        if not TIME_RE.match(v):
            raise ValueError("Time must look like 09:00")
        return v

    @field_validator("subject", "teacher_name", "room")
    @classmethod
    def not_blank(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Cannot be empty")
        return v

    @field_validator("department")
    @classmethod
    def check_dept(cls, v):
        if v not in DEPARTMENTS:
            raise ValueError("Department must be one of: " + ", ".join(DEPARTMENTS))
        return v

    @field_validator("semester")
    @classmethod
    def check_sem(cls, v):
        if not 1 <= v <= 6:
            raise ValueError("Semester must be 1 to 6")
        return v


@router.get("/departments")
def list_departments():
    return DEPARTMENTS


@router.get("/today", response_model=List[TimetableResponse])
def get_today_timetable(
    department: str = "BSc IT",
    semester: int = 5,
    db: Session = Depends(get_db),
):
    today = DayOfWeek[
        ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SATURDAY"][
            __import__("datetime").datetime.now().weekday()
        ]
    ]
    return (
        db.query(TimetableSlot)
        .filter(
            TimetableSlot.day == today,
            TimetableSlot.department == department,
            TimetableSlot.semester == semester,
        )
        .order_by(TimetableSlot.start_time)
        .all()
    )


@router.get("/week", response_model=List[TimetableResponse])
def get_week_timetable(
    department: str = "BSc IT",
    semester: int = 5,
    db: Session = Depends(get_db),
):
    return (
        db.query(TimetableSlot)
        .filter(TimetableSlot.department == department, TimetableSlot.semester == semester)
        .order_by(TimetableSlot.day, TimetableSlot.start_time)
        .all()
    )


# ---------- Teacher / Admin ----------
@router.post("", response_model=TimetableResponse, status_code=status.HTTP_201_CREATED)
def add_slot(
    data: SlotCreate,
    db: Session = Depends(get_db),
    staff: User = Depends(require_staff),
):
    if data.end_time <= data.start_time:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "End time must be after start time")

    # Block overlap in same department, semester, day
    same_day = (
        db.query(TimetableSlot)
        .filter(
            TimetableSlot.department == data.department,
            TimetableSlot.semester == data.semester,
            TimetableSlot.day == data.day,
        )
        .all()
    )
    for s in same_day:
        if data.start_time < s.end_time and s.start_time < data.end_time:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST,
                f"Clash with {s.subject} ({s.start_time}-{s.end_time})",
            )

    slot = TimetableSlot(**data.model_dump())
    db.add(slot)
    db.commit()
    db.refresh(slot)
    return slot


@router.delete("/{slot_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_slot(
    slot_id: uuid.UUID,
    db: Session = Depends(get_db),
    staff: User = Depends(require_staff),
):
    slot = db.query(TimetableSlot).filter(TimetableSlot.id == slot_id).first()
    if not slot:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Slot not found")
    db.delete(slot)
    db.commit()


@router.post("/seed")
def seed_timetable(db: Session = Depends(get_db)):
    # Safe now: run only once. Second run does nothing.
    if db.query(TimetableSlot).filter(TimetableSlot.department == "BSc IT").first():
        return {"message": "Already seeded. Nothing added."}
    rows = [
        ("MONDAY", "09:00", "10:00", "Data Structures", "Prof. Sharma", "Lab 2"),
        ("MONDAY", "11:00", "12:00", "Web Technology", "Prof. Mehta", "Room 301"),
        ("MONDAY", "13:00", "14:00", "Database Management", "Prof. Joshi", "Room 205"),
        ("TUESDAY", "09:00", "10:00", "Software Engineering", "Prof. Khan", "Room 102"),
        ("TUESDAY", "11:00", "12:00", "Data Structures", "Prof. Sharma", "Lab 2"),
        ("WEDNESDAY", "09:00", "10:00", "Web Technology", "Prof. Mehta", "Room 301"),
        ("WEDNESDAY", "11:00", "12:00", "Database Management", "Prof. Joshi", "Room 205"),
        ("THURSDAY", "09:00", "10:00", "Software Engineering", "Prof. Khan", "Room 102"),
        ("THURSDAY", "11:00", "12:00", "Data Structures", "Prof. Sharma", "Lab 2"),
        ("FRIDAY", "09:00", "10:00", "Web Technology", "Prof. Mehta", "Room 301"),
        ("FRIDAY", "11:00", "12:00", "Database Management", "Prof. Joshi", "Room 205"),
        ("SATURDAY", "09:00", "10:00", "Software Engineering", "Prof. Khan", "Room 102"),
    ]
    for d, st, en, sub, t, r in rows:
        db.add(TimetableSlot(day=DayOfWeek[d], start_time=st, end_time=en, subject=sub,
                             teacher_name=t, room=r, department="BSc IT", semester=5))
    db.commit()
    return {"message": "Timetable seeded successfully"}


@router.post("/seed-bcom")
def seed_bcom(
    db: Session = Depends(get_db),
    staff: User = Depends(require_staff),
):
    # Sample BCom week. Run only once. Teacher can edit after.
    if db.query(TimetableSlot).filter(TimetableSlot.department == "BCom").first():
        return {"message": "BCom already has classes. Nothing added."}
    rows = [
        ("MONDAY", "09:00", "10:00", "Financial Accounting", "Prof. Desai", "Room 101"),
        ("MONDAY", "11:00", "12:00", "Business Law", "Prof. Nair", "Room 104"),
        ("MONDAY", "13:00", "14:00", "Cost Accounting", "Prof. Iyer", "Room 105"),
        ("TUESDAY", "09:00", "10:00", "Taxation", "Prof. Kulkarni", "Room 101"),
        ("TUESDAY", "11:00", "12:00", "Financial Accounting", "Prof. Desai", "Room 101"),
        ("WEDNESDAY", "09:00", "10:00", "Business Economics", "Prof. Rao", "Room 103"),
        ("WEDNESDAY", "11:00", "12:00", "Cost Accounting", "Prof. Iyer", "Room 105"),
        ("THURSDAY", "09:00", "10:00", "Business Law", "Prof. Nair", "Room 104"),
        ("THURSDAY", "11:00", "12:00", "Taxation", "Prof. Kulkarni", "Room 101"),
        ("FRIDAY", "09:00", "10:00", "Business Economics", "Prof. Rao", "Room 103"),
        ("FRIDAY", "11:00", "12:00", "Auditing", "Prof. Shah", "Room 102"),
        ("SATURDAY", "09:00", "10:00", "Auditing", "Prof. Shah", "Room 102"),
    ]
    for d, st, en, sub, t, r in rows:
        db.add(TimetableSlot(day=DayOfWeek[d], start_time=st, end_time=en, subject=sub,
                             teacher_name=t, room=r, department="BCom", semester=5))
    db.commit()
    return {"message": "BCom timetable added"}
