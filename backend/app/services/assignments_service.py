from typing import Optional
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.assignment import Assignment
from app.models.project import Project
from app.schemas.assignments import CreateAssignmentRequest, UpdateAssignmentRequest


def list_assignments(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    project_id: Optional[str ] = None,
    subject_type: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Assignment]:
    statement = select(Assignment).order_by(Assignment.assignment_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Assignment.assignment_id.ilike(like_query),
                Assignment.subject_id.ilike(like_query),
                Assignment.role_on_project.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Assignment.status == status)
    if project_id:
        statement = statement.where(Assignment.project_id == project_id)
    if subject_type:
        statement = statement.where(Assignment.subject_type == subject_type)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_assignment(db: Session, assignment_id: str) -> Optional[Assignment ]:
    return db.get(Assignment, assignment_id)


def create_assignment(db: Session, payload: CreateAssignmentRequest) -> Assignment:
    assignment = Assignment(**payload.model_dump())
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return assignment


def update_assignment(
    db: Session, assignment: Assignment, payload: UpdateAssignmentRequest
) -> Assignment:
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(assignment, field, value)
    db.commit()
    db.refresh(assignment)
    return assignment


def project_exists(db: Session, project_id: str) -> bool:
    return db.get(Project, project_id) is not None

