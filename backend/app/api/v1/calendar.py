from datetime import datetime, timedelta, timezone
from typing import List, Optional
import pytz
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, UserPreference
from app.models.calendar import CalendarEvent
from app.schemas.calendar import EventCreate, EventUpdate, EventOut, ScheduleSuggestionRequest

router = APIRouter(prefix="/calendar", tags=["Calendar"])


@router.get("/events", response_model=List[EventOut])
def list_events(
    start: Optional[datetime] = Query(default=None),
    end: Optional[datetime] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(CalendarEvent).filter(CalendarEvent.user_id == current_user.id, CalendarEvent.is_deleted == False)
    if start:
        q = q.filter(CalendarEvent.end_time >= start)
    if end:
        q = q.filter(CalendarEvent.start_time <= end)
    return q.order_by(CalendarEvent.start_time.asc()).all()


@router.post("/events", response_model=EventOut, status_code=201)
def create_event(payload: EventCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.end_time <= payload.start_time:
        raise HTTPException(status_code=400, detail="end_time must be after start_time")
    ev = CalendarEvent(
        user_id=current_user.id,
        title=payload.title.strip(),
        description=payload.description,
        event_type=payload.event_type,
        start_time=payload.start_time,
        end_time=payload.end_time,
        location=payload.location,
        attendees=payload.attendees,
        recurrence_rule=payload.recurrence_rule,
        color=payload.color,
        is_all_day=payload.is_all_day,
        source="liflow",
    )
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return ev


@router.patch("/events/{event_id}", response_model=EventOut)
def update_event(
    event_id: int,
    payload: EventUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    ev = db.query(CalendarEvent).filter(
        CalendarEvent.id == event_id, CalendarEvent.user_id == current_user.id, CalendarEvent.is_deleted == False
    ).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(ev, field, val)
    db.commit()
    db.refresh(ev)
    return ev


@router.delete("/events/{event_id}")
def delete_event(event_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ev = db.query(CalendarEvent).filter(
        CalendarEvent.id == event_id, CalendarEvent.user_id == current_user.id, CalendarEvent.is_deleted == False
    ).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Event not found")
    ev.is_deleted = True
    db.commit()
    return {"message": "Event deleted"}


@router.get("/tomorrow", response_model=List[EventOut])
def tomorrow_at_a_glance(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    tz = pytz.timezone(pref.timezone if pref else "Asia/Kolkata")
    now_local = datetime.now(tz)
    tom = (now_local + timedelta(days=1)).date()
    start_utc = tz.localize(datetime(tom.year, tom.month, tom.day, 0, 0)).astimezone(timezone.utc)
    end_utc = start_utc + timedelta(days=1)

    return (
        db.query(CalendarEvent)
        .filter(
            CalendarEvent.user_id == current_user.id,
            CalendarEvent.is_deleted == False,
            CalendarEvent.start_time >= start_utc,
            CalendarEvent.start_time < end_utc,
        )
        .order_by(CalendarEvent.start_time.asc())
        .all()
    )


@router.post("/suggest-slots")
def suggest_free_slots(
    payload: ScheduleSuggestionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    tz = pytz.timezone(pref.timezone if pref else "Asia/Kolkata")
    now_local = datetime.now(tz)

    if payload.target_date:
        target = datetime.strptime(payload.target_date, "%Y-%m-%d").date()
    else:
        target = now_local.date()

    work_start_h, work_start_m = (int(x) for x in (pref.working_hours_start if pref else "09:00").split(":"))
    work_end_h, work_end_m = (int(x) for x in (pref.working_hours_end if pref else "18:00").split(":"))

    day_start = tz.localize(datetime(target.year, target.month, target.day, work_start_h, work_start_m))
    day_end = tz.localize(datetime(target.year, target.month, target.day, work_end_h, work_end_m))

    events = (
        db.query(CalendarEvent)
        .filter(
            CalendarEvent.user_id == current_user.id,
            CalendarEvent.is_deleted == False,
            CalendarEvent.start_time >= day_start.astimezone(timezone.utc),
            CalendarEvent.end_time <= day_end.astimezone(timezone.utc),
        )
        .order_by(CalendarEvent.start_time.asc())
        .all()
    )

    busy = [(e.start_time.astimezone(tz), e.end_time.astimezone(tz)) for e in events]
    slots = []
    cursor = max(day_start, now_local) if target == now_local.date() else day_start
    delta = timedelta(minutes=payload.duration_min)

    for b_start, b_end in busy:
        if cursor + delta <= b_start:
            slots.append({"start": cursor.isoformat(), "end": (cursor + delta).isoformat()})
        cursor = max(cursor, b_end)

    if cursor + delta <= day_end:
        slots.append({"start": cursor.isoformat(), "end": (cursor + delta).isoformat()})

    return {"date": str(target), "duration_min": payload.duration_min, "suggested_slots": slots[:5]}
