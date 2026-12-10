# EduSync - Assignments
# Teacher: post, list, see submitted/pending, grade (marks + remark), delete.
# Student: list own, upload file (PDF/DOC/DOCX, 10 MB), see marks + remark.

import re
import uuid
from datetime import datetime
from pathlib import Path
from typing import List, Optional, Union

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user, require_student, require_teacher
from app.models.assignment import Assignment, AssignmentStatus, Submission
from app.models.user import User, UserRole

router = APIRouter(prefix="/assignments", tags=["Assignments"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "assignments"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
MAX_BYTES = 10 * 1024 * 1024
ALLOWED_EXT = {".pdf", ".doc", ".docx"}


# ---------- helpers ----------
def _val(v) -> str:
    return str(getattr(v, "value", v) or "")

def _norm(v) -> str:
    return re.sub(r"[^a-z0-9]", "", _val(v).lower())

def _digits(v) -> str:
    return re.sub(r"\D", "", _val(v))

def _name(u) -> str:
    for attr in ("full_name", "name", "username"):
        x = getattr(u, attr, None)
        if x:
            return str(x)
    return str(getattr(u, "email", "Student"))

def _same_class(a: Assignment, dept, sem) -> bool:
    return _norm(a.department) == _norm(dept) and _digits(a.semester) == _digits(sem)

def _students_for(db: Session, a: Assignment) -> List[User]:
    out = []
    for s in db.query(User).filter(User.role == UserRole.STUDENT).all():
        if getattr(s, "is_active", True) is False:
            continue
        d = getattr(s, "department", None)
        if d and _norm(d) != _norm(a.department):
            continue
        sem = getattr(s, "semester", None)
        if sem and _digits(sem) != _digits(a.semester):
            continue
        out.append(s)
    return out

def _a_out(a: Assignment, **extra) -> dict:
    return {
        "id": a.id,
        "title": a.title,
        "description": a.description,
        "subject": a.subject,
        "teacher_name": a.teacher_name,
        "department": a.department,
        "semester": a.semester,
        "deadline": a.deadline,
        "status": _val(a.status),
        "created_at": a.created_at,
        "max_marks": a.max_marks or 10,
        **extra,
    }

def _sub_out(sub: Submission, student=None) -> dict:
    return {
        "id": sub.id,
        "student_id": sub.student_id,
        "student_name": _name(student) if student else "Unknown",
        "student_email": getattr(student, "email", "") if student else "",
        "submitted_at": sub.submitted_at,
        "is_late": bool(sub.is_late),
        "file_name": sub.file_name,
        "has_file": bool(sub.file_path),
        "marks": sub.marks,
        "remark": sub.remark,
        "graded_at": sub.graded_at,
    }

def _get_assignment(db: Session, assignment_id: uuid.UUID) -> Assignment:
    a = db.query(Assignment).filter(Assignment.id == assignment_id).first()
    if not a:
        raise HTTPException(404, "Assignment not found")
    return a

def _looks_real(data: bytes, ext: str) -> bool:
    # Check first bytes so a renamed .exe cannot pass as .pdf
    if ext == ".pdf":
        return data[:1024].find(b"%PDF-") != -1
    if ext == ".docx":
        return data[:4] == b"PK\x03\x04"
    if ext == ".doc":
        return data[:8] == b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"
    return False

def _remove_file(stored_name: Optional[str]):
    if not stored_name:
        return
    try:
        (UPLOAD_DIR / Path(stored_name).name).unlink(missing_ok=True)
    except Exception:
        pass


# ---------- old route (kept so nothing breaks) ----------
class AssignmentResponse(BaseModel):
    id: uuid.UUID
    title: str
    description: Optional[str]
    subject: str
    teacher_name: str
    deadline: datetime
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

@router.get("/", response_model=List[AssignmentResponse])
def get_assignments(
    department: str = "BSc IT",
    semester: str = "5",
    db: Session = Depends(get_db)
):
    assignments = db.query(Assignment).filter(
        Assignment.department == department,
        Assignment.semester == semester,
        Assignment.status == AssignmentStatus.ACTIVE
    ).order_by(Assignment.deadline).all()
    return assignments


# ---------- teacher ----------
class AssignmentCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    subject: str = Field(min_length=1, max_length=100)
    description: Optional[str] = None
    department: str = Field(min_length=1, max_length=100)
    semester: Union[str, int] = "5"
    deadline: datetime
    max_marks: int = Field(default=10, ge=1, le=1000)

@router.post("/")
def create_assignment(body: AssignmentCreate, db: Session = Depends(get_db),
                      user: User = Depends(require_teacher)):
    a = Assignment(
        title=body.title.strip(),
        subject=body.subject.strip(),
        description=(body.description or "").strip() or None,
        teacher_name=_name(user),
        department=body.department.strip(),
        semester=str(body.semester),
        deadline=body.deadline.replace(tzinfo=None),
        max_marks=body.max_marks,
    )
    db.add(a)
    db.commit()
    db.refresh(a)
    return _a_out(a, submitted_count=0, total_students=len(_students_for(db, a)))

@router.get("/teacher")
def teacher_list(department: Optional[str] = None, semester: Optional[str] = None,
                 db: Session = Depends(get_db), user: User = Depends(require_teacher)):
    rows = db.query(Assignment).order_by(Assignment.created_at.desc()).all()
    rows = [a for a in rows
            if (not department or _norm(a.department) == _norm(department))
            and (not semester or _digits(a.semester) == _digits(semester))]
    counts = dict(
        db.query(Submission.assignment_id, func.count(Submission.id))
        .group_by(Submission.assignment_id).all()
    )
    totals = {}
    out = []
    for a in rows:
        key = (_norm(a.department), _digits(a.semester))
        if key not in totals:
            totals[key] = len(_students_for(db, a))
        out.append(_a_out(a, submitted_count=counts.get(a.id, 0), total_students=totals[key]))
    return out

@router.get("/{assignment_id}/submissions")
def list_submissions(assignment_id: uuid.UUID, db: Session = Depends(get_db),
                     user: User = Depends(require_teacher)):
    a = _get_assignment(db, assignment_id)
    subs = db.query(Submission).filter(Submission.assignment_id == a.id) \
             .order_by(Submission.submitted_at).all()
    students = {s.id: s for s in _students_for(db, a)}
    done_ids = set()
    submitted = []
    for sub in subs:
        stu = students.get(sub.student_id) or db.get(User, sub.student_id)
        done_ids.add(sub.student_id)
        submitted.append(_sub_out(sub, stu))
    pending = [
        {"student_id": s.id, "student_name": _name(s), "student_email": getattr(s, "email", "")}
        for sid, s in students.items() if sid not in done_ids
    ]
    pending.sort(key=lambda p: p["student_name"].lower())
    return {"assignment": _a_out(a), "submitted": submitted, "pending": pending}

class GradeIn(BaseModel):
    marks: Optional[float] = Field(default=None, ge=0)
    remark: Optional[str] = Field(default=None, max_length=500)

@router.put("/submissions/{submission_id}/grade")
def grade_submission(submission_id: uuid.UUID, body: GradeIn, db: Session = Depends(get_db),
                     user: User = Depends(require_teacher)):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub:
        raise HTTPException(404, "Submission not found")
    a = _get_assignment(db, sub.assignment_id)
    top = a.max_marks or 10
    if body.marks is not None and body.marks > top:
        raise HTTPException(400, f"Marks cannot be more than {top}")
    sub.marks = body.marks
    sub.remark = (body.remark or "").strip() or None
    sub.graded_at = datetime.now() if (sub.marks is not None or sub.remark) else None
    db.commit()
    db.refresh(sub)
    return _sub_out(sub, db.get(User, sub.student_id))

@router.delete("/{assignment_id}")
def delete_assignment(assignment_id: uuid.UUID, db: Session = Depends(get_db),
                      user: User = Depends(require_teacher)):
    a = _get_assignment(db, assignment_id)
    for sub in db.query(Submission).filter(Submission.assignment_id == a.id).all():
        _remove_file(sub.file_path)
        db.delete(sub)
    db.delete(a)
    db.commit()
    return {"message": "Assignment deleted"}


# ---------- student ----------
@router.get("/mine")
def my_assignments(department: Optional[str] = None, semester: Optional[str] = None,
                   db: Session = Depends(get_db), user: User = Depends(require_student)):
    dept = getattr(user, "department", None) or department or "BSc IT"
    sem = getattr(user, "semester", None) or semester or "5"
    rows = db.query(Assignment).filter(Assignment.status == AssignmentStatus.ACTIVE) \
             .order_by(Assignment.deadline).all()
    rows = [a for a in rows if _same_class(a, dept, sem)]
    subs = {}
    if rows:
        for s in db.query(Submission).filter(
            Submission.student_id == user.id,
            Submission.assignment_id.in_([a.id for a in rows]),
        ).all():
            subs[s.assignment_id] = s
    out = []
    for a in rows:
        s = subs.get(a.id)
        out.append(_a_out(a, submission=_sub_out(s, user) if s else None))
    return out

@router.post("/{assignment_id}/submit")
async def submit_assignment(assignment_id: uuid.UUID, file: UploadFile = File(...),
                            db: Session = Depends(get_db),
                            user: User = Depends(require_student)):
    a = _get_assignment(db, assignment_id)
    if _val(a.status) != "active":
        raise HTTPException(400, "This assignment is closed")

    original = Path(file.filename or "").name
    ext = Path(original).suffix.lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, "Only PDF, DOC or DOCX files allowed")

    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File too big. Max 10 MB")
    if len(data) == 0:
        raise HTTPException(400, "File is empty")
    if not _looks_real(data, ext):
        raise HTTPException(400, "File is not a real PDF/DOC/DOCX")

    sub = db.query(Submission).filter(
        Submission.assignment_id == a.id, Submission.student_id == user.id
    ).first()
    if sub and sub.marks is not None:
        raise HTTPException(400, "Already graded. Cannot replace file")

    stored = f"{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / stored).write_bytes(data)

    now = datetime.now()
    if sub:
        _remove_file(sub.file_path)
    else:
        sub = Submission(assignment_id=a.id, student_id=user.id)
        db.add(sub)
    sub.file_path = stored
    sub.file_name = original[:200] or stored
    sub.submitted_at = now
    sub.is_late = now > a.deadline
    db.commit()
    db.refresh(sub)
    return _sub_out(sub, user)

@router.get("/submissions/{submission_id}/file")
def download_file(submission_id: uuid.UUID, db: Session = Depends(get_db),
                  user: User = Depends(get_current_user)):
    sub = db.query(Submission).filter(Submission.id == submission_id).first()
    if not sub or not sub.file_path:
        raise HTTPException(404, "File not found")
    if user.role == UserRole.STUDENT and sub.student_id != user.id:
        raise HTTPException(403, "Not your file")
    path = UPLOAD_DIR / Path(sub.file_path).name
    if not path.exists():
        raise HTTPException(404, "File missing on server")
    return FileResponse(path, filename=sub.file_name or path.name)


# ---------- old demo seed (kept) ----------
@router.post("/seed")
def seed_assignments(db: Session = Depends(get_db)):
    sample = [
        Assignment(
            title="Data Structures Lab Assignment",
            description="Implement a Binary Search Tree with insert, delete and search operations.",
            subject="Data Structures", teacher_name="Prof. Sharma",
            department="BSc IT", semester="5", deadline=datetime(2026, 11, 20, 23, 59)),
        Assignment(
            title="Web Technology Project",
            description="Build a responsive website using HTML, CSS and JavaScript.",
            subject="Web Technology", teacher_name="Prof. Mehta",
            department="BSc IT", semester="5", deadline=datetime(2026, 11, 25, 23, 59)),
        Assignment(
            title="Database Management Assignment",
            description="Write SQL queries for the given ER diagram and normalize to 3NF.",
            subject="Database Management", teacher_name="Prof. Joshi",
            department="BSc IT", semester="5", deadline=datetime(2026, 11, 18, 23, 59)),
    ]
    for a in sample:
        db.add(a)
    db.commit()
    return {"message": "Sample assignments added"}
