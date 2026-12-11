from datetime import datetime, timezone
from typing import List, Tuple
from app.models.task import Task

PRIORITY_WEIGHTS = {
    "Critical": 100,
    "High": 70,
    "Medium": 40,
    "Low": 15,
}


def score_task_with_explanation(task: Task, now: datetime | None = None) -> Tuple[float, str]:
    """Transparent, deterministic prioritization score + human-readable explanation."""
    if now is None:
        now = datetime.now(timezone.utc)

    score = float(PRIORITY_WEIGHTS.get(task.priority, 40))
    reasons: List[str] = []

    if task.priority in ("Critical", "High"):
        reasons.append(f"marked {task.priority} priority")

    if task.due_date:
        due = task.due_date
        if due.tzinfo is None:
            due = due.replace(tzinfo=timezone.utc)
        hours_left = (due - now).total_seconds() / 3600.0
        if hours_left < 0:
            score += 90
            days_over = max(1, int(abs(hours_left) // 24))
            reasons.append(f"overdue by {days_over} day(s)")
        elif hours_left <= 6:
            score += 75
            reasons.append("due within the next 6 hours")
        elif hours_left <= 24:
            score += 55
            reasons.append("due within 24 hours")
        elif hours_left <= 48:
            score += 30
            reasons.append("due tomorrow")
        elif hours_left <= 168:
            score += 10
            reasons.append("due this week")

    if task.missed_count and task.missed_count > 0:
        score += min(45, task.missed_count * 12)
        reasons.append(f"deferred/missed {task.missed_count} time(s)")

    if task.estimated_duration_min and task.estimated_duration_min <= 30:
        score += 10
        reasons.append("quick win (≤30 min)")

    if not reasons:
        reasons.append("scheduled in your active queue")

    explanation = f"Prioritize '{task.title}' because it is " + ", ".join(reasons) + "."
    return score, explanation


def get_top_focus_tasks(tasks: List[Task], limit: int = 3) -> List[dict]:
    now = datetime.now(timezone.utc)
    active = [t for t in tasks if t.status not in ("Completed", "Cancelled") and not t.is_deleted]
    scored = []
    for t in active:
        score, explanation = score_task_with_explanation(t, now)
        scored.append((score, t, explanation))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [
        {
            "task": item[1],
            "score": round(item[0], 1),
            "explanation": item[2],
        }
        for item in scored[:limit]
    ]
