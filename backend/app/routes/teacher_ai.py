# EduSync - Teacher AI Assistant (notes, question paper, PPT outline, ranking, other help)
import io
import os
import re
import json
from uuid import UUID
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy.orm import Session
from dotenv import load_dotenv

from app.core.database import get_db
from app.core.deps import require_teacher
from app.models.user import User
from app.models.result import ResultSheet, ResultEntry

load_dotenv()

router = APIRouter(prefix="/teacher-ai", tags=["Teacher AI"])

SYSTEM_PROMPT = """You are Sync, an AI office assistant for teachers at SNDT Women's University Mumbai (BSc IT, BCom and other courses).
Write clear, correct, ready-to-use content for Indian college teachers.
Use simple English. Use headings and bullet points. Do not add fluff.
If the teacher gives too little detail, make a sensible assumption and say it in one line at the top."""

MODE_PROMPTS = {
    "notes": "Make exam-ready study notes. Use headings, short bullets, one example per idea, and a 'Key points' box at the end.\n\nTopic: ",
    "paper": "Make a university-style question paper. If marks and time are not given, assume 60 marks and 2 hours. "
             "Use Section A (MCQ or very short), Section B (short answers), Section C (long answers). "
             "Show marks for every question. Put an answer key at the end.\n\nDetails: ",
    "ppt": "Make a PowerPoint outline, slide by slide. For each slide give: Slide number, Title, 3 to 5 short bullets, "
           "and one line of speaker notes. First slide is the title slide. Last slide is summary and questions. "
           "If slide count is not given, make 10 slides.\n\nTopic: ",
    "other": "",
}


class ChatRequest(BaseModel):
    mode: str = "other"
    message: str
    history: list = []


class ChatResponse(BaseModel):
    response: str


@router.post("/chat", response_model=ChatResponse)
async def teacher_chat(req: ChatRequest, teacher: User = Depends(require_teacher)):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Type something first")
    try:
        from groq import Groq

        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise HTTPException(status_code=500, detail="GROQ_API_KEY not found")

        client = Groq(api_key=api_key)
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        for m in req.history[-10:]:
            if m.get("role") in ("user", "assistant") and m.get("content"):
                messages.append({"role": m["role"], "content": m["content"]})

        prefix = MODE_PROMPTS.get(req.mode, "")
        messages.append({"role": "user", "content": prefix + req.message.strip()})

        completion = client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=messages,
            max_tokens=3000,
            temperature=0.7,
        )
        return ChatResponse(response=completion.choices[0].message.content)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")


@router.get("/rank/{sheet_id}")
def rank_students(sheet_id: UUID, db: Session = Depends(get_db), teacher: User = Depends(require_teacher)):
    """Sort students of one result sheet by percentage. No AI needed."""
    sheet = db.query(ResultSheet).filter(ResultSheet.id == sheet_id).first()
    if not sheet:
        raise HTTPException(status_code=404, detail="Result sheet not found")

    rows = db.query(ResultEntry).filter(ResultEntry.sheet_id == sheet.id).all()
    by = {}
    for r in rows:
        d = by.setdefault(r.student_id, {"total": 0.0, "max": 0.0, "kt": 0, "subjects": 0})
        d["total"] += r.marks_obtained
        d["max"] += r.max_marks
        d["kt"] += 1 if r.kt else 0
        d["subjects"] += 1

    users = {}
    if by:
        users = {u.id: u for u in db.query(User).filter(User.id.in_(list(by.keys()))).all()}

    out = []
    for sid, d in by.items():
        u = users.get(sid)
        pct = round(d["total"] / d["max"] * 100, 2) if d["max"] else 0
        out.append({
            "student_id": str(sid),
            "name": u.full_name if u else "Unknown",
            "email": u.email if u else "",
            "total": d["total"], "max_total": d["max"], "percentage": pct,
            "kt_count": d["kt"], "status": "KT" if d["kt"] else "Pass",
        })
    out.sort(key=lambda x: -x["percentage"])
    for i, row in enumerate(out, start=1):
        row["rank"] = i

    return {
        "exam_name": sheet.exam_name, "department": sheet.department,
        "semester": sheet.semester, "status": sheet.status, "students": out,
    }


# ---------------------------------------------------------------------------
# File downloads: real Word (.docx) and PowerPoint (.pptx)
# ---------------------------------------------------------------------------
class FileRequest(BaseModel):
    content: str
    title: str = "EduSync"


def _clean(t: str) -> str:
    t = t.replace("<br>", " ").replace("<br/>", " ").replace("<br />", " ")
    t = re.sub(r"\*\*(.+?)\*\*", r"\1", t)
    return t.replace("`", "").strip()


def _runs(par, text: str):
    text = text.replace("<br>", "\n").replace("<br/>", "\n").replace("`", "")
    for part in re.split(r"(\*\*.+?\*\*)", text):
        if part.startswith("**") and part.endswith("**") and len(part) > 4:
            par.add_run(part[2:-2]).bold = True
        elif part:
            par.add_run(part.replace("*", ""))


@router.post("/docx")
def make_docx(req: FileRequest, teacher: User = Depends(require_teacher)):
    """Turn AI text (markdown) into a clean Word file. No ** or | symbols left."""
    try:
        from docx import Document
        from docx.shared import Pt
    except ImportError:
        raise HTTPException(status_code=500, detail="Run: pip install python-docx")

    doc = Document()
    doc.styles["Normal"].font.name = "Calibri"
    doc.styles["Normal"].font.size = Pt(11)

    lines = req.content.replace("\r", "").split("\n")
    i = 0
    while i < len(lines):
        s = lines[i].strip()
        if not s or re.fullmatch(r"(-{3,}|\*{3,}|_{3,})", s):
            i += 1
            continue

        if s.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(re.fullmatch(r":?-{2,}:?", c) for c in cells):
                    rows.append(cells)
                i += 1
            if rows:
                cols = max(len(r) for r in rows)
                table = doc.add_table(rows=len(rows), cols=cols)
                table.style = "Table Grid"
                for ri, r in enumerate(rows):
                    for ci in range(cols):
                        cell = table.cell(ri, ci)
                        cell.text = ""
                        par = cell.paragraphs[0]
                        _runs(par, r[ci] if ci < len(r) else "")
                        if ri == 0:
                            for run in par.runs:
                                run.bold = True
                doc.add_paragraph()
            continue

        m = re.match(r"^(#{1,6})\s+(.*)", s)
        if m:
            doc.add_heading(_clean(m.group(2)), level=min(len(m.group(1)), 4))
            i += 1
            continue

        raw = lines[i]
        indent = len(raw) - len(raw.lstrip(" "))
        m = re.match(r"^[-*\u2022]\s+(.*)", s)
        if m:
            par = doc.add_paragraph(style="List Bullet 2" if indent >= 2 else "List Bullet")
            _runs(par, m.group(1))
            i += 1
            continue

        m = re.match(r"^\d+[.)]\s+(.*)", s)
        if m:
            par = doc.add_paragraph(style="List Number")
            _runs(par, m.group(1))
            i += 1
            continue

        _runs(doc.add_paragraph(), s)
        i += 1

    buf = io.BytesIO()
    doc.save(buf)
    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )


def _outline_to_json(outline: str) -> dict:
    from groq import Groq

    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not found")
    client = Groq(api_key=api_key)
    prompt = (
        "Convert this PowerPoint outline into JSON only. No markdown, no explanation.\n"
        'Format: {"title": "deck title", "slides": [{"title": "slide title", "bullets": ["short bullet"], "notes": "speaker notes"}]}\n'
        "Rules: first slide is the title slide, put subtitle lines in bullets. Max 5 bullets per slide, each under 14 words. "
        "Plain text only, no ** or # symbols.\n\nOutline:\n" + outline
    )
    completion = client.chat.completions.create(
        model="openai/gpt-oss-120b",
        messages=[{"role": "user", "content": prompt}],
        max_tokens=4000,
        temperature=0.2,
    )
    raw = completion.choices[0].message.content
    start, end = raw.find("{"), raw.rfind("}")
    if start == -1 or end == -1:
        raise HTTPException(status_code=500, detail="AI did not return slides. Try again.")
    data = json.loads(raw[start:end + 1])
    if not data.get("slides"):
        raise HTTPException(status_code=500, detail="AI returned no slides. Try again.")
    return data


@router.post("/ppt")
def make_ppt(req: FileRequest, teacher: User = Depends(require_teacher)):
    """Turn an AI outline into a real PowerPoint file."""
    try:
        from pptx import Presentation
        from pptx.util import Inches, Pt
        from pptx.dml.color import RGBColor
        from pptx.enum.shapes import MSO_SHAPE
        from pptx.enum.text import PP_ALIGN
        from pptx.oxml.ns import qn
    except ImportError:
        raise HTTPException(status_code=500, detail="Run: pip install python-pptx")

    try:
        data = _outline_to_json(req.content)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI error: {str(e)}")

    INK = RGBColor(0x1B, 0x13, 0x40)
    IVORY = RGBColor(0xFF, 0xF8, 0xEC)
    LILAC = RGBColor(0xD4, 0xCC, 0xFF)
    ACCENTS = [RGBColor(0xFF, 0xC8, 0x3D), RGBColor(0x27, 0xD3, 0xC3), RGBColor(0xFF, 0x9E, 0x9E),
               RGBColor(0xD4, 0xCC, 0xFF), RGBColor(0xC6, 0xF4, 0x32)]

    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
    blank = prs.slide_layouts[6]

    def rect(slide, shape, x, y, w, h, color):
        sh = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
        sh.fill.solid()
        sh.fill.fore_color.rgb = color
        sh.line.fill.background()
        return sh

    def text(slide, x, y, w, h, value, size, color, bold=False, align=None):
        tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        run = p.add_run()
        run.text = value
        run.font.size, run.font.bold, run.font.color.rgb = Pt(size), bold, color
        run.font.name = "Calibri"
        if align:
            p.alignment = align
        return tf

    slides = data["slides"]
    for idx, sd in enumerate(slides):
        slide = prs.slides.add_slide(blank)
        title = _clean(str(sd.get("title", "")))
        bullets = [_clean(str(b)) for b in sd.get("bullets", []) if str(b).strip()][:6]
        accent = ACCENTS[idx % len(ACCENTS)]
        slide.background.fill.solid()

        if idx == 0:
            slide.background.fill.fore_color.rgb = INK
            rect(slide, MSO_SHAPE.OVAL, 9.6, -1.2, 5.2, 5.2, ACCENTS[0])
            rect(slide, MSO_SHAPE.OVAL, 11.2, 4.6, 3.4, 3.4, ACCENTS[1])
            rect(slide, MSO_SHAPE.OVAL, -0.9, 5.6, 2.8, 2.8, ACCENTS[2])
            text(slide, 0.9, 2.4, 9.5, 2.2, title or _clean(str(data.get("title", ""))), 50, RGBColor(255, 255, 255), True)
            rect(slide, MSO_SHAPE.ROUNDED_RECTANGLE, 0.95, 4.55, 2.2, 0.12, ACCENTS[0])
            tf = text(slide, 0.9, 4.8, 9, 1.6, bullets[0] if bullets else "", 22, LILAC)
            for b in bullets[1:3]:
                p = tf.add_paragraph()
                r = p.add_run()
                r.text = b
                r.font.size, r.font.color.rgb, r.font.name = Pt(18), LILAC, "Calibri"
        else:
            slide.background.fill.fore_color.rgb = IVORY
            rect(slide, MSO_SHAPE.RECTANGLE, 0, 0, 0.35, 7.5, accent)
            rect(slide, MSO_SHAPE.OVAL, 11.9, -0.8, 2.2, 2.2, accent)
            text(slide, 0.9, 0.5, 10.5, 1.2, title, 36, INK, True)
            rect(slide, MSO_SHAPE.ROUNDED_RECTANGLE, 0.95, 1.65, 1.6, 0.1, accent)

            tb = slide.shapes.add_textbox(Inches(0.9), Inches(2.1), Inches(11.4), Inches(4.7))
            tf = tb.text_frame
            tf.word_wrap = True
            size = 26 if len(bullets) <= 4 else 22
            for bi, b in enumerate(bullets):
                p = tf.paragraphs[0] if bi == 0 else tf.add_paragraph()
                r = p.add_run()
                r.text = b
                r.font.size, r.font.color.rgb, r.font.name = Pt(size), INK, "Calibri"
                p.space_after = Pt(14)
                pPr = p._p.get_or_add_pPr()
                pPr.set("marL", "342900")
                pPr.set("indent", "-342900")
                pPr.append(pPr.makeelement(qn("a:buChar"), {"char": "\u2022"}))

            text(slide, 12.0, 6.85, 1.0, 0.4, str(idx + 1), 14, INK, True, PP_ALIGN.RIGHT)

        notes = _clean(str(sd.get("notes", "")))
        if notes:
            slide.notes_slide.notes_text_frame.text = notes

    buf = io.BytesIO()
    prs.save(buf)
    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.presentationml.presentation",
    )
