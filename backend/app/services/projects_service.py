from typing import Optional
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.project import Project
from app.services.audit_service import log_field_change
from app.schemas.projects import CreateProjectRequest, UpdateProjectRequest


def list_projects(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    risk_status: Optional[str ] = None,
    owner_user_id: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Project]:
    statement = select(Project).order_by(Project.project_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Project.project_id.ilike(like_query),
                Project.project_name.ilike(like_query),
                Project.program_name.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Project.status == status)
    if risk_status:
        statement = statement.where(Project.risk_status == risk_status)
    if owner_user_id:
        statement = statement.where(Project.owner_user_id == owner_user_id)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_project(db: Session, project_id: str) -> Optional[Project ]:
    return db.get(Project, project_id)


def create_project(db: Session, payload: CreateProjectRequest) -> Project:
    project = Project(**payload.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


def update_project(
    db: Session, project: Project, payload: UpdateProjectRequest, changed_by: Optional[str ] = None
) -> Project:
    changes = payload.model_dump(exclude_unset=True)
    tracked_fields = ("status", "owner_user_id", "budget_usd", "cost_to_date_usd", "risk_status")
    for field, value in changes.items():
        if changed_by and field in tracked_fields:
            log_field_change(
                db,
                entity_type="project",
                entity_id=project.project_id,
                field_name=field,
                old_value=getattr(project, field),
                new_value=value,
                changed_by=changed_by,
            )
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return project

