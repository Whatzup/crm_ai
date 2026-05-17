from typing import Optional
from datetime import date

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.task import Task
from app.services.audit_service import log_field_change
from app.schemas.tasks import CreateTaskRequest, UpdateTaskRequest


def list_tasks(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    priority: Optional[str ] = None,
    linked_entity_type: Optional[str ] = None,
    owner_user_id: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Task]:
    statement = select(Task).order_by(Task.task_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Task.task_id.ilike(like_query),
                Task.title.ilike(like_query),
                Task.linked_entity_id.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Task.status == status)
    if priority:
        statement = statement.where(Task.priority == priority)
    if linked_entity_type:
        statement = statement.where(Task.linked_entity_type == linked_entity_type)
    if owner_user_id:
        statement = statement.where(Task.owner_user_id == owner_user_id)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_task(db: Session, task_id: str) -> Optional[Task ]:
    return db.get(Task, task_id)


def create_task(db: Session, payload: CreateTaskRequest) -> Task:
    task = Task(
        task_id=payload.task_id,
        title=payload.title,
        linked_entity_type=payload.linked_entity_type,
        linked_entity_id=payload.linked_entity_id,
        owner_user_id=payload.owner_user_id,
        priority=payload.priority,
        status=payload.status,
        due_date=payload.due_date,
        completed_at=payload.completed_at,
        created_at=payload.created_at or date.today(),
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def update_task(db: Session, task: Task, payload: UpdateTaskRequest, changed_by: Optional[str ] = None) -> Task:
    changes = payload.model_dump(exclude_unset=True)
    tracked_fields = ("status", "owner_user_id")
    for field, value in changes.items():
        if changed_by and field in tracked_fields:
            log_field_change(
                db,
                entity_type="task",
                entity_id=task.task_id,
                field_name=field,
                old_value=getattr(task, field),
                new_value=value,
                changed_by=changed_by,
            )
        setattr(task, field, value)
    db.commit()
    db.refresh(task)
    return task

