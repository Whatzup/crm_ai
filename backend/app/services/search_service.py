from typing import Union
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.account import Account
from app.models.contact import Contact
from app.models.lead import Lead
from app.models.opportunity import Opportunity
from app.schemas.search import GlobalSearchResponse, SearchItem


def global_search(db: Session, query: str, per_entity_limit: int = 5) -> GlobalSearchResponse:
    search_term = query.strip()
    like_query = f"%{search_term}%"

    account_rows = db.scalars(
        select(Account)
        .where(
            or_(
                Account.account_id.ilike(like_query),
                Account.account_name.ilike(like_query),
                Account.industry.ilike(like_query),
            )
        )
        .order_by(Account.account_id.asc())
        .limit(per_entity_limit)
    ).all()

    contact_rows = db.scalars(
        select(Contact)
        .where(
            or_(
                Contact.contact_id.ilike(like_query),
                Contact.first_name.ilike(like_query),
                Contact.last_name.ilike(like_query),
                Contact.email.ilike(like_query),
            )
        )
        .order_by(Contact.contact_id.asc())
        .limit(per_entity_limit)
    ).all()

    lead_rows = db.scalars(
        select(Lead)
        .where(
            or_(
                Lead.lead_id.ilike(like_query),
                Lead.lead_name.ilike(like_query),
                Lead.company_name.ilike(like_query),
                Lead.email.ilike(like_query),
            )
        )
        .order_by(Lead.lead_id.asc())
        .limit(per_entity_limit)
    ).all()

    opportunity_rows = db.scalars(
        select(Opportunity)
        .where(
            or_(
                Opportunity.opportunity_id.ilike(like_query),
                Opportunity.opportunity_name.ilike(like_query),
                Opportunity.owner_user_id.ilike(like_query),
            )
        )
        .order_by(Opportunity.opportunity_id.asc())
        .limit(per_entity_limit)
    ).all()

    return GlobalSearchResponse(
        query=search_term,
        accounts=[
            SearchItem(
                entity_type="account",
                record_id=row.account_id,
                title=row.account_name,
                subtitle=f"{row.account_id} | {row.industry} | {row.status}",
            )
            for row in account_rows
        ],
        contacts=[
            SearchItem(
                entity_type="contact",
                record_id=row.contact_id,
                title=f"{row.first_name} {row.last_name}",
                subtitle=f"{row.contact_id} | {row.email} | {row.account_id}",
            )
            for row in contact_rows
        ],
        leads=[
            SearchItem(
                entity_type="lead",
                record_id=row.lead_id,
                title=row.lead_name,
                subtitle=f"{row.lead_id} | {row.company_name} | {row.status}",
            )
            for row in lead_rows
        ],
        opportunities=[
            SearchItem(
                entity_type="opportunity",
                record_id=row.opportunity_id,
                title=row.opportunity_name,
                subtitle=f"{row.opportunity_id} | {row.stage} | {row.status}",
            )
            for row in opportunity_rows
        ],
    )
