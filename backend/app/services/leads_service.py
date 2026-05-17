from typing import Optional, Union
import re
from datetime import date, timedelta

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.account import Account
from app.models.contact import Contact
from app.models.lead import Lead
from app.models.opportunity import Opportunity
from app.services.audit_service import log_field_change
from app.schemas.leads import CreateLeadRequest, UpdateLeadRequest


def list_leads(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    account_id: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Lead]:
    statement = select(Lead).order_by(Lead.lead_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Lead.lead_id.ilike(like_query),
                Lead.lead_name.ilike(like_query),
                Lead.company_name.ilike(like_query),
                Lead.email.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Lead.status == status)
    if account_id:
        statement = statement.where(Lead.account_id == account_id)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_lead(db: Session, lead_id: str) -> Optional[Lead ]:
    return db.get(Lead, lead_id)


def create_lead(db: Session, payload: CreateLeadRequest) -> Lead:
    lead = Lead(
        lead_id=payload.lead_id,
        lead_name=payload.lead_name,
        company_name=payload.company_name,
        email=str(payload.email),
        phone=payload.phone,
        source=payload.source,
        status=payload.status,
        score=payload.score,
        owner_user_id=payload.owner_user_id,
        account_id=payload.account_id,
        converted_contact_id=payload.converted_contact_id,
        created_at=payload.created_at or date.today(),
        converted_at=payload.converted_at,
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead


def update_lead(db: Session, lead: Lead, payload: UpdateLeadRequest, changed_by: Optional[str ] = None) -> Lead:
    changes = payload.model_dump(exclude_unset=True)
    if "email" in changes and changes["email"] is not None:
        changes["email"] = str(changes["email"])
    tracked_fields = ("status", "owner_user_id")
    for field, value in changes.items():
        if changed_by and field in tracked_fields:
            log_field_change(
                db,
                entity_type="lead",
                entity_id=lead.lead_id,
                field_name=field,
                old_value=getattr(lead, field),
                new_value=value,
                changed_by=changed_by,
            )
        setattr(lead, field, value)
    db.commit()
    db.refresh(lead)
    return lead


def account_exists(db: Session, account_id: str) -> bool:
    return db.get(Account, account_id) is not None


def contact_exists(db: Session, contact_id: str) -> bool:
    return db.get(Contact, contact_id) is not None


def _next_available_id(db: Session, model: type[Union[Account, Contact, Opportunity]], candidate_id: str) -> str:
    if db.get(model, candidate_id) is None:
        return candidate_id
    index = 1
    while True:
        suffix = f"_{index}"
        trimmed = candidate_id[: 50 - len(suffix)]
        generated = f"{trimmed}{suffix}"
        if db.get(model, generated) is None:
            return generated
        index += 1


def _split_lead_name(lead_name: str) -> tuple[str, str]:
    parts = [part for part in lead_name.strip().split(" ") if part]
    if not parts:
        return ("Lead", "Contact")
    if len(parts) == 1:
        return (parts[0], "Contact")
    return (parts[0], " ".join(parts[1:]))


def convert_lead(
    db: Session,
    lead: Lead,
    *,
    account_id: Optional[str ],
    contact_id: Optional[str ],
    opportunity_id: Optional[str ],
    opportunity_name: Optional[str ],
    value_usd,
    probability: int,
    expected_close_date: Optional[date ],
    skip_opportunity: bool,
    changed_by: Optional[str ] = None,
) -> Optional[tuple[Lead, Account, Contact, Opportunity ]]:
    if lead.status == "converted" or lead.converted_at is not None:
        raise ValueError("Lead is already converted")
    if lead.status != "qualified":
        raise ValueError("Only qualified leads can be converted")

    base = re.sub(r"[^a-zA-Z0-9]", "", lead.lead_id).lower() or "lead"
    resolved_account_id = account_id or _next_available_id(db, Account, f"a_conv_{base}"[:50])
    resolved_contact_id = contact_id or _next_available_id(db, Contact, f"c_conv_{base}"[:50])
    resolved_opportunity_id = (
        opportunity_id
        if opportunity_id
        else _next_available_id(db, Opportunity, f"o_conv_{base}"[:50])
    )

    if db.get(Account, resolved_account_id):
        raise ValueError("Generated/provided account_id already exists")
    if db.get(Contact, resolved_contact_id):
        raise ValueError("Generated/provided contact_id already exists")
    if not skip_opportunity and db.get(Opportunity, resolved_opportunity_id):
        raise ValueError("Generated/provided opportunity_id already exists")

    today = date.today()
    account = Account(
        account_id=resolved_account_id,
        account_name=lead.company_name,
        industry="Technology",
        segment="mid_market",
        owner_user_id=lead.owner_user_id,
        region="APAC",
        country="IN",
        status="active",
        annual_revenue_usd=0,
        created_at=today,
    )
    first_name, last_name = _split_lead_name(lead.lead_name)
    contact = Contact(
        contact_id=resolved_contact_id,
        account_id=account.account_id,
        first_name=first_name,
        last_name=last_name,
        title="Primary Contact",
        email=lead.email,
        phone=lead.phone,
        owner_user_id=lead.owner_user_id,
        status="active",
        created_at=today,
    )
    opportunity: Optional[Opportunity ] = None
    if not skip_opportunity:
        opportunity = Opportunity(
            opportunity_id=resolved_opportunity_id,
            opportunity_name=opportunity_name or f"{lead.company_name} Opportunity",
            account_id=account.account_id,
            primary_contact_id=contact.contact_id,
            owner_user_id=lead.owner_user_id,
            stage="discovery",
            status="open",
            value_usd=value_usd,
            probability=probability,
            expected_close_date=expected_close_date or (today + timedelta(days=30)),
            close_date=None,
            loss_reason=None,
            created_at=today,
        )
        db.add(opportunity)

    if changed_by:
        log_field_change(
            db,
            entity_type="lead",
            entity_id=lead.lead_id,
            field_name="status",
            old_value=lead.status,
            new_value="converted",
            changed_by=changed_by,
        )
    lead.status = "converted"
    lead.account_id = account.account_id
    lead.converted_contact_id = contact.contact_id
    lead.converted_at = today

    db.add(account)
    db.add(contact)
    db.add(lead)
    db.commit()
    db.refresh(account)
    db.refresh(contact)
    if opportunity:
        db.refresh(opportunity)
    db.refresh(lead)
    return (lead, account, contact, opportunity)

