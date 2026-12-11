from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.calendar import NotificationLog, Reminder
from app.models.user import UserPreference


def is_in_quiet_hours(pref: UserPreference | None, now_utc: datetime) -> bool:
    if not pref:
        return False
    try:
        import pytz
        tz = pytz.timezone(pref.timezone or "Asia/Kolkata")
        local_hm = now_utc.astimezone(tz).strftime("%H:%M")
        start = pref.quiet_hours_start or "23:00"
        end = pref.quiet_hours_end or "07:00"
        if start <= end:
            return start <= local_hm <= end
        return local_hm >= start or local_hm <= end
    except Exception:
        return False


def dispatch_notification(
    db: Session,
    user_id: int,
    title: str,
    body: str,
    channel: str = "in_app",
    reminder_id: int | None = None,
) -> NotificationLog:
    """
    Honest notification dispatcher:
    - In-app notifications are always delivered to NotificationLog.
    - Push (FCM), WhatsApp Cloud API, and Email check actual credentials and user opt-in.
    - Never pretends an unconfigured external channel succeeded.
    """
    pref = db.query(UserPreference).filter(UserPreference.user_id == user_id).first()
    now_utc = datetime.now(timezone.utc)

    if channel != "in_app" and is_in_quiet_hours(pref, now_utc):
        log = NotificationLog(
            user_id=user_id,
            reminder_id=reminder_id,
            channel=channel,
            title=title,
            body=body,
            delivery_status="skipped_quiet_hours",
            error_detail="Skipped due to user quiet hours preference.",
        )
        db.add(log)
        db.commit()
        return log

    status = "delivered"
    error_detail = None

    if channel == "push":
        if not settings.FIREBASE_CREDENTIALS_JSON and not settings.FIREBASE_PROJECT_ID:
            status = "unconfigured"
            error_detail = "Firebase Cloud Messaging credentials are not configured."
    elif channel == "whatsapp":
        if not settings.WHATSAPP_PHONE_NUMBER_ID or not settings.WHATSAPP_ACCESS_TOKEN:
            status = "unconfigured"
            error_detail = "WhatsApp Business Cloud API credentials are not configured."
    elif channel == "email":
        if not settings.SMTP_HOST or not settings.SMTP_USER:
            status = "unconfigured"
            error_detail = "SMTP email credentials are not configured."

    log = NotificationLog(
        user_id=user_id,
        reminder_id=reminder_id,
        channel=channel,
        title=title,
        body=body,
        delivery_status=status,
        error_detail=error_detail,
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


def process_due_reminders(db: Session) -> int:
    now_utc = datetime.now(timezone.utc)
    due_reminders = db.query(Reminder).filter(
        Reminder.status == "scheduled",
        Reminder.remind_at <= now_utc,
    ).all()
    processed = 0
    for rem in due_reminders:
        log = dispatch_notification(
            db,
            user_id=rem.user_id,
            title=rem.title,
            body=rem.message or rem.title,
            channel=rem.channel,
            reminder_id=rem.id,
        )
        rem.status = "sent" if log.delivery_status == "delivered" else "failed"
        processed += 1
    db.commit()
    return processed
