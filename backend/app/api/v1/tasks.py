from datetime import datetime, timedelta, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.task import Task, TaskTag, Project
from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskOut,
    TaskReschedule,
    TaskBulkAction,
    ProjectCreate,
    ProjectOut,
)
from app.services.priority_service import score_task_with_explanation, get_top_focus_tasks

router = APIRouter(prefix="/tasks", tags=["Tasks"])


def _attach_tags(db: Session, user_id: int, tag_names: List[str]) -> List[TaskTag]:
    result = []
    for raw in tag_names:
        name = raw.strip()
        if not name:
            continue
        tag = db.query(TaskTag).filter(TaskTag.user_id == user_id, TaskTag.name == name).first()
        if not tag:
            tag = TaskTag(user_id=user_id, name=name)
            db.add(tag)
            db.flush()
        result.append(tag)
    return result


@router.get("", response_model=List[TaskOut])
def list_tasks(
    view: Optional[str] = Query(default=None),  # all, today, upcoming, overdue, completed
    category: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Task).filter(Task.user_id == current_user.id, Task.is_deleted == False)
    now = datetime.now(timezone.utc)

    if category:
        q = q.filter(Task.category == category)
    if priority:
        q = q.filter(Task.priority == priority)
    if status:
        q = q.filter(Task.status == status)
    if search:
        like = f"%{search.strip()}%"
        q = q.filter((Task.title.ilike(like)) | (Task.description.ilike(like)))

    tasks = q.order_by(Task.created_at.desc()).all()

    if view == "today":
        end_today = now + timedelta(days=1)
        tasks = [t for t in tasks if t.due_date and t.due_date.replace(tzinfo=timezone.utc) <= end_today and t.status != "Completed"]
    elif view == "upcoming":
        tasks = [t for t in tasks if t.due_date and t.due_date.replace(tzinfo=timezone.utc) > now and t.status != "Completed"]
    elif view == "overdue":
        tasks = [
            t for t in tasks
            if t.status != "Completed" and t.status != "Cancelled" and (
                t.status == "Overdue" or (t.due_date and t.due_date.replace(tzinfo=timezone.utc) < now)
            )
        ]
    elif view == "completed":
        tasks = [t for t in tasks if t.status == "Completed"]

    return tasks


@router.get("/focus")
def get_priority_focus(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.is_deleted == False).all()
    top = get_top_focus_tasks(tasks, limit=3)
    return [
        {
            "task": TaskOut.model_validate(item["task"]),
            "score": item["score"],
            "explanation": item["explanation"],
        }
        for item in top
    ]


@router.post("", response_model=TaskOut, status_code=201)
def create_task(
    payload: TaskCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = Task(
        user_id=current_user.id,
        project_id=payload.project_id,
        title=payload.title.strip(),
        description=payload.description,
        category=payload.category,
        priority=payload.priority,
        status=payload.status,
        start_date=payload.start_date,
        due_date=payload.due_date,
        due_time=payload.due_time,
        estimated_duration_min=payload.estimated_duration_min,
        recurrence_rule=payload.recurrence_rule,
        reminder_config=payload.reminder_config,
        source="manual",
    )
    if payload.tags:
        task.tags = _attach_tags(db, current_user.id, payload.tags)

    _, explanation = score_task_with_explanation(task)
    task.priority_explanation = explanation
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.get("/{task_id}", response_model=TaskOut)
def get_task(task_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id, Task.is_deleted == False).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


@router.patch("/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id, Task.is_deleted == False).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    data = payload.model_dump(exclude_unset=True)
    tags = data.pop("tags", None)
    for field, val in data.items():
        setattr(task, field, val)

    if tags is not None:
        task.tags = _attach_tags(db, current_user.id, tags)

    if task.status == "Completed" and not task.completed_at:
        task.completed_at = datetime.now(timezone.utc)

    _, explanation = score_task_with_explanation(task)
    task.priority_explanation = explanation
    db.commit()
    db.refresh(task)
    return task


@router.post("/{task_id}/complete", response_model=TaskOut)
def complete_task(task_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id, Task.is_deleted == False).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = "Completed"
    task.completed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(task)
    return task


@router.post("/{task_id}/reschedule", response_model=TaskOut)
def reschedule_task(
    task_id: int,
    payload: TaskReschedule,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id, Task.is_deleted == False).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.due_date = payload.due_date
    if payload.due_time:
        task.due_time = payload.due_time
    if task.status == "Overdue":
        task.status = "Pending"
    _, explanation = score_task_with_explanation(task)
    task.priority_explanation = explanation
    db.commit()
    db.refresh(task)
    return task


@router.post("/{task_id}/duplicate", response_model=TaskOut)
def duplicate_task(task_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    src = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id, Task.is_deleted == False).first()
    if not src:
        raise HTTPException(status_code=404, detail="Task not found")
    copy = Task(
        user_id=current_user.id,
        project_id=src.project_id,
        title=f"{src.title} (Copy)",
        description=src.description,
        category=src.category,
        priority=src.priority,
        status="Pending",
        due_date=src.due_date,
        due_time=src.due_time,
        estimated_duration_min=src.estimated_duration_min,
        recurrence_rule=src.recurrence_rule,
        source="manual",
    )
    db.add(copy)
    db.commit()
    db.refresh(copy)
    return copy


@router.post("/bulk")
def bulk_action(payload: TaskBulkAction, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    tasks = db.query(Task).filter(Task.user_id == current_user.id, Task.id.in_(payload.task_ids), Task.is_deleted == False).all()
    for t in tasks:
        if payload.action == "complete":
            t.status = "Completed"
            t.completed_at = datetime.now(timezone.utc)
        elif payload.action == "delete":
            t.is_deleted = True
        elif payload.action == "set_status" and payload.value:
            t.status = payload.value
        elif payload.action == "set_priority" and payload.value:
            t.priority = payload.value
    db.commit()
    return {"updated": len(tasks)}


@router.delete("/{task_id}")
def delete_task(task_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id, Task.user_id == current_user.id, Task.is_deleted == False).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.is_deleted = True
    db.commit()
    return {"message": "Task deleted"}


@router.get("/projects/list", response_model=List[ProjectOut])
def list_projects(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Project).filter(Project.user_id == current_user.id, Project.is_archived == False).all()


@router.post("/projects", response_model=ProjectOut, status_code=201)
def create_project(payload: ProjectCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    p = Project(user_id=current_user.id, name=payload.name, description=payload.description, color=payload.color)
    db.add(p)
    db.commit()
    db.refresh(p)
    return p
