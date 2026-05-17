from typing import Optional
from datetime import date

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.account import Account
from app.models.contact import Contact
from app.schemas.contacts import CreateContactRequest, UpdateContactRequest


def list_contacts(
    db: Session,
    query: Optional[str ] = None,
    account_id: Optional[str ] = None,
    status: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Contact]:
    statement = select(Contact).order_by(Contact.contact_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Contact.contact_id.ilike(like_query),
                Contact.first_name.ilike(like_query),
                Contact.last_name.ilike(like_query),
                Contact.email.ilike(like_query),
            )
        )
    if account_id:
        statement = statement.where(Contact.account_id == account_id)
    if status:
        statement = statement.where(Contact.status == status)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_contact(db: Session, contact_id: str) -> Optional[Contact ]:
    return db.get(Contact, contact_id)


def create_contact(db: Session, payload: CreateContactRequest) -> Contact:
    contact = Contact(
        contact_id=payload.contact_id,
        account_id=payload.account_id,
        first_name=payload.first_name,
        last_name=payload.last_name,
        title=payload.title,
        email=str(payload.email),
        phone=payload.phone,
        owner_user_id=payload.owner_user_id,
        status=payload.status,
        created_at=payload.created_at or date.today(),
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return contact


def update_contact(db: Session, contact: Contact, payload: UpdateContactRequest) -> Contact:
    changes = payload.model_dump(exclude_unset=True, exclude_none=True)
    if "email" in changes and changes["email"] is not None:
        changes["email"] = str(changes["email"])
    for field, value in changes.items():
        setattr(contact, field, value)
    db.commit()
    db.refresh(contact)
    return contact


def account_exists(db: Session, account_id: str) -> bool:
    return db.get(Account, account_id) is not None

