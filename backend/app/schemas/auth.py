from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field


class UserRegister(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=1, max_length=255)
    seed_demo: bool = True


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserPreferenceOut(BaseModel):
    timezone: str
    working_hours_start: str
    working_hours_end: str
    daily_reminder_time: str
    eod_summary_time: str
    quiet_hours_start: str
    quiet_hours_end: str
    water_goal_ml: int
    protein_goal_g: int
    calorie_goal_kcal: int
    productivity_goals: List[str] = []
    fitness_goals: List[str] = []
    notification_channels: Dict[str, bool] = {}
    theme: str

    class Config:
        from_attributes = True


class UserPreferenceUpdate(BaseModel):
    timezone: Optional[str] = None
    working_hours_start: Optional[str] = None
    working_hours_end: Optional[str] = None
    daily_reminder_time: Optional[str] = None
    eod_summary_time: Optional[str] = None
    quiet_hours_start: Optional[str] = None
    quiet_hours_end: Optional[str] = None
    water_goal_ml: Optional[int] = Field(default=None, ge=500, le=10000)
    protein_goal_g: Optional[int] = Field(default=None, ge=20, le=500)
    calorie_goal_kcal: Optional[int] = Field(default=None, ge=800, le=6000)
    productivity_goals: Optional[List[str]] = None
    fitness_goals: Optional[List[str]] = None
    notification_channels: Optional[Dict[str, bool]] = None
    theme: Optional[str] = None


class OnboardingRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=255)
    timezone: str = "Asia/Kolkata"
    working_hours_start: str = "09:00"
    working_hours_end: str = "18:00"
    daily_reminder_time: str = "08:30"
    productivity_goals: List[str] = []
    fitness_goals: List[str] = []
    notification_channels: Dict[str, bool] = {"in_app": True, "push": False, "whatsapp": False, "email": False}
    water_goal_ml: int = 3500
    protein_goal_g: int = 120


class UserOut(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    avatar_url: Optional[str] = None
    is_active: bool
    is_onboarded: bool
    created_at: datetime
    preferences: Optional[UserPreferenceOut] = None

    class Config:
        from_attributes = True


class UserProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
