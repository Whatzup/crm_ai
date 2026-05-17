from typing import Optional
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.contract import Contract
from app.models.cost_line import CostLine
from app.models.project import Project
from app.models.vendor import Vendor
from app.schemas.cost_lines import CreateCostLineRequest, UpdateCostLineRequest


def list_cost_lines(
    db: Session,
    query: Optional[str ] = None,
    invoice_status: Optional[str ] = None,
    project_id: Optional[str ] = None,
    vendor_id: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[CostLine]:
    statement = select(CostLine).order_by(CostLine.cost_line_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                CostLine.cost_line_id.ilike(like_query),
                CostLine.description.ilike(like_query),
                CostLine.cost_type.ilike(like_query),
            )
        )
    if invoice_status:
        statement = statement.where(CostLine.invoice_status == invoice_status)
    if project_id:
        statement = statement.where(CostLine.project_id == project_id)
    if vendor_id:
        statement = statement.where(CostLine.vendor_id == vendor_id)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_cost_line(db: Session, cost_line_id: str) -> Optional[CostLine ]:
    return db.get(CostLine, cost_line_id)


def create_cost_line(db: Session, payload: CreateCostLineRequest) -> CostLine:
    cost_line = CostLine(**payload.model_dump())
    db.add(cost_line)
    db.commit()
    db.refresh(cost_line)
    return cost_line


def update_cost_line(db: Session, cost_line: CostLine, payload: UpdateCostLineRequest) -> CostLine:
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(cost_line, field, value)
    db.commit()
    db.refresh(cost_line)
    return cost_line


def project_exists(db: Session, project_id: str) -> bool:
    return db.get(Project, project_id) is not None


def vendor_exists(db: Session, vendor_id: str) -> bool:
    return db.get(Vendor, vendor_id) is not None


def contract_exists(db: Session, contract_id: str) -> bool:
    return db.get(Contract, contract_id) is not None

