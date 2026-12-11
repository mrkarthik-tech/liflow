from datetime import datetime, timedelta, timezone, date
from sqlalchemy.orm import Session
from app.models.task import Task, Project, TaskCategory
from app.models.calendar import CalendarEvent, Reminder
from app.models.wellness import Habit, HabitLog, Workout, Exercise, WaterLog, NutritionLog
from app.models.voice import VoiceTranscript, ExtractedItem


def seed_demo_data_for_user(db: Session, user_id: int) -> None:
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=9, minute=0, second=0, microsecond=0)
    tomorrow = now + timedelta(days=1)

    # Project
    proj = Project(
        user_id=user_id,
        name="AI Capstone & Product Launch",
        description="Core deliverables and documentation",
        color="#E5C6F6",
        is_demo=True,
    )
    db.add(proj)
    db.flush()

    # Demo Tasks
    demo_tasks = [
        Task(
            user_id=user_id,
            project_id=proj.id,
            title="Complete AI project documentation",
            description="Finalize architecture diagrams and API reference before client sync.",
            category="Projects",
            priority="Critical",
            status="In Progress",
            due_date=now + timedelta(hours=5),
            due_time="17:00",
            estimated_duration_min=90,
            source="manual",
            priority_explanation="Critical priority and due today before end of workday.",
            is_demo=True,
        ),
        Task(
            user_id=user_id,
            project_id=proj.id,
            title="Prepare FDE presentation",
            description="Create slides covering system architecture and live demo flow.",
            category="Work",
            priority="High",
            status="Pending",
            due_date=tomorrow.replace(hour=12, minute=0, second=0, microsecond=0),
            due_time="12:00",
            estimated_duration_min=60,
            source="manual",
            priority_explanation="High priority deliverable due tomorrow before afternoon meeting.",
            is_demo=True,
        ),
        Task(
            user_id=user_id,
            title="Study Python DSA",
            description="Practice graph traversal and dynamic programming problems.",
            category="Study",
            priority="Medium",
            status="Pending",
            due_date=now + timedelta(days=2),
            due_time="20:00",
            estimated_duration_min=45,
            source="manual",
            recurrence_rule="weekdays",
            is_demo=True,
        ),
        Task(
            user_id=user_id,
            title="Complete assignment",
            description="Submit distributed systems lab report.",
            category="Study",
            priority="High",
            status="Overdue",
            due_date=now - timedelta(days=3),
            due_time="18:00",
            estimated_duration_min=60,
            source="manual",
            missed_count=3,
            priority_explanation="Overdue by 3 days — requires immediate attention or rescheduling.",
            is_demo=True,
        ),
        Task(
            user_id=user_id,
            title="Review weekly sprint backlog",
            description="Triage open tickets and assign story points.",
            category="Work",
            priority="Low",
            status="Completed",
            due_date=now - timedelta(hours=3),
            completed_at=now - timedelta(hours=1),
            estimated_duration_min=30,
            actual_duration_min=25,
            source="manual",
            is_demo=True,
        ),
    ]
    db.add_all(demo_tasks)

    # Demo Calendar Events
    demo_events = [
        CalendarEvent(
            user_id=user_id,
            title="Project discussion",
            description="Architecture sync with engineering lead",
            event_type="Meeting",
            start_time=today_start + timedelta(hours=2),
            end_time=today_start + timedelta(hours=3),
            location="Google Meet",
            attendees=["team@liflow.app"],
            color="#C6D8F6",
            source="liflow",
            is_demo=True,
        ),
        CalendarEvent(
            user_id=user_id,
            title="Team review",
            description="Weekly progress and blockers review",
            event_type="Meeting",
            start_time=today_start + timedelta(hours=5),
            end_time=today_start + timedelta(hours=6),
            location="Conference Room B",
            color="#E5C6F6",
            source="liflow",
            is_demo=True,
        ),
        CalendarEvent(
            user_id=user_id,
            title="Gym — Upper Body Strength",
            description="Bench press, rows, overhead press",
            event_type="Gym",
            start_time=today_start + timedelta(hours=9),
            end_time=today_start + timedelta(hours=10),
            location="Ironworks Fitness",
            color="#C6D8F6",
            source="liflow",
            is_demo=True,
        ),
        CalendarEvent(
            user_id=user_id,
            title="Internship meeting",
            description="Client & mentor check-in",
            event_type="Meeting",
            start_time=tomorrow.replace(hour=8, minute=0, second=0, microsecond=0),
            end_time=tomorrow.replace(hour=9, minute=0, second=0, microsecond=0),
            location="Zoom",
            color="#E5C6F6",
            source="liflow",
            is_demo=True,
        ),
    ]
    db.add_all(demo_events)

    # Demo Habits
    habits_data = [
        ("Coding practice", "Study", "daily", 7, 5, 12, "#E5C6F6"),
        ("Gym", "Health", "weekly", 4, 3, 8, "#C6D8F6"),
        ("Reading", "Personal", "daily", 7, 4, 9, "#E5C6F6"),
        ("Drink 3.5L Water", "Health", "daily", 7, 6, 14, "#C6D8F6"),
    ]
    for name, cat, freq, target, cur_s, best_s, col in habits_data:
        h = Habit(
            user_id=user_id,
            name=name,
            frequency=freq,
            target_per_week=target,
            category=cat,
            current_streak=cur_s,
            best_streak=best_s,
            color=col,
            is_demo=True,
        )
        db.add(h)
        db.flush()
        # Log last 4 days
        for d_off in range(1, 5):
            db.add(HabitLog(
                habit_id=h.id,
                user_id=user_id,
                log_date=date.today() - timedelta(days=d_off),
                completed=True,
            ))

    # Demo Workout
    w = Workout(
        user_id=user_id,
        title="Push Day Hypertrophy",
        workout_type="Strength",
        duration_min=55,
        calories_burned=340,
        workout_date=now - timedelta(days=1),
        notes="Felt strong on incline press",
        is_demo=True,
    )
    db.add(w)
    db.flush()
    db.add_all([
        Exercise(workout_id=w.id, user_id=user_id, name="Incline Dumbbell Press", sets=4, reps=10, weight_kg=30.0, is_pr=True),
        Exercise(workout_id=w.id, user_id=user_id, name="Overhead Shoulder Press", sets=3, reps=12, weight_kg=22.5, is_pr=False),
    ])

    # Demo Water & Nutrition
    db.add_all([
        WaterLog(user_id=user_id, amount_ml=500, logged_at=now - timedelta(hours=4), is_demo=True),
        WaterLog(user_id=user_id, amount_ml=500, logged_at=now - timedelta(hours=2), is_demo=True),
        NutritionLog(user_id=user_id, meal_name="High-Protein Oats & Whey", protein_g=38.0, calories_kcal=450, carbs_g=52.0, fats_g=9.0, logged_at=now - timedelta(hours=5), is_demo=True),
        NutritionLog(user_id=user_id, meal_name="Grilled Chicken & Quinoa Bowl", protein_g=46.0, calories_kcal=650, carbs_g=58.0, fats_g=16.0, logged_at=now - timedelta(hours=2), is_demo=True),
    ])

    # Demo Voice Transcript in AI Inbox
    vt = VoiceTranscript(
        user_id=user_id,
        raw_text="Tomorrow at 1:30 PM I have a meeting with the client. I also need to finish the project report before that.",
        source="whisper_mcp",
        status="processed",
        is_demo=True,
    )
    db.add(vt)
    db.flush()
    db.add_all([
        ExtractedItem(
            user_id=user_id,
            transcript_id=vt.id,
            title="Client meeting",
            description="Extracted from voice note: meeting with the client.",
            item_type="Meeting",
            category="Meetings",
            priority="High",
            due_date=tomorrow.replace(hour=8, minute=0, second=0, microsecond=0),
            due_time="13:30",
            estimated_duration_min=60,
            related_person="Client",
            confidence_score=0.94,
            suggested_reminders=["30 minutes before", "9:00 AM on meeting day"],
            approval_status="pending",
            is_demo=True,
        ),
        ExtractedItem(
            user_id=user_id,
            transcript_id=vt.id,
            title="Finish the project report",
            description="Must be completed before the 1:30 PM client meeting tomorrow.",
            item_type="Task",
            category="Projects",
            priority="High",
            due_date=tomorrow.replace(hour=7, minute=0, second=0, microsecond=0),
            due_time="12:30",
            estimated_duration_min=90,
            confidence_score=0.91,
            suggested_reminders=["Previous evening", "9:00 AM on due day"],
            approval_status="pending",
            is_demo=True,
        ),
    ])

    db.commit()


def clear_demo_data_for_user(db: Session, user_id: int) -> dict:
    counts = {}
    for model, name in [
        (ExtractedItem, "extracted_items"),
        (VoiceTranscript, "voice_transcripts"),
        (Reminder, "reminders"),
        (CalendarEvent, "calendar_events"),
        (Task, "tasks"),
        (Project, "projects"),
        (Habit, "habits"),
        (Workout, "workouts"),
        (WaterLog, "water_logs"),
        (NutritionLog, "nutrition_logs"),
    ]:
        deleted = db.query(model).filter(model.user_id == user_id, model.is_demo == True).delete(synchronize_session=False)
        counts[name] = deleted
    db.commit()
    return counts
