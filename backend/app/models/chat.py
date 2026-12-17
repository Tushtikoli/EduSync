import uuid
from datetime import datetime
from sqlalchemy import Column, Text, DateTime, ForeignKey, Boolean, text as sql_text
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sender_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    receiver_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    text = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    edited_at = Column(DateTime, nullable=True)
    deleted = Column(Boolean, default=False)


class ChatRead(Base):
    """Remembers when a person last opened a chat. Newer messages count as unread."""
    __tablename__ = "chat_reads"

    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), primary_key=True)
    other_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), primary_key=True)
    read_at = Column(DateTime, default=datetime.utcnow)


def ensure_chat_columns(engine):
    """Old chat_messages table has no edit/unsend columns. Add them once, safe to run every start."""
    try:
        with engine.begin() as conn:
            conn.execute(sql_text("ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP"))
            conn.execute(sql_text("ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS deleted BOOLEAN DEFAULT FALSE"))
    except Exception as e:
        print("chat columns check failed:", e)
