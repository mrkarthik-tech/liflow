from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class TranscriptCreate(BaseModel):
    raw_text: str = Field(..., min_length=2)
    source: str = "manual"
    language: str = "en"


class ExtractedItemOut(BaseModel):
    id: int
    transcript_id: int
    title: str
    description: Optional[str] = None
    item_type: str
    category: str
    priority: str
    start_date: Optional[datetime] = None
    due_date: Optional[datetime] = None
    due_time: Optional[str] = None
    estimated_duration_min: Optional[int] = None
    location: Optional[str] = None
    related_person: Optional[str] = None
    confidence_score: float
    ambiguity_notes: Optional[str] = None
    suggested_reminders: List[str] = []
    recurrence_rule: Optional[str] = None
    approval_status: str
    target_record_type: Optional[str] = None
    target_record_id: Optional[int] = None
    is_demo: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ExtractedItemUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    item_type: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[datetime] = None
    due_time: Optional[str] = None
    estimated_duration_min: Optional[int] = None
    location: Optional[str] = None
    related_person: Optional[str] = None


class BulkApprovalRequest(BaseModel):
    item_ids: List[int]


class TranscriptOut(BaseModel):
    id: int
    raw_text: str
    source: str
    audio_filename: Optional[str] = None
    status: str
    language: str
    is_demo: bool
    created_at: datetime
    extracted_items: List[ExtractedItemOut] = []

    class Config:
        from_attributes = True
