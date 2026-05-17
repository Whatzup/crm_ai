from typing import Optional
from datetime import date

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.account import Account
from app.models.contact import Contact
from app.models.opportunity import Opportunity
from app.services.audit_service import log_field_change
from app.schemas.opportunities import CreateOpportunityRequest, UpdateOpportunityRequest


def list_opportunities(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    stage: Optional[str ] = None,
    account_id: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Opportunity]:
    statement = select(Opportunity).order_by(Opportunity.opportunity_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Opportunity.opportunity_id.ilike(like_query),
                Opportunity.opportunity_name.ilike(like_query),
                Opportunity.owner_user_id.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Opportunity.status == status)
    if stage:
        statement = statement.where(Opportunity.stage == stage)
    if account_id:
        statement = statement.where(Opportunity.account_id == account_id)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_opportunity(db: Session, opportunity_id: str) -> Optional[Opportunity ]:
    return db.get(Opportunity, opportunity_id)


def create_opportunity(db: Session, payload: CreateOpportunityRequest) -> Opportunity:
    opportunity = Opportunity(
        opportunity_id=payload.opportunity_id,
        opportunity_name=payload.opportunity_name,
        account_id=payload.account_id,
        primary_contact_id=payload.primary_contact_id,
        owner_user_id=payload.owner_user_id,
        stage=payload.stage,
        status=payload.status,
        value_usd=payload.value_usd,
        probability=payload.probability,
        expected_close_date=payload.expected_close_date,
        close_date=payload.close_date,
        loss_reason=payload.loss_reason,
        created_at=payload.created_at or date.today(),
    )
    db.add(opportunity)
    db.commit()
    db.refresh(opportunity)
    return opportunity


def update_opportunity(
    db: Session, opportunity: Opportunity, payload: UpdateOpportunityRequest, changed_by: Optional[str ] = None
) -> Opportunity:
    changes = payload.model_dump(exclude_unset=True)
    tracked_fields = ("status", "stage", "owner_user_id", "value_usd")
    for field, value in changes.items():
        if changed_by and field in tracked_fields:
            log_field_change(
                db,
                entity_type="opportunity",
                entity_id=opportunity.opportunity_id,
                field_name=field,
                old_value=getattr(opportunity, field),
                new_value=value,
                changed_by=changed_by,
            )
        setattr(opportunity, field, value)
    db.commit()
    db.refresh(opportunity)
    return opportunity


def account_exists(db: Session, account_id: str) -> bool:
    return db.get(Account, account_id) is not None


def contact_exists(db: Session, contact_id: str) -> bool:
    return db.get(Contact, contact_id) is not None

