# EduSync - Schemas for events, flags, marksheets

from datetime import datetime
from typing import Literal, Optional, List
from uuid import UUID
from pydantic import BaseModel, Field


# ---------- Events ----------
class EventCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None
    location: Optional[str] = None
    event_date: datetime
    seat_limit: int = Field(default=60, ge=1, le=10000)


class EventUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    location: Optional[str] = None
    event_date: Optional[datetime] = None
    seat_limit: Optional[int] = Field(default=None, ge=1, le=10000)


class EventOut(BaseModel):
    id: UUID
    title: str
    description: Optional[str]
    location: Optional[str]
    event_date: datetime
    seat_limit: int
    seats_taken: int
    seats_left: int
    created_by: UUID
    i_reserved: bool = False


class ReservationOut(BaseModel):
    student_id: UUID
    student_name: str
    student_email: str
    reserved_at: datetime


# ---------- Flags ----------
class FlagCreate(BaseModel):
    student_id: UUID
    reason: str = Field(min_length=1, max_length=1000)


class FlagAction(BaseModel):
    action: Literal["warn", "suspend", "dismiss"]


class FlagOut(BaseModel):
    id: UUID
    student_id: UUID
    student_name: str
    reason: str
    strikes: int
    status: str
    created_at: datetime


# ---------- Marksheets ----------
class MarksheetCreate(BaseModel):
    course: str = Field(min_length=1, max_length=50)
    subject: str = Field(min_length=1, max_length=100)
    exam_name: str = Field(min_length=1, max_length=100)
    max_marks: int = Field(default=100, ge=1, le=1000)


class MarksheetOut(BaseModel):
    id: UUID
    course: str
    subject: str
    exam_name: str
    max_marks: int
    status: str
    entries_count: int
    created_at: datetime


class MarkEntry(BaseModel):
    student_id: UUID
    marks_obtained: float = Field(ge=0)


class MarksUpload(BaseModel):
    entries: List[MarkEntry]
