from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User, UserPreference
from app.models.voice import VoiceTranscript, ExtractedItem
from app.models.task import Task
from app.models.calendar import CalendarEvent, Reminder
from app.models.wellness import Habit
from app.schemas.voice import (
    TranscriptCreate,
    TranscriptOut,
    ExtractedItemOut,
    ExtractedItemUpdate,
    BulkApprovalRequest,
)
from app.services.ai_service import extract_items_from_transcript
from app.services.whisper_adapter import whisper_adapter

router = APIRouter(prefix="/voice", tags=["Voice & AI Inbox"])


def _approve_single_item(db: Session, user_id: int, item: ExtractedItem) -> None:
    if item.approval_status == "approved":
        return

    now = datetime.now(timezone.utc)
    if item.item_type in ("Meeting", "Event"):
        start = item.due_date or (now + timedelta(days=1))
        end = start + timedelta(minutes=item.estimated_duration_min or 60)
        ev = CalendarEvent(
            user_id=user_id,
            title=item.title,
            description=item.description,
            event_type="Meeting" if item.item_type == "Meeting" else "Personal",
            start_time=start,
            end_time=end,
            location=item.location,
            attendees=[item.related_person] if item.related_person else [],
            recurrence_rule=item.recurrence_rule,
            source="voice_ai",
            color="#E5C6F6",
        )
        db.add(ev)
        db.flush()
        item.target_record_type = "calendar_event"
        item.target_record_id = ev.id
    elif item.item_type == "Reminder":
        rem = Reminder(
            user_id=user_id,
            title=item.title,
            message=item.description,
            remind_at=item.due_date or (now + timedelta(hours=1)),
            channel="in_app",
            priority=item.priority,
            recurrence_rule=item.recurrence_rule,
        )
        db.add(rem)
        db.flush()
        item.target_record_type = "reminder"
        item.target_record_id = rem.id
    elif item.item_type == "Habit":
        hab = Habit(
            user_id=user_id,
            name=item.title,
            description=item.description,
            frequency="daily" if item.recurrence_rule == "daily" else "weekly",
            category=item.category,
        )
        db.add(hab)
        db.flush()
        item.target_record_type = "habit"
        item.target_record_id = hab.id
    else:
        task = Task(
            user_id=user_id,
            title=item.title,
            description=item.description,
            category=item.category,
            priority=item.priority,
            status="Pending",
            due_date=item.due_date,
            due_time=item.due_time,
            estimated_duration_min=item.estimated_duration_min,
            recurrence_rule=item.recurrence_rule,
            source="voice_ai",
        )
        db.add(task)
        db.flush()
        item.target_record_type = "task"
        item.target_record_id = task.id

    item.approval_status = "approved"


@router.get("/adapter-status")
def get_whisper_adapter_status(current_user: User = Depends(get_current_user)):
    return whisper_adapter.get_status()


@router.post("/transcripts", response_model=TranscriptOut, status_code=201)
async def ingest_transcript(
    payload: TranscriptCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    pref = db.query(UserPreference).filter(UserPreference.user_id == current_user.id).first()
    tz_name = pref.timezone if pref else "Asia/Kolkata"

    vt = VoiceTranscript(
        user_id=current_user.id,
        raw_text=payload.raw_text.strip(),
        source=payload.source,
        language=payload.language,
        status="processed",
    )
    db.add(vt)
    db.flush()

    extracted = await extract_items_from_transcript(payload.raw_text, tz_name)
    for ex in extracted:
        item = ExtractedItem(
            user_id=current_user.id,
            transcript_id=vt.id,
            title=ex["title"],
            description=ex.get("description"),
            item_type=ex.get("item_type", "Task"),
            category=ex.get("category", "Work"),
            priority=ex.get("priority", "Medium"),
            start_date=ex.get("start_date"),
            due_date=ex.get("due_date"),
            due_time=ex.get("due_time"),
            estimated_duration_min=ex.get("estimated_duration_min", 30),
            location=ex.get("location"),
            related_person=ex.get("related_person"),
            confidence_score=ex.get("confidence_score", 0.85),
            ambiguity_notes=ex.get("ambiguity_notes"),
            suggested_reminders=ex.get("suggested_reminders", []),
            recurrence_rule=ex.get("recurrence_rule"),
            approval_status="pending",
        )
        db.add(item)

    db.commit()
    db.refresh(vt)
    return vt


@router.post("/upload-audio", response_model=TranscriptOut, status_code=201)
async def upload_audio_transcript(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        file_bytes = await file.read()
        result = await whisper_adapter.transcribe_audio(file_bytes, file.filename or "audio.webm")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Whisper adapter error: {str(e)}")

    return await ingest_transcript(
        TranscriptCreate(raw_text=result["text"], source=result.get("source", "audio_upload")),
        current_user=current_user,
        db=db,
    )


@router.get("/transcripts", response_model=List[TranscriptOut])
def list_transcripts(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(VoiceTranscript)
        .filter(VoiceTranscript.user_id == current_user.id)
        .order_by(VoiceTranscript.created_at.desc())
        .all()
    )


@router.get("/transcripts/{transcript_id}", response_model=TranscriptOut)
def get_transcript(transcript_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    vt = db.query(VoiceTranscript).filter(
        VoiceTranscript.id == transcript_id, VoiceTranscript.user_id == current_user.id
    ).first()
    if not vt:
        raise HTTPException(status_code=404, detail="Transcript not found")
    return vt


@router.get("/inbox", response_model=List[ExtractedItemOut])
def list_ai_inbox(
    status: str = "pending",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(ExtractedItem).filter(ExtractedItem.user_id == current_user.id)
    if status != "all":
        q = q.filter(ExtractedItem.approval_status == status)
    return q.order_by(ExtractedItem.created_at.desc()).all()


@router.patch("/inbox/{item_id}", response_model=ExtractedItemOut)
def update_extracted_item(
    item_id: int,
    payload: ExtractedItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = db.query(ExtractedItem).filter(ExtractedItem.id == item_id, ExtractedItem.user_id == current_user.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Extracted item not found")
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(item, field, val)
    db.commit()
    db.refresh(item)
    return item


@router.post("/inbox/{item_id}/approve", response_model=ExtractedItemOut)
def approve_item(item_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.query(ExtractedItem).filter(ExtractedItem.id == item_id, ExtractedItem.user_id == current_user.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Extracted item not found")
    _approve_single_item(db, current_user.id, item)
    db.commit()
    db.refresh(item)
    return item


@router.post("/inbox/{item_id}/reject", response_model=ExtractedItemOut)
def reject_item(item_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.query(ExtractedItem).filter(ExtractedItem.id == item_id, ExtractedItem.user_id == current_user.id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Extracted item not found")
    item.approval_status = "rejected"
    db.commit()
    db.refresh(item)
    return item


@router.post("/inbox/approve-bulk")
def approve_bulk(payload: BulkApprovalRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = db.query(ExtractedItem).filter(
        ExtractedItem.user_id == current_user.id,
        ExtractedItem.id.in_(payload.item_ids),
        ExtractedItem.approval_status == "pending",
    ).all()
    for item in items:
        _approve_single_item(db, current_user.id, item)
    db.commit()
    return {"approved": len(items)}


@router.post("/inbox/approve-all")
def approve_all(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    items = db.query(ExtractedItem).filter(
        ExtractedItem.user_id == current_user.id,
        ExtractedItem.approval_status == "pending",
    ).all()
    for item in items:
        _approve_single_item(db, current_user.id, item)
    db.commit()
    return {"approved": len(items)}
