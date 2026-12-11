from datetime import datetime, timezone
from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, JSON
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class VoiceTranscript(Base):
    __tablename__ = "voice_transcripts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    raw_text = Column(Text, nullable=False)
    source = Column(String(50), default="manual", nullable=False)  # manual, whisper_mcp, audio_upload, webhook
    audio_filename = Column(String(255), nullable=True)
    status = Column(String(30), default="processed", nullable=False)  # pending, processed, failed
    language = Column(String(20), default="en")
    metadata_json = Column(JSON, default=dict)
    is_demo = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False, index=True)

    extracted_items = relationship("ExtractedItem", back_populates="transcript", cascade="all, delete-orphan")


class ExtractedItem(Base):
    __tablename__ = "extracted_items"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    transcript_id = Column(Integer, ForeignKey("voice_transcripts.id", ondelete="CASCADE"), nullable=False, index=True)

    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    item_type = Column(String(30), default="Task", nullable=False)  # Task, Meeting, Event, Reminder, Habit, PersonalGoal, Note
    category = Column(String(50), default="Work", nullable=False)
    priority = Column(String(20), default="Medium", nullable=False)

    start_date = Column(DateTime(timezone=True), nullable=True)
    due_date = Column(DateTime(timezone=True), nullable=True)
    due_time = Column(String(10), nullable=True)
    estimated_duration_min = Column(Integer, default=30, nullable=True)
    location = Column(String(255), nullable=True)
    related_person = Column(String(150), nullable=True)

    confidence_score = Column(Float, default=0.85, nullable=False)
    ambiguity_notes = Column(Text, nullable=True)
    suggested_reminders = Column(JSON, default=list)
    recurrence_rule = Column(String(100), nullable=True)

    approval_status = Column(String(30), default="pending", nullable=False, index=True)  # pending, approved, rejected, merged
    target_record_type = Column(String(40), nullable=True)
    target_record_id = Column(Integer, nullable=True)

    is_demo = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    transcript = relationship("VoiceTranscript", back_populates="extracted_items")
