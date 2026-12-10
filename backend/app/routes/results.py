from datetime import datetime
from uuid import UUID
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import require_teacher, get_current_user
from app.models.user import User
from app.models.result import ResultSheet, ResultEntry

router = APIRouter(prefix="/results", tags=["Results"])
PASS_PERCENT = 35


class SheetCreate(BaseModel):
    department: str
    semester: str
    exam_name: str


class EntryIn(BaseModel):
    student_id: UUID
    subject: str
    marks_obtained: float
    max_marks: float = 100
    kt: bool = False


class EntriesSave(BaseModel):
    entries: List[EntryIn]


def _sheet_out(db: Session, s: ResultSheet):
    rows = db.query(ResultEntry).filter(ResultEntry.sheet_id == s.id).all()
    return {
        "id": str(s.id), "department": s.department, "semester": s.semester,
        "exam_name": s.exam_name, "status": s.status,
        "entries": [{
            "student_id": str(e.student_id), "subject": e.subject,
            "marks_obtained": e.marks_obtained, "max_marks": e.max_marks, "kt": e.kt,
        } for e in rows],
    }


def _get_sheet(db: Session, sheet_id: UUID) -> ResultSheet:
    s = db.query(ResultSheet).filter(ResultSheet.id == sheet_id).first()
    if not s:
        raise HTTPException(404, "Result sheet not found")
    return s


@router.post("/teacher/sheets")
def open_sheet(data: SheetCreate, db: Session = Depends(get_db), teacher: User = Depends(require_teacher)):
    dept, sem, exam = data.department.strip(), data.semester.strip(), data.exam_name.strip()
    if not dept or not sem or not exam:
        raise HTTPException(400, "Department, semester and exam name needed")
    s = db.query(ResultSheet).filter(
        func.lower(ResultSheet.department) == dept.lower(),
        func.lower(ResultSheet.semester) == sem.lower(),
        func.lower(ResultSheet.exam_name) == exam.lower(),
    ).first()
    if not s:
        s = ResultSheet(teacher_id=teacher.id, department=dept, semester=sem, exam_name=exam, status="draft")
        db.add(s)
        db.commit()
        db.refresh(s)
    return _sheet_out(db, s)


@router.get("/teacher/sheets")
def list_sheets(db: Session = Depends(get_db), teacher: User = Depends(require_teacher)):
    rows = db.query(ResultSheet).order_by(ResultSheet.created_at.desc()).all()
    return [{"id": str(s.id), "department": s.department, "semester": s.semester,
             "exam_name": s.exam_name, "status": s.status} for s in rows]


@router.put("/teacher/sheets/{sheet_id}/entries")
def save_entries(sheet_id: UUID, data: EntriesSave, db: Session = Depends(get_db),
                 teacher: User = Depends(require_teacher)):
    s = _get_sheet(db, sheet_id)
    for e in data.entries:
        if e.max_marks <= 0 or e.marks_obtained < 0 or e.marks_obtained > e.max_marks:
            raise HTTPException(400, f"Bad marks for {e.subject}: must be 0 to {e.max_marks}")
    db.query(ResultEntry).filter(ResultEntry.sheet_id == s.id).delete()
    for e in data.entries:
        db.add(ResultEntry(sheet_id=s.id, student_id=e.student_id, subject=e.subject.strip(),
                           marks_obtained=e.marks_obtained, max_marks=e.max_marks, kt=e.kt))
    db.commit()
    return _sheet_out(db, s)


@router.post("/teacher/sheets/{sheet_id}/publish")
def publish_sheet(sheet_id: UUID, db: Session = Depends(get_db), teacher: User = Depends(require_teacher)):
    s = _get_sheet(db, sheet_id)
    s.status = "published"
    s.published_at = datetime.utcnow()
    db.commit()
    return _sheet_out(db, s)


@router.get("/me")
def my_results(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    sheets = (db.query(ResultSheet).filter(ResultSheet.status == "published")
              .order_by(ResultSheet.published_at.desc()).all())
    out = []
    for s in sheets:
        rows = db.query(ResultEntry).filter(
            ResultEntry.sheet_id == s.id, ResultEntry.student_id == user.id).all()
        if not rows:
            continue
        total = sum(r.marks_obtained for r in rows)
        max_total = sum(r.max_marks for r in rows)
        kt_count = sum(1 for r in rows if r.kt)
        out.append({
            "exam_name": s.exam_name, "department": s.department, "semester": s.semester,
            "total": total, "max_total": max_total,
            "percentage": round(total / max_total * 100, 2) if max_total else 0,
            "kt_count": kt_count,
            "status": "KT" if kt_count else "Pass",
            "subjects": [{"subject": r.subject, "marks_obtained": r.marks_obtained,
                          "max_marks": r.max_marks, "kt": r.kt} for r in rows],
        })
    return out