from datetime import datetime, timedelta, timezone, date
from typing import List
import pytz
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, UserPreference
from app.models.wellness import Habit, HabitLog, Workout, Exercise, WaterLog, NutritionLog
from app.schemas.wellness import (
    HabitCreate,
    HabitOut,
    HabitLogOut,
    WorkoutCreate,
    WorkoutOut,
    WaterLogCreate,
    WaterLogOut,
    NutritionLogCreate,
    NutritionLogOut,
)

router = APIRouter(prefix="/wellness", tags=["Wellness & Fitness"])


def _user_today(db: Session, user_id: int) -> date:
    pref = db.query(UserPreference).filter(UserPreference.user_id == user_id).first()
    tz = pytz.timezone(pref.timezone if pref else "Asia/Kolkata")
    return datetime.now(tz).date()


@router.get("/dashboard")
def wellness_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    tz_name = pref.timezone if pref else "Asia/Kolkata"
    tz = pytz.timezone(tz_name)
    now_local = datetime.now(tz)
    today_local = now_local.date()
    today_start_utc = tz.localize(datetime(today_local.year, today_local.month, today_local.day, 0, 0)).astimezone(timezone.utc)
    week_start_utc = today_start_utc - timedelta(days=6)

    water_today = db.query(WaterLog).filter(WaterLog.user_id == current_user.id, WaterLog.logged_at >= today_start_utc).all()
    water_ml = sum(w.amount_ml for w in water_today)
    water_goal = pref.water_goal_ml if pref else 3500

    nutrition_today = db.query(NutritionLog).filter(NutritionLog.user_id == current_user.id, NutritionLog.logged_at >= today_start_utc).all()
    protein_g = round(sum(n.protein_g for n in nutrition_today), 1)
    calories_kcal = sum(n.calories_kcal for n in nutrition_today)
    carbs_g = round(sum(n.carbs_g for n in nutrition_today), 1)
    fats_g = round(sum(n.fats_g for n in nutrition_today), 1)

    workouts_7d = db.query(Workout).filter(Workout.user_id == current_user.id, Workout.workout_date >= week_start_utc).order_by(Workout.workout_date.desc()).all()
    habits = db.query(Habit).filter(Habit.user_id == current_user.id, Habit.is_active == True).all()
    completed_today_count = db.query(HabitLog).filter(
        HabitLog.user_id == current_user.id,
        HabitLog.log_date == today_local,
        HabitLog.completed == True,
    ).count()

    return {
        "water_ml": water_ml,
        "water_goal_ml": water_goal,
        "water_pct": min(100, round((water_ml / max(1, water_goal)) * 100)),
        "protein_g": protein_g,
        "protein_goal_g": pref.protein_goal_g if pref else 120,
        "calories_kcal": calories_kcal,
        "calorie_goal_kcal": pref.calorie_goal_kcal if pref else 2100,
        "carbs_g": carbs_g,
        "fats_g": fats_g,
        "workouts_this_week": len(workouts_7d),
        "workout_minutes_week": sum(w.duration_min for w in workouts_7d),
        "habits_total": len(habits),
        "habits_completed_today": completed_today_count,
        "habit_completion_rate": round((completed_today_count / max(1, len(habits))) * 100) if habits else 0,
    }


# --- Habits ---
@router.get("/habits", response_model=List[HabitOut])
def list_habits(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today_local = _user_today(db, current_user.id)
    habits = db.query(Habit).filter(Habit.user_id == current_user.id, Habit.is_active == True).all()
    out = []
    for h in habits:
        recent = (
            db.query(HabitLog)
            .filter(HabitLog.habit_id == h.id)
            .order_by(HabitLog.log_date.desc())
            .limit(14)
            .all()
        )
        done_today = any(r.log_date == today_local and r.completed for r in recent)
        out.append(
            HabitOut(
                id=h.id,
                name=h.name,
                description=h.description,
                frequency=h.frequency,
                target_per_week=h.target_per_week,
                category=h.category,
                current_streak=h.current_streak,
                best_streak=h.best_streak,
                color=h.color,
                is_active=h.is_active,
                is_demo=h.is_demo,
                completed_today=done_today,
                recent_logs=[HabitLogOut.model_validate(r) for r in recent],
            )
        )
    return out


@router.post("/habits", response_model=HabitOut, status_code=201)
def create_habit(payload: HabitCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    h = Habit(
        user_id=current_user.id,
        name=payload.name.strip(),
        description=payload.description,
        frequency=payload.frequency,
        target_per_week=payload.target_per_week,
        category=payload.category,
        color=payload.color,
    )
    db.add(h)
    db.commit()
    db.refresh(h)
    return HabitOut(
        id=h.id, name=h.name, description=h.description, frequency=h.frequency,
        target_per_week=h.target_per_week, category=h.category, current_streak=h.current_streak,
        best_streak=h.best_streak, color=h.color, is_active=h.is_active, is_demo=h.is_demo,
        completed_today=False, recent_logs=[],
    )


@router.post("/habits/{habit_id}/toggle")
def toggle_habit_today(habit_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    h = db.query(Habit).filter(Habit.id == habit_id, Habit.user_id == current_user.id).first()
    if not h:
        raise HTTPException(status_code=404, detail="Habit not found")
    today_local = _user_today(db, current_user.id)
    log = db.query(HabitLog).filter(HabitLog.habit_id == h.id, HabitLog.log_date == today_local).first()
    if log:
        db.delete(log)
        h.current_streak = max(0, h.current_streak - 1)
        completed = False
    else:
        db.add(HabitLog(habit_id=h.id, user_id=current_user.id, log_date=today_local, completed=True))
        h.current_streak += 1
        h.best_streak = max(h.best_streak, h.current_streak)
        completed = True
    db.commit()
    return {"habit_id": h.id, "completed_today": completed, "current_streak": h.current_streak}


@router.delete("/habits/{habit_id}")
def delete_habit(habit_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    h = db.query(Habit).filter(Habit.id == habit_id, Habit.user_id == current_user.id).first()
    if not h:
        raise HTTPException(status_code=404, detail="Habit not found")
    db.delete(h)
    db.commit()
    return {"message": "Habit deleted"}


# --- Workouts ---
@router.get("/workouts", response_model=List[WorkoutOut])
def list_workouts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Workout).filter(Workout.user_id == current_user.id).order_by(Workout.workout_date.desc()).all()


@router.post("/workouts", response_model=WorkoutOut, status_code=201)
def create_workout(payload: WorkoutCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    w = Workout(
        user_id=current_user.id,
        title=payload.title.strip(),
        workout_type=payload.workout_type,
        duration_min=payload.duration_min,
        calories_burned=payload.calories_burned,
        workout_date=payload.workout_date or datetime.now(timezone.utc),
        notes=payload.notes,
    )
    db.add(w)
    db.flush()
    for ex in payload.exercises:
        db.add(Exercise(
            workout_id=w.id,
            user_id=current_user.id,
            name=ex.name,
            sets=ex.sets,
            reps=ex.reps,
            weight_kg=ex.weight_kg,
            is_pr=ex.is_pr,
        ))
    db.commit()
    db.refresh(w)
    return w


# --- Water ---
@router.get("/water", response_model=List[WaterLogOut])
def list_water_logs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(WaterLog).filter(WaterLog.user_id == current_user.id).order_by(WaterLog.logged_at.desc()).limit(30).all()


@router.post("/water", response_model=WaterLogOut, status_code=201)
def log_water(payload: WaterLogCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    w = WaterLog(user_id=current_user.id, amount_ml=payload.amount_ml)
    db.add(w)
    db.commit()
    db.refresh(w)
    return w


# --- Nutrition ---
@router.get("/nutrition", response_model=List[NutritionLogOut])
def list_nutrition_logs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(NutritionLog).filter(NutritionLog.user_id == current_user.id).order_by(NutritionLog.logged_at.desc()).limit(30).all()


@router.post("/nutrition", response_model=NutritionLogOut, status_code=201)
def log_nutrition(payload: NutritionLogCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = NutritionLog(
        user_id=current_user.id,
        meal_name=payload.meal_name.strip(),
        protein_g=payload.protein_g,
        calories_kcal=payload.calories_kcal,
        carbs_g=payload.carbs_g,
        fats_g=payload.fats_g,
    )
    db.add(n)
    db.commit()
    db.refresh(n)
    return n
