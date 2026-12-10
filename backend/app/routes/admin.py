# EduSync - Admin routes. Every /admin/* route needs an admin login.

import csv
import io
import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core import security
from app.core.database import get_db
from app.core.deps import get_current_user, require_admin
from app.models.user import User, UserRole
from app.models.admin_ext import (
    Department, Fee, FeePayment, TeacherAttendance, Complaint, OfficeTask,
)

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])
complaints_router = APIRouter(prefix="/complaints", tags=["complaints"])


# ---------- helpers ----------
def _hash(password: str) -> str:
    fn = getattr(security, "hash_password", None) or getattr(security, "get_password_hash", None)
    if fn is None:
        raise RuntimeError("No password hash function found in app/core/security.py")
    return fn(password)


def _uid(value: str) -> uuid.UUID:
    try:
        return uuid.UUID(value)
    except ValueError:
        raise HTTPException(404, "Not found")


def _get(db: Session, model, value: str):
    obj = db.query(model).filter(model.id == _uid(value)).first()
    if not obj:
        raise HTTPException(404, "Not found")
    return obj


def _f(x) -> float:
    return float(x or 0)


def _user_out(u: User) -> dict:
    return {
        "id": str(u.id), "full_name": u.full_name, "email": u.email,
        "role": u.role.value, "is_active": bool(u.is_active),
        "is_verified": bool(u.is_verified),
        "created_at": u.created_at.isoformat() if u.created_at else None,
    }


def _fee_status(fee: Fee) -> str:
    if _f(fee.paid_amount) >= _f(fee.amount):
        return "paid"
    if fee.due_date and fee.due_date < date.today():
        return "overdue"
    return "partial" if _f(fee.paid_amount) > 0 else "due"


def _fee_out(fee: Fee, student_name: str = "") -> dict:
    return {
        "id": str(fee.id), "student_id": str(fee.student_id), "student_name": student_name,
        "title": fee.title, "amount": _f(fee.amount), "paid_amount": _f(fee.paid_amount),
        "balance": _f(fee.amount) - _f(fee.paid_amount),
        "due_date": fee.due_date.isoformat() if fee.due_date else None,
        "status": _fee_status(fee),
    }


def _month_range(month: Optional[str]):
    try:
        start = datetime.strptime(month, "%Y-%m").date() if month else date.today().replace(day=1)
    except ValueError:
        raise HTTPException(422, "month must look like 2026-12")
    end = (start.replace(day=28) + timedelta(days=4)).replace(day=1)
    return start, end


# ---------- users ----------
class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Literal["student", "teacher", "admin"]


class UserPatch(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    role: Optional[Literal["student", "teacher", "admin"]] = None
    is_active: Optional[bool] = None


@router.get("/users")
def list_users(
    role: Optional[Literal["student", "teacher", "admin"]] = None,
    search: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    q = db.query(User)
    if role:
        q = q.filter(User.role == UserRole(role))
    if search:
        like = f"%{search.strip()}%"
        q = q.filter(User.full_name.ilike(like) | User.email.ilike(like))
    total = q.count()
    rows = q.order_by(User.created_at.desc()).offset(skip).limit(limit).all()
    return {"total": total, "items": [_user_out(u) for u in rows]}


@router.post("/users", status_code=201)
def create_user(body: UserCreate, db: Session = Depends(get_db)):
    email = body.email.lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(409, "Email already used")
    u = User(full_name=body.full_name.strip(), email=email,
             hashed_password=_hash(body.password), role=UserRole(body.role),
             is_active=True, is_verified=True)
    db.add(u)
    db.commit()
    db.refresh(u)
    return _user_out(u)


@router.patch("/users/{user_id}")
def patch_user(user_id: str, body: UserPatch, db: Session = Depends(get_db),
               admin: User = Depends(require_admin)):
    u = _get(db, User, user_id)
    if u.id == admin.id and (
        body.is_active is False or (body.role and body.role != "admin")
    ):
        raise HTTPException(400, "You cannot lock or demote yourself")
    if body.full_name is not None:
        u.full_name = body.full_name.strip()
    if body.role is not None:
        u.role = UserRole(body.role)
    if body.is_active is not None:
        u.is_active = body.is_active
    db.commit()
    db.refresh(u)
    return _user_out(u)


@router.delete("/users/{user_id}")
def delete_user(user_id: str, db: Session = Depends(get_db),
                admin: User = Depends(require_admin)):
    u = _get(db, User, user_id)
    if u.id == admin.id:
        raise HTTPException(400, "You cannot delete yourself")
    try:
        db.delete(u)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "User has linked data. Turn the account off instead.")
    return {"deleted": True}


# ---------- departments ----------
class DeptIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    head_name: Optional[str] = Field(default=None, max_length=120)
    description: Optional[str] = None


def _dept_out(d: Department) -> dict:
    return {"id": str(d.id), "name": d.name, "head_name": d.head_name,
            "description": d.description}


@router.get("/departments")
def list_departments(db: Session = Depends(get_db)):
    return [_dept_out(d) for d in db.query(Department).order_by(Department.name).all()]


@router.post("/departments", status_code=201)
def create_department(body: DeptIn, db: Session = Depends(get_db)):
    d = Department(**body.model_dump())
    db.add(d)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Department name already exists")
    db.refresh(d)
    return _dept_out(d)


@router.patch("/departments/{dept_id}")
def update_department(dept_id: str, body: DeptIn, db: Session = Depends(get_db)):
    d = _get(db, Department, dept_id)
    for k, v in body.model_dump().items():
        setattr(d, k, v)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Department name already exists")
    return _dept_out(d)


@router.delete("/departments/{dept_id}")
def delete_department(dept_id: str, db: Session = Depends(get_db)):
    db.delete(_get(db, Department, dept_id))
    db.commit()
    return {"deleted": True}


# ---------- fees ----------
class FeeIn(BaseModel):
    student_id: str
    title: str = Field(min_length=2, max_length=150)
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    due_date: Optional[date] = None


class PayIn(BaseModel):
    amount: Decimal = Field(gt=0, max_digits=10, decimal_places=2)


@router.get("/fees")
def list_fees(status: Optional[Literal["paid", "due", "partial", "overdue"]] = None,
              student_id: Optional[str] = None, db: Session = Depends(get_db)):
    q = db.query(Fee, User.full_name).join(User, User.id == Fee.student_id)
    if student_id:
        q = q.filter(Fee.student_id == _uid(student_id))
    rows = q.order_by(Fee.created_at.desc()).limit(500).all()
    out = [_fee_out(f, name) for f, name in rows]
    return [x for x in out if not status or x["status"] == status]


@router.post("/fees", status_code=201)
def create_fee(body: FeeIn, db: Session = Depends(get_db)):
    student = _get(db, User, body.student_id)
    if student.role != UserRole.STUDENT:
        raise HTTPException(400, "Fee must go to a student")
    fee = Fee(student_id=student.id, title=body.title.strip(), amount=body.amount,
              due_date=body.due_date)
    db.add(fee)
    db.commit()
    db.refresh(fee)
    return _fee_out(fee, student.full_name)


@router.post("/fees/{fee_id}/pay")
def pay_fee(fee_id: str, body: PayIn, db: Session = Depends(get_db)):
    fee = _get(db, Fee, fee_id)
    balance = fee.amount - fee.paid_amount
    if body.amount > balance:
        raise HTTPException(400, f"Amount is more than balance ({balance})")
    fee.paid_amount = fee.paid_amount + body.amount
    db.add(FeePayment(fee_id=fee.id, amount=body.amount))
    db.commit()
    db.refresh(fee)
    name = db.query(User.full_name).filter(User.id == fee.student_id).scalar() or ""
    return _fee_out(fee, name)


@router.delete("/fees/{fee_id}")
def delete_fee(fee_id: str, db: Session = Depends(get_db)):
    db.delete(_get(db, Fee, fee_id))
    db.commit()
    return {"deleted": True}


# ---------- teacher attendance ----------
class TAttIn(BaseModel):
    teacher_id: str
    day: date
    status: Literal["present", "absent", "leave"]
    note: Optional[str] = Field(default=None, max_length=255)


@router.get("/teacher-attendance")
def teacher_attendance_day(day: Optional[date] = None, db: Session = Depends(get_db)):
    day = day or date.today()
    teachers = (db.query(User).filter(User.role == UserRole.TEACHER, User.is_active.is_(True))
                .order_by(User.full_name).all())
    marks = {r.teacher_id: r for r in
             db.query(TeacherAttendance).filter(TeacherAttendance.day == day).all()}
    return {"day": day.isoformat(), "items": [
        {"teacher_id": str(t.id), "full_name": t.full_name,
         "status": marks[t.id].status if t.id in marks else None,
         "note": marks[t.id].note if t.id in marks else None}
        for t in teachers]}


@router.put("/teacher-attendance")
def mark_teacher_attendance(body: TAttIn, db: Session = Depends(get_db)):
    teacher = _get(db, User, body.teacher_id)
    if teacher.role != UserRole.TEACHER:
        raise HTTPException(400, "Not a teacher")
    rec = (db.query(TeacherAttendance)
           .filter(TeacherAttendance.teacher_id == teacher.id,
                   TeacherAttendance.day == body.day).first())
    if rec:
        rec.status, rec.note = body.status, body.note
    else:
        db.add(TeacherAttendance(teacher_id=teacher.id, day=body.day,
                                 status=body.status, note=body.note))
    db.commit()
    return {"saved": True}


@router.get("/teacher-attendance/summary")
def teacher_attendance_summary(month: Optional[str] = None, db: Session = Depends(get_db)):
    start, end = _month_range(month)
    rows = (db.query(TeacherAttendance.teacher_id, TeacherAttendance.status, func.count())
            .filter(TeacherAttendance.day >= start, TeacherAttendance.day < end)
            .group_by(TeacherAttendance.teacher_id, TeacherAttendance.status).all())
    counts = {}
    for tid, st, n in rows:
        counts.setdefault(tid, {"present": 0, "absent": 0, "leave": 0})[st] = n
    teachers = db.query(User).filter(User.role == UserRole.TEACHER).order_by(User.full_name).all()
    items = []
    for t in teachers:
        c = counts.get(t.id, {"present": 0, "absent": 0, "leave": 0})
        total = sum(c.values())
        items.append({"teacher_id": str(t.id), "full_name": t.full_name, **c,
                      "percent": round(100 * c["present"] / total) if total else None})
    return {"month": start.strftime("%Y-%m"), "items": items}


# ---------- office tasks ----------
class TaskIn(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    description: Optional[str] = None
    assigned_to: Optional[str] = Field(default=None, max_length=120)
    status: Literal["todo", "doing", "done"] = "todo"
    due_date: Optional[date] = None


class TaskPatch(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=150)
    description: Optional[str] = None
    assigned_to: Optional[str] = Field(default=None, max_length=120)
    status: Optional[Literal["todo", "doing", "done"]] = None
    due_date: Optional[date] = None


def _task_out(t: OfficeTask) -> dict:
    return {"id": str(t.id), "title": t.title, "description": t.description,
            "assigned_to": t.assigned_to, "status": t.status,
            "due_date": t.due_date.isoformat() if t.due_date else None}


@router.get("/tasks")
def list_tasks(status: Optional[Literal["todo", "doing", "done"]] = None,
               db: Session = Depends(get_db)):
    q = db.query(OfficeTask)
    if status:
        q = q.filter(OfficeTask.status == status)
    return [_task_out(t) for t in q.order_by(OfficeTask.created_at.desc()).limit(300).all()]


@router.post("/tasks", status_code=201)
def create_task(body: TaskIn, db: Session = Depends(get_db)):
    t = OfficeTask(**body.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return _task_out(t)


@router.patch("/tasks/{task_id}")
def patch_task(task_id: str, body: TaskPatch, db: Session = Depends(get_db)):
    t = _get(db, OfficeTask, task_id)
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(t, k, v)
    db.commit()
    db.refresh(t)
    return _task_out(t)


@router.delete("/tasks/{task_id}")
def delete_task(task_id: str, db: Session = Depends(get_db)):
    db.delete(_get(db, OfficeTask, task_id))
    db.commit()
    return {"deleted": True}


# ---------- complaints (admin side) ----------
class ComplaintPatch(BaseModel):
    status: Optional[Literal["open", "in_progress", "resolved"]] = None
    admin_reply: Optional[str] = Field(default=None, max_length=2000)


def _complaint_out(c: Complaint, name: str = "", role: str = "") -> dict:
    return {"id": str(c.id), "title": c.title, "body": c.body, "status": c.status,
            "admin_reply": c.admin_reply, "from_name": name, "from_role": role,
            "created_at": c.created_at.isoformat() if c.created_at else None}


@router.get("/complaints")
def list_complaints(status: Optional[Literal["open", "in_progress", "resolved"]] = None,
                    db: Session = Depends(get_db)):
    q = (db.query(Complaint, User.full_name, User.role)
         .join(User, User.id == Complaint.created_by))
    if status:
        q = q.filter(Complaint.status == status)
    rows = q.order_by(Complaint.created_at.desc()).limit(300).all()
    return [_complaint_out(c, n, r.value) for c, n, r in rows]


@router.patch("/complaints/{complaint_id}")
def patch_complaint(complaint_id: str, body: ComplaintPatch, db: Session = Depends(get_db)):
    c = _get(db, Complaint, complaint_id)
    for k, v in body.model_dump(exclude_unset=True).items():
        setattr(c, k, v)
    db.commit()
    db.refresh(c)
    return _complaint_out(c)


# ---------- stats + reports ----------
@router.get("/stats")
def stats(db: Session = Depends(get_db)):
    by_role = dict(db.query(User.role, func.count()).group_by(User.role).all())
    today = date.today()
    att = dict(db.query(TeacherAttendance.status, func.count())
               .filter(TeacherAttendance.day == today)
               .group_by(TeacherAttendance.status).all())
    billed = _f(db.query(func.sum(Fee.amount)).scalar())
    paid = _f(db.query(func.sum(Fee.paid_amount)).scalar())
    return {
        "students": by_role.get(UserRole.STUDENT, 0),
        "teachers": by_role.get(UserRole.TEACHER, 0),
        "admins": by_role.get(UserRole.ADMIN, 0),
        "inactive_users": db.query(User).filter(User.is_active.is_(False)).count(),
        "departments": db.query(Department).count(),
        "fees": {"billed": billed, "collected": paid, "outstanding": billed - paid},
        "teacher_attendance_today": {
            "present": att.get("present", 0), "absent": att.get("absent", 0),
            "leave": att.get("leave", 0)},
        "open_complaints": db.query(Complaint).filter(Complaint.status != "resolved").count(),
        "pending_tasks": db.query(OfficeTask).filter(OfficeTask.status != "done").count(),
    }


def _report(db: Session, days: int) -> dict:
    since = datetime.utcnow() - timedelta(days=days)
    since_day = since.date()
    new_users = dict(db.query(User.role, func.count()).filter(User.created_at >= since)
                     .group_by(User.role).all())
    att = dict(db.query(TeacherAttendance.status, func.count())
               .filter(TeacherAttendance.day >= since_day)
               .group_by(TeacherAttendance.status).all())
    total_billed = _f(db.query(func.sum(Fee.amount)).scalar())
    total_paid = _f(db.query(func.sum(Fee.paid_amount)).scalar())
    return {
        "days": days,
        "from": since_day.isoformat(),
        "to": date.today().isoformat(),
        "new_students": new_users.get(UserRole.STUDENT, 0),
        "new_teachers": new_users.get(UserRole.TEACHER, 0),
        "fees_billed": _f(db.query(func.sum(Fee.amount)).filter(Fee.created_at >= since).scalar()),
        "fees_collected": _f(db.query(func.sum(FeePayment.amount))
                             .filter(FeePayment.paid_at >= since).scalar()),
        "fees_outstanding_total": total_billed - total_paid,
        "teacher_present": att.get("present", 0),
        "teacher_absent": att.get("absent", 0),
        "teacher_leave": att.get("leave", 0),
        "complaints_opened": db.query(Complaint).filter(Complaint.created_at >= since).count(),
        "complaints_resolved": db.query(Complaint).filter(
            Complaint.status == "resolved", Complaint.updated_at >= since).count(),
        "tasks_created": db.query(OfficeTask).filter(OfficeTask.created_at >= since).count(),
        "tasks_done": db.query(OfficeTask).filter(
            OfficeTask.status == "done", OfficeTask.updated_at >= since).count(),
    }


@router.get("/reports/weekly")
def weekly_report(days: int = Query(7, ge=1, le=90), db: Session = Depends(get_db)):
    return _report(db, days)


@router.get("/reports/weekly.csv")
def weekly_report_csv(days: int = Query(7, ge=1, le=90), db: Session = Depends(get_db)):
    rep = _report(db, days)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["metric", "value"])
    for k, v in rep.items():
        w.writerow([k, v])
    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]), media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=edusync_report_{days}d.csv"})


# ---------- complaints (student / teacher side) ----------
class ComplaintIn(BaseModel):
    title: str = Field(min_length=3, max_length=150)
    body: str = Field(min_length=5, max_length=2000)


@complaints_router.post("", status_code=201)
def make_complaint(body: ComplaintIn, db: Session = Depends(get_db),
                   user: User = Depends(get_current_user)):
    c = Complaint(created_by=user.id, title=body.title.strip(), body=body.body.strip())
    db.add(c)
    db.commit()
    db.refresh(c)
    return _complaint_out(c, user.full_name, user.role.value)


@complaints_router.get("/mine")
def my_complaints(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    rows = (db.query(Complaint).filter(Complaint.created_by == user.id)
            .order_by(Complaint.created_at.desc()).limit(100).all())
    return [_complaint_out(c, user.full_name, user.role.value) for c in rows]
