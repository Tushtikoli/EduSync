# EduSync - Campus Updates model
# A photo + short caption. 24 hours (expires_at set) or permanent (expires_at empty).

import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from app.core.database import Base


class CampusUpdate(Base):
    __tablename__ = "campus_updates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    author_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    caption = Column(Text, nullable=False)
    image_path = Column(String(300), nullable=False)      # file name inside backend/uploads/updates
    event_title = Column(String(120), nullable=True)      # optional: update is about an event
    permanent = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    expires_at = Column(DateTime, nullable=True, index=True)  # naive UTC, None = permanent
