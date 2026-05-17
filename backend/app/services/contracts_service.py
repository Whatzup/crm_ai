from typing import Optional
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.contract import Contract
from app.models.project import Project
from app.models.vendor import Vendor
from app.services.audit_service import log_field_change
from app.schemas.contracts import CreateContractRequest, UpdateContractRequest


def list_contracts(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    vendor_id: Optional[str ] = None,
    project_id: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Contract]:
    statement = select(Contract).order_by(Contract.contract_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Contract.contract_id.ilike(like_query),
                Contract.contract_type.ilike(like_query),
                Contract.rate_card_ref.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Contract.status == status)
    if vendor_id:
        statement = statement.where(Contract.vendor_id == vendor_id)
    if project_id:
        statement = statement.where(Contract.project_id == project_id)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_contract(db: Session, contract_id: str) -> Optional[Contract ]:
    return db.get(Contract, contract_id)


def create_contract(db: Session, payload: CreateContractRequest) -> Contract:
    contract = Contract(**payload.model_dump())
    db.add(contract)
    db.commit()
    db.refresh(contract)
    return contract


def update_contract(
    db: Session, contract: Contract, payload: UpdateContractRequest, changed_by: Optional[str ] = None
) -> Contract:
    changes = payload.model_dump(exclude_unset=True)
    tracked_fields = ("status", "total_contract_value", "vendor_id", "project_id")
    for field, value in changes.items():
        if changed_by and field in tracked_fields:
            log_field_change(
                db,
                entity_type="contract",
                entity_id=contract.contract_id,
                field_name=field,
                old_value=getattr(contract, field),
                new_value=value,
                changed_by=changed_by,
            )
        setattr(contract, field, value)
    db.commit()
    db.refresh(contract)
    return contract


def vendor_exists(db: Session, vendor_id: str) -> bool:
    return db.get(Vendor, vendor_id) is not None


def project_exists(db: Session, project_id: str) -> bool:
    return db.get(Project, project_id) is not None

