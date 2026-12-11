from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    get_current_user,
)
from app.models.user import User, UserPreference, AuditLog
from app.models.task import Task
from app.models.calendar import CalendarEvent
from app.models.wellness import Habit, Workout, WaterLog, NutritionLog
from app.schemas.auth import (
    UserRegister,
    UserLogin,
    TokenResponse,
    UserOut,
    UserPreferenceUpdate,
    UserPreferenceOut,
    OnboardingRequest,
    UserProfileUpdate,
)
from app.services.demo_service import seed_demo_data_for_user, clear_demo_data_for_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email is already registered")

    user = User(
        email=payload.email.lower(),
        hashed_password=get_password_hash(payload.password),
        full_name=payload.full_name.strip(),
        is_onboarded=False,
    )
    db.add(user)
    db.flush()

    pref = UserPreference(user_id=user.id)
    db.add(pref)
    db.add(AuditLog(user_id=user.id, action="user_registered", resource_type="user", resource_id=str(user.id)))
    db.commit()

    if payload.seed_demo:
        seed_demo_data_for_user(db, user.id)

    return TokenResponse(
        access_token=create_access_token({"sub": str(user.id)}),
        refresh_token=create_refresh_token({"sub": str(user.id)}),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower(), User.is_deleted == False).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")

    db.add(AuditLog(user_id=user.id, action="user_login", resource_type="user", resource_id=str(user.id)))
    db.commit()

    return TokenResponse(
        access_token=create_access_token({"sub": str(user.id)}),
        refresh_token=create_refresh_token({"sub": str(user.id)}),
    )


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/profile", response_model=UserOut)
def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.avatar_url is not None:
        current_user.avatar_url = payload.avatar_url
    db.commit()
    db.refresh(current_user)
    return current_user


@router.post("/onboarding", response_model=UserOut)
def complete_onboarding(
    payload: OnboardingRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.full_name = payload.full_name.strip()
    current_user.is_onboarded = True

    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    if not pref:
        pref = UserPreference(user_id=current_user.id)
        db.add(pref)

    pref.timezone = payload.timezone
    pref.working_hours_start = payload.working_hours_start
    pref.working_hours_end = payload.working_hours_end
    pref.daily_reminder_time = payload.daily_reminder_time
    pref.productivity_goals = payload.productivity_goals
    pref.fitness_goals = payload.fitness_goals
    pref.notification_channels = payload.notification_channels
    pref.water_goal_ml = payload.water_goal_ml
    pref.protein_goal_g = payload.protein_goal_g

    db.add(AuditLog(user_id=current_user.id, action="onboarding_completed", resource_type="user", resource_id=str(current_user.id)))
    db.commit()
    db.refresh(current_user)
    return current_user


@router.patch("/preferences", response_model=UserPreferenceOut)
def update_preferences(
    payload: UserPreferenceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    if not pref:
        pref = UserPreference(user_id=current_user.id)
        db.add(pref)

    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(pref, field, val)

    db.commit()
    db.refresh(pref)
    return pref


@router.post("/demo/clear")
def clear_demo_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    counts = clear_demo_data_for_user(db, current_user.id)
    return {"message": "Demo data removed", "deleted": counts}


@router.post("/demo/seed")
def seed_demo_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    seed_demo_data_for_user(db, current_user.id)
    return {"message": "Demo data seeded"}


@router.get("/export")
def export_user_data(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.is_deleted == False).all()
    events = db.query(CalendarEvent).filter(CalendarEvent.user_id == current_user.id, CalendarEvent.is_deleted == False).all()
    habits = db.query(Habit).filter(Habit.user_id == current_user.id).all()
    workouts = db.query(Workout).filter(Workout.user_id == current_user.id).all()
    water = db.query(WaterLog).filter(WaterLog.user_id == current_user.id).all()
    nutrition = db.query(NutritionLog).filter(NutritionLog.user_id == current_user.id).all()

    return {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "user": {"id": current_user.id, "email": current_user.email, "full_name": current_user.full_name},
        "tasks": [{"id": t.id, "title": t.title, "status": t.status, "priority": t.priority, "category": t.category} for t in tasks],
        "calendar_events": [{"id": e.id, "title": e.title, "start_time": e.start_time.isoformat(), "end_time": e.end_time.isoformat()} for e in events],
        "habits": [{"id": h.id, "name": h.name, "current_streak": h.current_streak} for h in habits],
        "workouts_count": len(workouts),
        "water_logs_count": len(water),
        "nutrition_logs_count": len(nutrition),
    }


@router.delete("/account")
def delete_account(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    current_user.is_deleted = True
    current_user.is_active = False
    db.add(AuditLog(user_id=current_user.id, action="account_deleted", resource_type="user", resource_id=str(current_user.id)))
    db.commit()
    return {"message": "Account deactivated and marked for deletion"}
