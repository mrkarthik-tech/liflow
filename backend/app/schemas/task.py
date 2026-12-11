from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class TaskTagOut(BaseModel):
    id: int
    name: str
    color: str

    class Config:
        from_attributes = True


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    category: str = "Work"
    priority: str = "Medium"
    status: str = "Pending"
    project_id: Optional[int] = None
    start_date: Optional[datetime] = None
    due_date: Optional[datetime] = None
    due_time: Optional[str] = None
    estimated_duration_min: Optional[int] = Field(default=30, ge=5, le=1440)
    recurrence_rule: Optional[str] = None
    reminder_config: Dict[str, Any] = {}
    tags: List[str] = []


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    category: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    project_id: Optional[int] = None
    start_date: Optional[datetime] = None
    due_date: Optional[datetime] = None
    due_time: Optional[str] = None
    estimated_duration_min: Optional[int] = None
    actual_duration_min: Optional[int] = None
    recurrence_rule: Optional[str] = None
    reminder_config: Optional[Dict[str, Any]] = None
    tags: Optional[List[str]] = None


class TaskReschedule(BaseModel):
    due_date: datetime
    due_time: Optional[str] = None


class TaskBulkAction(BaseModel):
    task_ids: List[int]
    action: str  # complete, delete, set_status, set_priority
    value: Optional[str] = None


class TaskOut(BaseModel):
    id: int
    user_id: int
    project_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    category: str
    priority: str
    status: str
    start_date: Optional[datetime] = None
    due_date: Optional[datetime] = None
    due_time: Optional[str] = None
    estimated_duration_min: Optional[int] = None
    actual_duration_min: Optional[int] = None
    source: str
    recurrence_rule: Optional[str] = None
    reminder_config: Dict[str, Any] = {}
    priority_explanation: Optional[str] = None
    missed_count: int
    completed_at: Optional[datetime] = None
    is_demo: bool
    created_at: datetime
    updated_at: datetime
    tags: List[TaskTagOut] = []

    class Config:
        from_attributes = True


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = None
    color: str = "#E5C6F6"


class ProjectOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    color: str
    is_archived: bool
    is_demo: bool
    created_at: datetime

    class Config:
        from_attributes = True
