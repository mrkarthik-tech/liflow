import json
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Dict, Any, Optional, Tuple
import pytz
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.task import Task
from app.models.calendar import CalendarEvent
from app.models.wellness import Habit, Workout, WaterLog, NutritionLog
from app.services.priority_service import get_top_focus_tasks


def get_user_now(tz_name: str = "Asia/Kolkata") -> datetime:
    try:
        tz = pytz.timezone(tz_name)
    except Exception:
        tz = pytz.timezone("Asia/Kolkata")
    return datetime.now(tz)


def parse_natural_datetime(text: str, tz_name: str = "Asia/Kolkata") -> Tuple[Optional[datetime], Optional[str], Optional[str], Optional[str]]:
    """
    Returns (due_date_utc, due_time_str, recurrence_rule, ambiguity_note).
    Always grounds relative dates against actual current date in user's timezone.
    """
    lower = text.lower()
    now_local = get_user_now(tz_name)
    target_date = None
    due_time = None
    recurrence = None
    ambiguity = None

    # Time extraction (e.g. "1:30 PM", "14:00", "9 AM")
    time_match = re.search(r"\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b", lower)
    if time_match:
        hour = int(time_match.group(1))
        minute = int(time_match.group(2) or 0)
        ampm = time_match.group(3)
        if ampm == "pm" and hour < 12:
            hour += 12
        elif ampm == "am" and hour == 12:
            hour = 0
        due_time = f"{hour:02d}:{minute:02d}"
    else:
        time_24 = re.search(r"\b([01]?\d|2[0-3]):([0-5]\d)\b", lower)
        if time_24:
            due_time = f"{int(time_24.group(1)):02d}:{time_24.group(2)}"

    # Relative time phrases
    in_hours = re.search(r"\bin\s+(\d+|one|two|three|four)\s+hours?\b", lower)
    if in_hours:
        word_map = {"one": 1, "two": 2, "three": 3, "four": 4}
        val = in_hours.group(1)
        hrs = int(val) if val.isdigit() else word_map.get(val, 2)
        dt_local = now_local + timedelta(hours=hrs)
        return dt_local.astimezone(timezone.utc), dt_local.strftime("%H:%M"), None, None

    if "today evening" in lower or "this evening" in lower:
        target_date = now_local.date()
        due_time = due_time or "19:00"
    elif "today" in lower:
        target_date = now_local.date()
    elif "tomorrow" in lower:
        target_date = (now_local + timedelta(days=1)).date()
    elif "this weekend" in lower:
        days_until_sat = (5 - now_local.weekday()) % 7
        target_date = (now_local + timedelta(days=days_until_sat or 7)).date()
    elif "next month" in lower:
        target_date = (now_local + timedelta(days=30)).date()
        ambiguity = "Exact day next month was not specified; defaulted to +30 days."

    # Weekday parsing (e.g., "every Friday", "next Monday", "by Sunday")
    weekdays = {
        "monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3,
        "friday": 4, "saturday": 5, "sunday": 6,
    }
    for day_name, day_idx in weekdays.items():
        if f"every {day_name}" in lower:
            recurrence = f"weekly_{day_name}"
            days_ahead = (day_idx - now_local.weekday()) % 7 or 7
            target_date = (now_local + timedelta(days=days_ahead)).date()
            break
        elif f"next {day_name}" in lower or f"by {day_name}" in lower or f"on {day_name}" in lower:
            days_ahead = (day_idx - now_local.weekday()) % 7
            if days_ahead == 0:
                days_ahead = 7
            target_date = (now_local + timedelta(days=days_ahead)).date()
            break

    if "every day" in lower or "daily" in lower:
        recurrence = "daily"
        if not target_date:
            target_date = now_local.date()

    if target_date is not None:
        hour, minute = (int(x) for x in (due_time or "18:00").split(":"))
        tz = now_local.tzinfo
        local_dt = datetime(target_date.year, target_date.month, target_date.day, hour, minute, tzinfo=tz)
        return local_dt.astimezone(timezone.utc), due_time, recurrence, ambiguity

    if any(w in lower for w in ["soon", "later", "sometime"]):
        ambiguity = "Deadline is ambiguous; please confirm a specific date."

    return None, due_time, recurrence, ambiguity


def _deterministic_extract(raw_text: str, tz_name: str = "Asia/Kolkata") -> List[Dict[str, Any]]:
    """Split transcript into sentences/clauses and extract structured items accurately."""
    sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\band also\b", raw_text) if s.strip()]
    items: List[Dict[str, Any]] = []
    last_meeting_dt: Optional[datetime] = None
    last_meeting_time: Optional[str] = None

    for sent in sentences:
        lower = sent.lower()
        due_dt, due_time, recurrence, ambiguity = parse_natural_datetime(sent, tz_name)

        # Handle "before that" / "before the meeting" dependency
        if ("before that" in lower or "before the meeting" in lower) and last_meeting_dt:
            due_dt = last_meeting_dt - timedelta(hours=1)
            due_time = due_dt.astimezone(pytz.timezone(tz_name)).strftime("%H:%M")

        # Determine item_type & category
        item_type = "Task"
        category = "Work"
        priority = "Medium"
        duration = 30
        related_person = None

        if any(k in lower for k in ["meeting", "call with", "sync with", "discussion", "standup", "interview"]):
            item_type = "Meeting"
            category = "Meetings"
            priority = "High"
            duration = 60
            last_meeting_dt = due_dt
            last_meeting_time = due_time
        elif any(k in lower for k in ["remind me", "reminder"]):
            item_type = "Reminder"
            category = "Personal"
            duration = 15
        elif any(k in lower for k in ["gym", "workout", "run", "exercise", "water", "protein"]):
            item_type = "Habit" if recurrence else "Task"
            category = "Health"
            duration = 60
        elif any(k in lower for k in ["assignment", "study", "exam", "dsa", "lecture", "homework"]):
            item_type = "Task"
            category = "Study"
            priority = "High"
            duration = 60
        elif any(k in lower for k in ["project", "report", "presentation", "deploy", "submit"]):
            category = "Projects"
            priority = "High"
            duration = 90

        if any(k in lower for k in ["urgent", "critical", "asap", "immediately"]):
            priority = "Critical"

        # Extract related person ("with the client", "with Sarah")
        person_match = re.search(r"\bwith\s+(?:the\s+)?([A-Z][a-z]+|client|team|manager|mentor)\b", sent)
        if person_match:
            related_person = person_match.group(1).title()

        # Clean title
        title = re.sub(
            r"^(?:i also need to|i need to|i have a|i have|please|remind me to|tomorrow at \d{1,2}(?::\d{2})?\s*(?:am|pm)?\s*)",
            "",
            sent,
            flags=re.IGNORECASE,
        ).strip(" .,")
        if title:
            title = title[0].upper() + title[1:]
        else:
            title = sent[:80]

        if item_type == "Meeting" and related_person and "meeting" in lower:
            title = f"{related_person} meeting"

        suggested_reminders = ["30 minutes before", "9:00 AM on due day"] if due_dt else ["Daily morning digest"]

        items.append({
            "title": title[:240],
            "description": f"Extracted from transcript: \"{sent}\"",
            "item_type": item_type,
            "category": category,
            "priority": priority,
            "start_date": None,
            "due_date": due_dt,
            "due_time": due_time,
            "estimated_duration_min": duration,
            "location": None,
            "related_person": related_person,
            "confidence_score": 0.92 if due_dt else 0.80,
            "ambiguity_notes": ambiguity,
            "suggested_reminders": suggested_reminders,
            "recurrence_rule": recurrence,
        })

    return items


async def extract_items_from_transcript(raw_text: str, tz_name: str = "Asia/Kolkata") -> List[Dict[str, Any]]:
    """
    Uses configured LLM provider if API key is present, otherwise uses deterministic structured NLP extractor.
    """
    if settings.AI_PROVIDER == "openai" and settings.OPENAI_API_KEY:
        try:
            import httpx
            now_local = get_user_now(tz_name).isoformat()
            prompt = (
                f"Current local datetime ({tz_name}): {now_local}.\n"
                "Extract actionable tasks, meetings, events, reminders, habits, or notes from this transcript.\n"
                "Return ONLY a JSON array of objects with keys: title, description, item_type (Task|Meeting|Event|Reminder|Habit|Note), "
                "category (Work|Study|Projects|Personal|Meetings|Health|Finance|Other), priority (Critical|High|Medium|Low), "
                "due_date_iso (ISO8601 UTC or null), due_time (HH:MM or null), estimated_duration_min (int), "
                "related_person (str or null), confidence_score (0-1), ambiguity_notes (str or null), suggested_reminders (list[str]), recurrence_rule (str or null).\n\n"
                f"Transcript: {raw_text}"
            )
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                    json={
                        "model": settings.AI_MODEL or "gpt-4o-mini",
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.1,
                    },
                )
                resp.raise_for_status()
                content = resp.json()["choices"][0]["message"]["content"]
                parsed = json.loads(content)
                for p in parsed:
                    if p.get("due_date_iso"):
                        p["due_date"] = datetime.fromisoformat(p["due_date_iso"].replace("Z", "+00:00"))
                    else:
                        p["due_date"] = None
                return parsed
        except Exception:
            pass

    return _deterministic_extract(raw_text, tz_name)


def run_assistant_query(db: Session, user_id: int, message: str, tz_name: str = "Asia/Kolkata") -> Dict[str, Any]:
    """
    Grounded AI Personal Assistant.
    Queries actual database tables and never fabricates records.
    Proposes confirmation payloads for mutating actions.
    """
    lower = message.lower().strip()
    now_local = get_user_now(tz_name)
    now_utc = datetime.now(timezone.utc)
    tool_calls: List[Dict[str, Any]] = []
    pending_action: Optional[Dict[str, Any]] = None

    # 1. Focus / What should I focus on today?
    if any(k in lower for k in ["focus", "most important", "priority", "priorities", "do next"]):
        tasks = db.query(Task).filter(Task.user_id == user_id, Task.is_deleted == False).all()
        top = get_top_focus_tasks(tasks, limit=3)
        tool_calls.append({"tool": "get_top_focus_tasks", "count": len(top)})
        if not top:
            return {
                "content": "You have no active pending tasks right now! You're completely caught up.",
                "tool_calls": tool_calls,
                "pending_action": None,
            }
        lines = ["Based on your actual deadlines, priority levels, and estimated effort, here is what you should focus on first:\n"]
        for idx, item in enumerate(top, 1):
            t = item["task"]
            lines.append(f"{idx}. **{t.title}** ({t.priority}) — {item['explanation']}")
        return {"content": "\n".join(lines), "tool_calls": tool_calls, "pending_action": None}

    # 2. Overdue tasks
    if "overdue" in lower:
        overdue = db.query(Task).filter(
            Task.user_id == user_id,
            Task.is_deleted == False,
            Task.status != "Completed",
            Task.status != "Cancelled",
            (Task.status == "Overdue") | (Task.due_date < now_utc),
        ).all()
        tool_calls.append({"tool": "query_overdue_tasks", "count": len(overdue)})
        if not overdue:
            return {"content": "Great news — you have **0 overdue tasks** right now.", "tool_calls": tool_calls, "pending_action": None}
        lines = [f"You currently have **{len(overdue)} overdue task(s)**:\n"]
        for t in overdue:
            lines.append(f"- **{t.title}** (Priority: {t.priority}, Category: {t.category})")
        return {"content": "\n".join(lines), "tool_calls": tool_calls, "pending_action": None}

    # 3. Meetings tomorrow / today
    if "meeting" in lower or "schedule" in lower or "tomorrow" in lower and "create" not in lower and "reschedule" not in lower:
        target_day = (now_local + timedelta(days=1)).date() if "tomorrow" in lower else now_local.date()
        start_utc = datetime(target_day.year, target_day.month, target_day.day, 0, 0, tzinfo=now_local.tzinfo).astimezone(timezone.utc)
        end_utc = start_utc + timedelta(days=1)
        events = db.query(CalendarEvent).filter(
            CalendarEvent.user_id == user_id,
            CalendarEvent.is_deleted == False,
            CalendarEvent.start_time >= start_utc,
            CalendarEvent.start_time < end_utc,
        ).order_by(CalendarEvent.start_time.asc()).all()
        tool_calls.append({"tool": "query_calendar_events", "date": str(target_day), "count": len(events)})
        label = "tomorrow" if "tomorrow" in lower else "today"
        if not events:
            return {"content": f"You have **no meetings or events** scheduled for {label} ({target_day}).", "tool_calls": tool_calls, "pending_action": None}
        lines = [f"Here is your schedule for **{label} ({target_day})**:\n"]
        for ev in events:
            t_local = ev.start_time.astimezone(now_local.tzinfo).strftime("%I:%M %p")
            lines.append(f"- **{t_local}** — {ev.title} ({ev.event_type})")
        return {"content": "\n".join(lines), "tool_calls": tool_calls, "pending_action": None}

    # 4. Gym / Wellness / Water stats
    if any(k in lower for k in ["gym", "workout", "water", "protein", "habit"]):
        week_ago = now_utc - timedelta(days=7)
        workouts = db.query(Workout).filter(Workout.user_id == user_id, Workout.workout_date >= week_ago).count()
        today_start = datetime(now_local.year, now_local.month, now_local.day, 0, 0, tzinfo=now_local.tzinfo).astimezone(timezone.utc)
        water_rows = db.query(WaterLog).filter(WaterLog.user_id == user_id, WaterLog.logged_at >= today_start).all()
        water_ml = sum(w.amount_ml for w in water_rows)
        habits = db.query(Habit).filter(Habit.user_id == user_id, Habit.is_active == True).all()
        tool_calls.append({"tool": "query_wellness_metrics", "workouts_7d": workouts, "water_ml": water_ml})
        return {
            "content": (
                f"Here is your real wellness snapshot:\n"
                f"- **Workouts in the last 7 days:** {workouts} session(s)\n"
                f"- **Water logged today:** {water_ml} ml\n"
                f"- **Active habits tracked:** {len(habits)}"
            ),
            "tool_calls": tool_calls,
            "pending_action": None,
        }

    # 5. Weekly summary
    if "summarize" in lower or "summary" in lower or "week" in lower:
        week_ago = now_utc - timedelta(days=7)
        completed = db.query(Task).filter(Task.user_id == user_id, Task.status == "Completed", Task.completed_at >= week_ago).count()
        pending = db.query(Task).filter(Task.user_id == user_id, Task.is_deleted == False, Task.status.in_(["Pending", "In Progress"])).count()
        workouts = db.query(Workout).filter(Workout.user_id == user_id, Workout.workout_date >= week_ago).count()
        tool_calls.append({"tool": "generate_weekly_summary"})
        return {
            "content": (
                f"**Your Weekly Summary (Real Data):**\n"
                f"- **Tasks completed (7d):** {completed}\n"
                f"- **Active pending tasks:** {pending}\n"
                f"- **Gym/workout sessions (7d):** {workouts}"
            ),
            "tool_calls": tool_calls,
            "pending_action": None,
        }

    # 6. Create task with confirmation
    if "create" in lower or "add task" in lower:
        due_dt, due_time, _, _ = parse_natural_datetime(message, tz_name)
        title = re.sub(r"^(create a task to|create task to|add a task to|add task to|create a task|add task)\s*", "", message, flags=re.IGNORECASE).strip()
        if not title:
            title = "New task from AI Assistant"
        title = title[0].upper() + title[1:]
        pending_action = {
            "action_id": str(uuid.uuid4()),
            "action_type": "create_task",
            "summary": f"Create task '{title}'" + (f" due {due_dt.astimezone(now_local.tzinfo).strftime('%b %d, %Y')}" if due_dt else ""),
            "payload": {
                "title": title,
                "category": "Study" if "assignment" in lower or "study" in lower else "Work",
                "priority": "High" if "important" in lower or "urgent" in lower else "Medium",
                "due_date": due_dt.isoformat() if due_dt else None,
                "due_time": due_time,
            },
        }
        return {
            "content": f"I've prepared a new task for you: **{title}**. Please confirm below to add it to My Tasks.",
            "tool_calls": [{"tool": "prepare_create_task"}],
            "pending_action": pending_action,
        }

    # 7. Reschedule task with confirmation
    if "reschedule" in lower:
        due_dt, due_time, _, _ = parse_natural_datetime(message, tz_name)
        tasks = db.query(Task).filter(Task.user_id == user_id, Task.is_deleted == False, Task.status != "Completed").all()
        matched = next((t for t in tasks if any(w in t.title.lower() for w in lower.split() if len(w) > 3)), tasks[0] if tasks else None)
        if not matched:
            return {"content": "I couldn't find an active task to reschedule.", "tool_calls": [], "pending_action": None}
        new_dt = due_dt or (now_utc + timedelta(days=1))
        pending_action = {
            "action_id": str(uuid.uuid4()),
            "action_type": "reschedule_task",
            "summary": f"Reschedule '{matched.title}' to {new_dt.astimezone(now_local.tzinfo).strftime('%b %d, %Y')}",
            "payload": {
                "task_id": matched.id,
                "due_date": new_dt.isoformat(),
                "due_time": due_time or matched.due_time,
            },
        }
        return {
            "content": f"Would you like me to reschedule **{matched.title}** to **{new_dt.astimezone(now_local.tzinfo).strftime('%A, %b %d')}**? Please confirm below.",
            "tool_calls": [{"tool": "prepare_reschedule_task", "task_id": matched.id}],
            "pending_action": pending_action,
        }

    # Default grounded overview
    pending_count = db.query(Task).filter(Task.user_id == user_id, Task.is_deleted == False, Task.status.in_(["Pending", "In Progress", "Overdue"])).count()
    return {
        "content": (
            f"I'm your LIFLOW Assistant. You currently have **{pending_count} active tasks**. "
            "You can ask me:\n"
            "- *What should I focus on today?*\n"
            "- *Show my overdue tasks.*\n"
            "- *What meetings do I have tomorrow?*\n"
            "- *How many workouts have I done this week?*\n"
            "- *Create a task to complete my assignment by Sunday.*"
        ),
        "tool_calls": [{"tool": "get_active_task_count", "count": pending_count}],
        "pending_action": None,
    }
