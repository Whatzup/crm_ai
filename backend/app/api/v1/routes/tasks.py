from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.tasks import CreateTaskRequest, TaskResponse, UpdateTaskRequest
from app.services.tasks_service import create_task, get_task, list_tasks, update_task


router = APIRouter(prefix="/tasks")


@router.get("", response_model=list[TaskResponse])
def get_tasks(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    priority: Optional[str ] = Query(default=None),
    linked_entity_type: Optional[str ] = Query(default=None),
    owner_user_id: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[TaskResponse]:
    try:
        tasks = list_tasks(
            db,
            query=query,
            status=status_filter,
            priority=priority,
            linked_entity_type=linked_entity_type,
            owner_user_id=owner_user_id,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.tasks table is missing. Run sample-data import first.",
        ) from exc
    return [TaskResponse.model_validate(task, from_attributes=True) for task in tasks]


@router.get("/{task_id}", response_model=TaskResponse)
def get_task_by_id(
    task_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = get_task(db, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return TaskResponse.model_validate(task, from_attributes=True)


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task_record(
    payload: CreateTaskRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    existing = get_task(db, payload.task_id)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Task ID already exists")
    task = create_task(db, payload)
    return TaskResponse.model_validate(task, from_attributes=True)


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task_record(
    task_id: str,
    payload: UpdateTaskRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> TaskResponse:
    task = get_task(db, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    updated = update_task(db, task, payload, changed_by=current_user.username)
    return TaskResponse.model_validate(updated, from_attributes=True)

