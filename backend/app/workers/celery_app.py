from celery import Celery
from app.core.config import settings
from app.core.database import SessionLocal
from app.services.notification_service import process_due_reminders

celery_app = Celery(
    "liflow_worker",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
)

celery_app.conf.beat_schedule = {
    "process-due-reminders-every-minute": {
        "task": "app.workers.celery_app.run_due_reminders",
        "schedule": 60.0,
    },
}
celery_app.conf.timezone = "UTC"


@celery_app.task
def run_due_reminders():
    db = SessionLocal()
    try:
        return process_due_reminders(db)
    finally:
        db.close()
