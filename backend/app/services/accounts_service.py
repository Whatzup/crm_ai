from typing import Optional
from datetime import date

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.account import Account
from app.services.audit_service import log_field_change
from app.schemas.accounts import CreateAccountRequest, UpdateAccountRequest


def list_accounts(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Account]:
    statement = select(Account).order_by(Account.account_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Account.account_name.ilike(like_query),
                Account.account_id.ilike(like_query),
                Account.industry.ilike(like_query),
                Account.country.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Account.status == status)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_account(db: Session, account_id: str) -> Optional[Account ]:
    return db.get(Account, account_id)


def create_account(db: Session, payload: CreateAccountRequest) -> Account:
    account = Account(
        account_id=payload.account_id,
        account_name=payload.account_name,
        industry=payload.industry,
        segment=payload.segment,
        owner_user_id=payload.owner_user_id,
        region=payload.region,
        country=payload.country,
        status=payload.status,
        annual_revenue_usd=payload.annual_revenue_usd,
        created_at=payload.created_at or date.today(),
    )
    db.add(account)
    db.commit()
    db.refresh(account)
    return account


def update_account(
    db: Session, account: Account, payload: UpdateAccountRequest, changed_by: Optional[str ] = None
) -> Account:
    changes = payload.model_dump(exclude_unset=True, exclude_none=True)
    tracked_fields = ("status", "owner_user_id", "annual_revenue_usd")
    for field, value in changes.items():
        if changed_by and field in tracked_fields:
            log_field_change(
                db,
                entity_type="account",
                entity_id=account.account_id,
                field_name=field,
                old_value=getattr(account, field),
                new_value=value,
                changed_by=changed_by,
            )
        setattr(account, field, value)
    db.commit()
    db.refresh(account)
    return account

