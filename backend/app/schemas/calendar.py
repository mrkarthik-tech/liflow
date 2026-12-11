from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class EventCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    event_type: str = "Meeting"
    start_time: datetime
    end_time: datetime
    location: Optional[str] = None
    attendees: List[str] = []
    recurrence_rule: Optional[str] = None
    color: str = "#C6D8F6"
    is_all_day: bool = False


class EventUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    event_type: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    location: Optional[str] = None
    attendees: Optional[List[str]] = None
    color: Optional[str] = None
    is_all_day: Optional[bool] = None


class EventOut(BaseModel):
    id: int
    user_id: int
    title: str
    description: Optional[str] = None
    event_type: str
    start_time: datetime
    end_time: datetime
    location: Optional[str] = None
    attendees: List[str] = []
    recurrence_rule: Optional[str] = None
    color: str
    source: str
    external_event_id: Optional[str] = None
    is_all_day: bool
    is_demo: bool
    created_at: datetime

    class Config:
        from_attributes = True


class ScheduleSuggestionRequest(BaseModel):
    duration_min: int = Field(default=60, ge=15, le=480)
    target_date: Optional[str] = None  # YYYY-MM-DD


class ReminderCreate(BaseModel):
    task_id: Optional[int] = None
    event_id: Optional[int] = None
    title: str = Field(..., min_length=1, max_length=255)
    message: Optional[str] = None
    remind_at: datetime
    channel: str = "in_app"
    priority: str = "Medium"
    recurrence_rule: Optional[str] = None


class ReminderOut(BaseModel):
    id: int
    task_id: Optional[int] = None
    event_id: Optional[int] = None
    title: str
    message: Optional[str] = None
    remind_at: datetime
    channel: str
    priority: str
    status: str
    recurrence_rule: Optional[str] = None
    snoozed_until: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class NotificationLogOut(BaseModel):
    id: int
    channel: str
    title: str
    body: str
    delivery_status: str
    error_detail: Optional[str] = None
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
