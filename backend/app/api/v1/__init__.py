from fastapi import APIRouter
from app.api.v1 import auth, tasks, voice, calendar, reminders, wellness, intelligence, integrations

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth.router)
api_router.include_router(tasks.router)
api_router.include_router(voice.router)
api_router.include_router(calendar.router)
api_router.include_router(reminders.router)
api_router.include_router(wellness.router)
api_router.include_router(intelligence.router)
api_router.include_router(integrations.router)
