from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)


class AssistantPendingAction(BaseModel):
    action_id: str
    action_type: str  # create_task, reschedule_task, create_event, complete_task
    summary: str
    payload: Dict[str, Any]


class AssistantMessageOut(BaseModel):
    id: int
    role: str
    content: str
    tool_calls_json: List[Dict[str, Any]] = []
    pending_action_json: Optional[Dict[str, Any]] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AssistantConfirmRequest(BaseModel):
    message_id: int
    approve: bool = True
