# EduSync - Admin AI Assistant
# Reads real campus numbers, gives them to the AI, AI answers the admin.
import json
import os
from typing import Any

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.user import User, UserRole

load_dotenv()

router = APIRouter(prefix="/admin-ai", tags=["Admin AI"])

SYSTEM_PROMPT = """You are Sync, the AI office assistant for the admin of SNDT Women's University Mumbai campus (EduSync).
You get a CAMPUS DATA block with real numbers from the database. Use it to answer.
Rules:
- Use only numbers and names found in CAMPUS DATA. Never invent a number or a name.
- If the data does not have the answer, say so in one line and say where in the app to look.
- Money is in rupees.
- For notices, circulars, letters and emails: write ready-to-use text in simple English.
- Be short. Use bullets or a small table when it helps."""


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin only")
    return user


class ChatRequest(BaseModel):
    message: str
    history: list = []


class ChatResponse(BaseModel):
    response: str


def _safe(fn, default: Any):
    try:
        return fn()
    except Exception:
        return default


def _cut(x: Any, n: int):
    return x[:n] if isinstance(x, list) else x


def _campus_data(db: Session) -> str:
    from app.routes import admin as A

    data = {
        "overview": _safe(lambda: A.stats(db), {}),
        "last_7_days": _safe(lambda: A._report(db, 7), {}),
        "fees_due": _cut(_safe(lambda: A.list_fees(status="due", db=db), []), 25),
        "fees_overdue": _cut(_safe(lambda: A.list_fees(status="overdue", db=db), []), 25),
        "open_complaints": _cut(_safe(lambda: A.list_complaints(status="open", db=db), []), 25),
        "teachers_today": _cut(_safe(lambda: [x for x in A.teacher_attendance_day(day=None, db=db)["items"]
                                             if x["status"] in ("absent", "leave")], []), 40),
        "teacher_attendance_this_month": _cut(_safe(lambda: A.teacher_attendance_summary(month=None, db=db)["items"], []), 40),
    }
    text = json.dumps(data, default=str, ensure_ascii=False)
    return text[:12000]


@router.post("/chat", response_model=ChatResponse)
async def admin_chat(
    req: ChatRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Type something first")
    try:
        from groq import Groq

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="GROQ_API_KEY not found")

        client = Groq(api_key=api_key)
        messages = [{"role": "system", "content": SYSTEM_PROMPT + "\n\nCAMPUS DATA (json):\n" + _campus_data(db)}]
        for m in req.history[-10:]:
            if isinstance(m, dict) and m.get("role") in ("user", "assistant") and m.get("content"):
                messages.append({"role": m["role"], "content": m["content"]})
        messages.append({"role": "user", "content": req.message.strip()})

        completion = client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=messages,
            max_tokens=2500,
            temperature=0.4,
        )
        return ChatResponse(response=completion.choices[0].message.content)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")
