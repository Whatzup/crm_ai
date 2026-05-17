from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.assignments import (
    AssignmentResponse,
    CreateAssignmentRequest,
    UpdateAssignmentRequest,
)
from app.schemas.auth import UserResponse
from app.services.assignments_service import (
    create_assignment,
    get_assignment,
    list_assignments,
    project_exists,
    update_assignment,
)


router = APIRouter(prefix="/assignments")


@router.get("", response_model=list[AssignmentResponse])
def get_assignments(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    project_id: Optional[str ] = Query(default=None),
    subject_type: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[AssignmentResponse]:
    try:
        assignments = list_assignments(
            db,
            query=query,
            status=status_filter,
            project_id=project_id,
            subject_type=subject_type,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.assignments table is missing. Run sample-data import first.",
        ) from exc
    return [
        AssignmentResponse.model_validate(assignment, from_attributes=True)
        for assignment in assignments
    ]


@router.get("/{assignment_id}", response_model=AssignmentResponse)
def get_assignment_by_id(
    assignment_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> AssignmentResponse:
    assignment = get_assignment(db, assignment_id)
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    return AssignmentResponse.model_validate(assignment, from_attributes=True)


@router.post("", response_model=AssignmentResponse, status_code=status.HTTP_201_CREATED)
def create_assignment_record(
    payload: CreateAssignmentRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> AssignmentResponse:
    existing = get_assignment(db, payload.assignment_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Assignment ID already exists",
        )
    if not project_exists(db, payload.project_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="project_id does not exist in sample_data.projects",
        )
    assignment = create_assignment(db, payload)
    return AssignmentResponse.model_validate(assignment, from_attributes=True)


@router.patch("/{assignment_id}", response_model=AssignmentResponse)
def update_assignment_record(
    assignment_id: str,
    payload: UpdateAssignmentRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> AssignmentResponse:
    assignment = get_assignment(db, assignment_id)
    if not assignment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found")
    if payload.project_id and not project_exists(db, payload.project_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="project_id does not exist in sample_data.projects",
        )
    updated = update_assignment(db, assignment, payload)
    return AssignmentResponse.model_validate(updated, from_attributes=True)

