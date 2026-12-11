from datetime import datetime, timezone
from typing import Dict, Any
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, Integration, Device
from app.services.whisper_adapter import whisper_adapter

router = APIRouter(prefix="/integrations", tags=["Integrations"])


class DeviceRegisterRequest(BaseModel):
    fcm_token: str
    device_name: str = "Web Browser"
    platform: str = "web"


@router.get("/status")
def get_integrations_status(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    google_configured = bool(settings.GOOGLE_CLIENT_ID and settings.GOOGLE_CLIENT_SECRET)
    fcm_configured = bool(settings.FIREBASE_CREDENTIALS_JSON or settings.FIREBASE_PROJECT_ID)
    whatsapp_configured = bool(settings.WHATSAPP_PHONE_NUMBER_ID and settings.WHATSAPP_ACCESS_TOKEN)
    smtp_configured = bool(settings.SMTP_HOST and settings.SMTP_USER)

    user_integrations = {
        i.provider: i for i in db.query(Integration).filter(Integration.user_id == current_user.id).all()
    }
    google_connected = (
        user_integrations.get("google_calendar").status == "connected"
        if "google_calendar" in user_integrations
        else False
    )

    return {
        "whisper_mcp": whisper_adapter.get_status(),
        "google_calendar": {
            "credentials_configured": google_configured,
            "connected": google_connected,
            "status": "connected" if google_connected else ("ready_to_connect" if google_configured else "unconfigured"),
            "setup_note": (
                "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env to enable Google Calendar OAuth 2.0."
                if not google_configured
                else "Ready for OAuth connection."
            ),
        },
        "firebase_fcm": {
            "credentials_configured": fcm_configured,
            "status": "configured" if fcm_configured else "unconfigured",
            "setup_note": (
                "Set FIREBASE_PROJECT_ID and FIREBASE_CREDENTIALS_JSON in .env to enable push notifications."
                if not fcm_configured
                else "Firebase Cloud Messaging is configured."
            ),
        },
        "whatsapp_cloud": {
            "credentials_configured": whatsapp_configured,
            "status": "configured" if whatsapp_configured else "unconfigured",
            "setup_note": (
                "Set WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_ACCESS_TOKEN in .env for official WhatsApp Cloud API delivery."
                if not whatsapp_configured
                else "WhatsApp Business Cloud API is configured."
            ),
        },
        "email_smtp": {
            "credentials_configured": smtp_configured,
            "status": "configured" if smtp_configured else "unconfigured",
            "setup_note": (
                "Set SMTP_HOST, SMTP_USER, and SMTP_PASSWORD in .env for email reminders."
                if not smtp_configured
                else "SMTP email is configured."
            ),
        },
    }


@router.get("/google/auth-url")
def get_google_oauth_url(current_user: User = Depends(get_current_user)):
    if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_SECRET:
        return {
            "configured": False,
            "auth_url": None,
            "message": "Google Calendar OAuth credentials are not configured in .env.",
        }
    scope = "https://www.googleapis.com/auth/calendar.events"
    url = (
        "https://accounts.google.com/o/oauth2/v2/auth"
        f"?client_id={settings.GOOGLE_CLIENT_ID}"
        f"&redirect_uri={settings.GOOGLE_REDIRECT_URI}"
        f"&response_type=code&scope={scope}&access_type=offline&prompt=consent"
    )
    return {"configured": True, "auth_url": url}


@router.post("/devices/register")
def register_device(
    payload: DeviceRegisterRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.query(Device).filter(Device.user_id == current_user.id, Device.fcm_token == payload.fcm_token).first()
    if existing:
        existing.last_seen_at = datetime.now(timezone.utc)
        existing.is_active = True
    else:
        db.add(Device(
            user_id=current_user.id,
            device_name=payload.device_name,
            platform=payload.platform,
            fcm_token=payload.fcm_token,
        ))
    db.commit()
    return {"message": "Device registered for push notifications"}
