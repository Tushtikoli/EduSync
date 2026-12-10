# EduSync - Admin tables: departments, fees, teacher attendance, complaints, office tasks
# Tables are made by Base.metadata.create_all in main.py. No old table is touched.

import uuid
from datetime import datetime
from sqlalchemy import (
    Column, String, Text, Date, DateTime, Numeric, ForeignKey, UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


def _id():
    return Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)


class Department(Base):
    __tablename__ = "departments"
    id = _id()
    name = Column(String(120), unique=True, nullable=False)
    head_name = Column(String(120))
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class Fee(Base):
    __tablename__ = "fees"
    id = _id()
    student_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, index=True)
    title = Column(String(150), nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    paid_amount = Column(Numeric(10, 2), nullable=False, default=0)
    due_date = Column(Date)
    created_at = Column(DateTime, default=datetime.utcnow)


class FeePayment(Base):
    __tablename__ = "fee_payments"
    id = _id()
    fee_id = Column(UUID(as_uuid=True), ForeignKey("fees.id", ondelete="CASCADE"),
                    nullable=False, index=True)
    amount = Column(Numeric(10, 2), nullable=False)
    paid_at = Column(DateTime, default=datetime.utcnow, index=True)


class TeacherAttendance(Base):
    __tablename__ = "teacher_attendance"
    __table_args__ = (UniqueConstraint("teacher_id", "day", name="uq_teacher_day"),)
    id = _id()
    teacher_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, index=True)
    day = Column(Date, nullable=False, index=True)
    status = Column(String(10), nullable=False)  # present | absent | leave
    note = Column(String(255))


class Complaint(Base):
    __tablename__ = "complaints"
    id = _id()
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, index=True)
    title = Column(String(150), nullable=False)
    body = Column(Text, nullable=False)
    status = Column(String(15), nullable=False, default="open")  # open | in_progress | resolved
    admin_reply = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class OfficeTask(Base):
    __tablename__ = "office_tasks"
    id = _id()
    title = Column(String(150), nullable=False)
    description = Column(Text)
    assigned_to = Column(String(120))
    status = Column(String(10), nullable=False, default="todo")  # todo | doing | done
    due_date = Column(Date)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
