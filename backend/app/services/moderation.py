# EduSync - Moderation helpers
# 3 strikes = account suspended.
# Strike = a flag that is not dismissed.

import re
from datetime import datetime
from sqlalchemy.orm import Session

from app.models.flag import Flag
from app.models.user import User

MAX_STRIKES = 3

# Add more words here. Lowercase.
BAD_WORDS = ["idiot", "stupid", "shut up", "moron", "dumb", "loser",
             "fuck", "fucking", "shit", "bitch", "bastard", "asshole", "madarchod", "maderchod",
             "bhenchod", "behenchod", "chutiya", "chutiye", "gandu", "bhosdike", "harami",
             "haramkhor", "randi", "kamina", "kameena", "bsdk"]


def count_strikes(db: Session, student_id) -> int:
    return (
        db.query(Flag)
        .filter(Flag.student_id == student_id, Flag.status != "dismissed")
        .count()
    )


def raise_flag(db: Session, student_id, reason: str, source: str = "teacher") -> Flag:
    flag = Flag(student_id=student_id, reason=reason, source=source, status="open")
    db.add(flag)
    db.flush()

    # 3rd strike = auto suspend
    if count_strikes(db, student_id) >= MAX_STRIKES:
        student = db.query(User).filter(User.id == student_id).first()
        if student:
            student.is_active = False
        flag.status = "suspended"
        flag.resolved_at = datetime.utcnow()

    db.commit()
    db.refresh(flag)
    return flag


def find_bad_words(text: str) -> list:
    lowered = text.lower()
    return [w for w in BAD_WORDS if re.search(r"\b" + re.escape(w) + r"\b", lowered)]


def scan_text(db: Session, student_id, text: str, where: str = "message"):
    """Call this when a student sends a message. Returns a Flag or None."""
    hits = find_bad_words(text)
    if not hits:
        return None
    reason = f"Foul words in {where}: {', '.join(hits)}"
    return raise_flag(db, student_id, reason, source="auto")
