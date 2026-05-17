from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.projects import CreateProjectRequest, ProjectResponse, UpdateProjectRequest
from app.services.projects_service import create_project, get_project, list_projects, update_project


router = APIRouter(prefix="/projects")


@router.get("", response_model=list[ProjectResponse])
def get_projects(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    risk_status: Optional[str ] = Query(default=None),
    owner_user_id: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[ProjectResponse]:
    try:
        projects = list_projects(
            db,
            query=query,
            status=status_filter,
            risk_status=risk_status,
            owner_user_id=owner_user_id,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.projects table is missing. Run sample-data import first.",
        ) from exc
    return [ProjectResponse.model_validate(project, from_attributes=True) for project in projects]


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project_by_id(
    project_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    project = get_project(db, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return ProjectResponse.model_validate(project, from_attributes=True)


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project_record(
    payload: CreateProjectRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    existing = get_project(db, payload.project_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Project ID already exists",
        )
    project = create_project(db, payload)
    return ProjectResponse.model_validate(project, from_attributes=True)


@router.patch("/{project_id}", response_model=ProjectResponse)
def update_project_record(
    project_id: str,
    payload: UpdateProjectRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    project = get_project(db, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    updated = update_project(db, project, payload, changed_by=current_user.username)
    return ProjectResponse.model_validate(updated, from_attributes=True)

