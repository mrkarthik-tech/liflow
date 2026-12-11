from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.calendar import Reminder, NotificationLog, CalendarEvent
from app.models.task import Task
from app.schemas.calendar import ReminderCreate, ReminderOut, NotificationLogOut
from app.services.notification_service import dispatch_notification, process_due_reminders

router = APIRouter(prefix="/reminders", tags=["Reminders & Notifications"])


@router.get("", response_model=List[ReminderOut])
def list_reminders(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(Reminder)
        .filter(Reminder.user_id == current_user.id)
        .order_by(Reminder.remind_at.asc())
        .all()
    )


@router.post("", response_model=ReminderOut, status_code=201)
def create_reminder(payload: ReminderCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rem = Reminder(
        user_id=current_user.id,
        task_id=payload.task_id,
        event_id=payload.event_id,
        title=payload.title.strip(),
        message=payload.message,
        remind_at=payload.remind_at,
        channel=payload.channel,
        priority=payload.priority,
        recurrence_rule=payload.recurrence_rule,
    )
    db.add(rem)
    db.commit()
    db.refresh(rem)
    return rem


@router.post("/{reminder_id}/snooze", response_model=ReminderOut)
def snooze_reminder(
    reminder_id: int,
    minutes: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rem = db.query(Reminder).filter(Reminder.id == reminder_id, Reminder.user_id == current_user.id).first()
    if not rem:
        raise HTTPException(status_code=404, detail="Reminder not found")
    new_time = datetime.now(timezone.utc) + timedelta(minutes=minutes)
    rem.remind_at = new_time
    rem.snoozed_until = new_time
    rem.status = "scheduled"
    db.commit()
    db.refresh(rem)
    return rem


@router.delete("/{reminder_id}")
def delete_reminder(reminder_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rem = db.query(Reminder).filter(Reminder.id == reminder_id, Reminder.user_id == current_user.id).first()
    if not rem:
        raise HTTPException(status_code=404, detail="Reminder not found")
    db.delete(rem)
    db.commit()
    return {"message": "Reminder deleted"}


@router.get("/notifications", response_model=List[NotificationLogOut])
def list_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(NotificationLog)
        .filter(NotificationLog.user_id == current_user.id)
        .order_by(NotificationLog.created_at.desc())
        .limit(50)
        .all()
    )


@router.post("/notifications/{log_id}/read")
def mark_notification_read(log_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log = db.query(NotificationLog).filter(NotificationLog.id == log_id, NotificationLog.user_id == current_user.id).first()
    if not log:
        raise HTTPException(status_code=404, detail="Notification not found")
    log.is_read = True
    db.commit()
    return {"message": "Marked as read"}


@router.post("/process-due")
def trigger_due_reminders(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    count = process_due_reminders(db)
    return {"processed": count}


@router.post("/eod-briefing")
def send_eod_briefing(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    tomorrow = now + timedelta(days=1)
    incomplete = db.query(Task).filter(
        Task.user_id == current_user.id, Task.is_deleted == False, Task.status.in_(["Pending", "In Progress", "Overdue"])
    ).count()
    tom_events = db.query(CalendarEvent).filter(
        CalendarEvent.user_id == current_user.id,
        CalendarEvent.is_deleted == False,
        CalendarEvent.start_time >= now,
        CalendarEvent.start_time <= tomorrow + timedelta(days=1),
    ).count()

    body = f"Your day is almost over. You have {incomplete} incomplete task(s) and {tom_events} upcoming event(s) over the next 24h."
    log = dispatch_notification(db, current_user.id, "End-of-Day Briefing", body, channel="in_app")
    return {"notification": NotificationLogOut.model_validate(log)}
