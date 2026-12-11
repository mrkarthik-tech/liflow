from datetime import datetime, timedelta, timezone
from typing import List
import pytz
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, UserPreference
from app.models.task import Task
from app.models.calendar import CalendarEvent
from app.models.wellness import Habit, HabitLog, Workout, WaterLog, NutritionLog
from app.models.intelligence import AIConversation
from app.schemas.task import TaskOut
from app.schemas.calendar import EventOut
from app.schemas.intelligence import AssistantChatRequest, AssistantMessageOut, AssistantConfirmRequest
from app.services.priority_service import get_top_focus_tasks
from app.services.ai_service import run_assistant_query

router = APIRouter(prefix="/intelligence", tags=["Dashboard, Assistant & Insights"])


@router.get("/dashboard")
def get_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    tz_name = pref.timezone if pref else "Asia/Kolkata"
    tz = pytz.timezone(tz_name)
    now_local = datetime.now(tz)
    now_utc = datetime.now(timezone.utc)

    hour = now_local.hour
    if hour < 12:
        greeting = f"Good morning, {current_user.full_name.split()[0]}."
    elif hour < 17:
        greeting = f"Good afternoon, {current_user.full_name.split()[0]}."
    else:
        greeting = f"Good evening, {current_user.full_name.split()[0]}."

    all_tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.is_deleted == False).all()
    completed_tasks = [t for t in all_tasks if t.status == "Completed"]
    overdue_tasks = [
        t for t in all_tasks
        if t.status not in ("Completed", "Cancelled") and (
            t.status == "Overdue" or (t.due_date and t.due_date.replace(tzinfo=timezone.utc) < now_utc)
        )
    ]
    pending_tasks = [t for t in all_tasks if t.status in ("Pending", "In Progress", "Inbox")]
    high_priority = [t for t in all_tasks if t.status not in ("Completed", "Cancelled") and t.priority in ("Critical", "High")]

    today_start_utc = tz.localize(datetime(now_local.year, now_local.month, now_local.day, 0, 0)).astimezone(timezone.utc)
    today_end_utc = today_start_utc + timedelta(days=1)

    today_events = (
        db.query(CalendarEvent)
        .filter(
            CalendarEvent.user_id == current_user.id,
            CalendarEvent.is_deleted == False,
            CalendarEvent.start_time >= today_start_utc,
            CalendarEvent.start_time < today_end_utc,
        )
        .order_by(CalendarEvent.start_time.asc())
        .all()
    )

    upcoming_meetings = [e for e in today_events if e.end_time.replace(tzinfo=timezone.utc) >= now_utc]
    top_focus = get_top_focus_tasks(all_tasks, limit=3)

    # Wellness snapshot
    water_ml = sum(
        w.amount_ml for w in db.query(WaterLog).filter(WaterLog.user_id == current_user.id, WaterLog.logged_at >= today_start_utc).all()
    )
    nutrition_today = db.query(NutritionLog).filter(NutritionLog.user_id == current_user.id, NutritionLog.logged_at >= today_start_utc).all()
    protein_g = round(sum(n.protein_g for n in nutrition_today), 1)
    calories_kcal = sum(n.calories_kcal for n in nutrition_today)

    workouts_7d = db.query(Workout).filter(Workout.user_id == current_user.id, Workout.workout_date >= today_start_utc - timedelta(days=6)).all()
    habits = db.query(Habit).filter(Habit.user_id == current_user.id, Habit.is_active == True).all()
    habits_done_today = db.query(HabitLog).filter(
        HabitLog.user_id == current_user.id, HabitLog.log_date == now_local.date(), HabitLog.completed == True
    ).count()

    # Grounded AI Daily Insight
    insight_parts = [f"You have {len(pending_tasks)} active task(s) and {len(high_priority)} high-priority item(s)."]
    if overdue_tasks:
        insight_parts.append(f"{len(overdue_tasks)} task(s) are overdue and need attention.")
    if upcoming_meetings:
        next_ev = upcoming_meetings[0]
        next_time = next_ev.start_time.astimezone(tz).strftime("%I:%M %p")
        insight_parts.append(f"Your next scheduled event is '{next_ev.title}' at {next_time}.")
    else:
        insight_parts.append("No remaining meetings on your calendar today.")

    return {
        "greeting": greeting,
        "subtitle": "Here is your plan for today.",
        "local_date": now_local.strftime("%A, %B %d, %Y"),
        "timezone": tz_name,
        "overview": {
            "total_tasks": len(all_tasks),
            "completed_tasks": len(completed_tasks),
            "pending_tasks": len(pending_tasks),
            "overdue_tasks": len(overdue_tasks),
            "upcoming_meetings": len(upcoming_meetings),
            "high_priority_tasks": len(high_priority),
        },
        "priority_focus": [
            {
                "task": TaskOut.model_validate(item["task"]),
                "score": item["score"],
                "explanation": item["explanation"],
            }
            for item in top_focus
        ],
        "todays_schedule": [EventOut.model_validate(e) for e in today_events],
        "overdue_list": [TaskOut.model_validate(t) for t in overdue_tasks[:5]],
        "wellness": {
            "water_ml": water_ml,
            "water_goal_ml": pref.water_goal_ml if pref else 3500,
            "protein_g": protein_g,
            "protein_goal_g": pref.protein_goal_g if pref else 120,
            "calories_kcal": calories_kcal,
            "calorie_goal_kcal": pref.calorie_goal_kcal if pref else 2100,
            "workouts_this_week": len(workouts_7d),
            "habits_completed_today": habits_done_today,
            "habits_total": len(habits),
        },
        "ai_daily_insight": " ".join(insight_parts),
    }


@router.get("/insights")
def get_insights(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    now_utc = datetime.now(timezone.utc)
    all_tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.is_deleted == False).all()
    week_ago = now_utc - timedelta(days=7)
    month_ago = now_utc - timedelta(days=30)

    completed_week = [t for t in all_tasks if t.status == "Completed" and t.completed_at and t.completed_at.replace(tzinfo=timezone.utc) >= week_ago]
    completed_month = [t for t in all_tasks if t.status == "Completed" and t.completed_at and t.completed_at.replace(tzinfo=timezone.utc) >= month_ago]
    overdue_now = [t for t in all_tasks if t.status == "Overdue"]

    total_count = len(all_tasks)
    completed_count = len([t for t in all_tasks if t.status == "Completed"])
    completion_pct = round((completed_count / max(1, total_count)) * 100, 1)

    workouts_week = db.query(Workout).filter(Workout.user_id == current_user.id, Workout.workout_date >= week_ago).count()
    workouts_prev_week = db.query(Workout).filter(
        Workout.user_id == current_user.id,
        Workout.workout_date >= now_utc - timedelta(days=14),
        Workout.workout_date < week_ago,
    ).count()

    # 7-day trend
    daily_trend = []
    for d in range(6, -1, -1):
        day_date = (now_utc - timedelta(days=d)).date()
        comp_day = sum(
            1 for t in all_tasks
            if t.completed_at and t.completed_at.date() == day_date
        )
        water_day = sum(
            w.amount_ml for w in db.query(WaterLog).filter(WaterLog.user_id == current_user.id).all()
            if w.logged_at.date() == day_date
        )
        daily_trend.append({
            "day": day_date.strftime("%a"),
            "tasks_completed": comp_day,
            "water_liters": round(water_day / 1000.0, 2),
        })

    gym_trend = "improved" if workouts_week > workouts_prev_week else ("steady" if workouts_week == workouts_prev_week else "lower")
    weekly_report = (
        f"You completed {len(completed_week)} task(s) this week ({completion_pct}% overall completion rate). "
        f"You currently have {len(overdue_now)} overdue item(s). "
        f"Your gym attendance is {gym_trend} compared with last week ({workouts_week} vs {workouts_prev_week} sessions)."
    )

    return {
        "tasks_completed_week": len(completed_week),
        "tasks_completed_month": len(completed_month),
        "overdue_count": len(overdue_now),
        "completion_percentage": completion_pct,
        "workouts_week": workouts_week,
        "daily_trend": daily_trend,
        "weekly_ai_report": weekly_report,
    }


@router.get("/assistant/history", response_model=List[AssistantMessageOut])
def get_assistant_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(AIConversation)
        .filter(AIConversation.user_id == current_user.id)
        .order_by(AIConversation.created_at.asc())
        .limit(50)
        .all()
    )


@router.post("/assistant/chat", response_model=AssistantMessageOut)
def assistant_chat(
    payload: AssistantChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    tz_name = pref.timezone if pref else "Asia/Kolkata"

    user_msg = AIConversation(user_id=current_user.id, role="user", content=payload.message.strip())
    db.add(user_msg)
    db.flush()

    res = run_assistant_query(db, current_user.id, payload.message, tz_name)
    assistant_msg = AIConversation(
        user_id=current_user.id,
        role="assistant",
        content=res["content"],
        tool_calls_json=res["tool_calls"],
        pending_action_json=res["pending_action"],
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)
    return assistant_msg


@router.post("/assistant/confirm", response_model=AssistantMessageOut)
def confirm_assistant_action(
    payload: AssistantConfirmRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    msg = db.query(AIConversation).filter(
        AIConversation.id == payload.message_id, AIConversation.user_id == current_user.id
    ).first()
    if not msg or not msg.pending_action_json:
        raise HTTPException(status_code=404, detail="Pending action not found")

    action = msg.pending_action_json
    if not payload.approve:
        msg.pending_action_json = None
        reply = AIConversation(user_id=current_user.id, role="assistant", content="Action cancelled as requested.")
        db.add(reply)
        db.commit()
        db.refresh(reply)
        return reply

    act_type = action.get("action_type")
    data = action.get("payload", {})
    result_text = "Action executed."

    if act_type == "create_task":
        due_dt = datetime.fromisoformat(data["due_date"]) if data.get("due_date") else None
        t = Task(
            user_id=current_user.id,
            title=data["title"],
            category=data.get("category", "Work"),
            priority=data.get("priority", "Medium"),
            due_date=due_dt,
            due_time=data.get("due_time"),
            source="assistant",
        )
        db.add(t)
        result_text = f"Created task **{t.title}** in My Tasks."
    elif act_type == "reschedule_task":
        t = db.query(Task).filter(Task.id == data["task_id"], Task.user_id == current_user.id).first()
        if t:
            t.due_date = datetime.fromisoformat(data["due_date"])
            if data.get("due_time"):
                t.due_time = data["due_time"]
            if t.status == "Overdue":
                t.status = "Pending"
            result_text = f"Rescheduled **{t.title}** successfully."

    msg.pending_action_json = None
    reply = AIConversation(user_id=current_user.id, role="assistant", content=result_text)
    db.add(reply)
    db.commit()
    db.refresh(reply)
    return reply
