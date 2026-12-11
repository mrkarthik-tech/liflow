from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, Field


class HabitCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    description: Optional[str] = None
    frequency: str = "daily"
    target_per_week: int = Field(default=7, ge=1, le=7)
    category: str = "Health"
    color: str = "#E5C6F6"


class HabitLogOut(BaseModel):
    id: int
    log_date: date
    completed: bool
    notes: Optional[str] = None

    class Config:
        from_attributes = True


class HabitOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    frequency: str
    target_per_week: int
    category: str
    current_streak: int
    best_streak: int
    color: str
    is_active: bool
    is_demo: bool
    completed_today: bool = False
    recent_logs: List[HabitLogOut] = []

    class Config:
        from_attributes = True


class ExerciseCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    sets: int = Field(default=3, ge=1, le=50)
    reps: int = Field(default=10, ge=1, le=500)
    weight_kg: float = Field(default=0.0, ge=0.0, le=1000.0)
    is_pr: bool = False


class ExerciseOut(BaseModel):
    id: int
    name: str
    sets: int
    reps: int
    weight_kg: float
    is_pr: bool

    class Config:
        from_attributes = True


class WorkoutCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    workout_type: str = "Strength"
    duration_min: int = Field(default=45, ge=5, le=600)
    calories_burned: Optional[int] = Field(default=250, ge=0, le=5000)
    workout_date: Optional[datetime] = None
    notes: Optional[str] = None
    exercises: List[ExerciseCreate] = []


class WorkoutOut(BaseModel):
    id: int
    title: str
    workout_type: str
    duration_min: int
    calories_burned: Optional[int] = None
    workout_date: datetime
    notes: Optional[str] = None
    is_demo: bool
    exercises: List[ExerciseOut] = []

    class Config:
        from_attributes = True


class WaterLogCreate(BaseModel):
    amount_ml: int = Field(..., ge=50, le=5000)


class WaterLogOut(BaseModel):
    id: int
    amount_ml: int
    logged_at: datetime

    class Config:
        from_attributes = True


class NutritionLogCreate(BaseModel):
    meal_name: str = Field(..., min_length=1, max_length=150)
    protein_g: float = Field(default=0.0, ge=0.0, le=500.0)
    calories_kcal: int = Field(default=0, ge=0, le=5000)
    carbs_g: float = Field(default=0.0, ge=0.0, le=1000.0)
    fats_g: float = Field(default=0.0, ge=0.0, le=500.0)


class NutritionLogOut(BaseModel):
    id: int
    meal_name: str
    protein_g: float
    calories_kcal: int
    carbs_g: float
    fats_g: float
    logged_at: datetime

    class Config:
        from_attributes = True
