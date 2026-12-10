# EduSync - Marksheet models
# status: pending | published

import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class Marksheet(Base):
    __tablename__ = "marksheets"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    teacher_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    course = Column(String(50), nullable=False)      # e.g. "BSc IT", "BCom"
    subject = Column(String(100), nullable=False)
    exam_name = Column(String(100), nullable=False)
    max_marks = Column(Integer, nullable=False, default=100)
    status = Column(String(20), nullable=False, default="pending", index=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Mark(Base):
    __tablename__ = "marks"
    __table_args__ = (UniqueConstraint("marksheet_id", "student_id", name="uq_marksheet_student"),)

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    marksheet_id = Column(UUID(as_uuid=True), ForeignKey("marksheets.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    marks_obtained = Column(Float, nullable=False)
