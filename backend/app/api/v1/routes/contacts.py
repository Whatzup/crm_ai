from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.contacts import ContactResponse, CreateContactRequest, UpdateContactRequest
from app.services.contacts_service import (
    account_exists,
    create_contact,
    get_contact,
    list_contacts,
    update_contact,
)


router = APIRouter(prefix="/contacts")


@router.get("", response_model=list[ContactResponse])
def get_contacts(
    query: Optional[str ] = Query(default=None),
    account_id: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[ContactResponse]:
    try:
        contacts = list_contacts(
            db,
            query=query,
            account_id=account_id,
            status=status_filter,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.contacts table is missing. Run sample-data import first.",
        ) from exc
    return [ContactResponse.model_validate(contact, from_attributes=True) for contact in contacts]


@router.get("/{contact_id}", response_model=ContactResponse)
def get_contact_by_id(
    contact_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> ContactResponse:
    contact = get_contact(db, contact_id)
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found")
    return ContactResponse.model_validate(contact, from_attributes=True)


@router.post("", response_model=ContactResponse, status_code=status.HTTP_201_CREATED)
def create_contact_record(
    payload: CreateContactRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> ContactResponse:
    existing = get_contact(db, payload.contact_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Contact ID already exists",
        )
    if not account_exists(db, payload.account_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="account_id does not exist in sample_data.accounts",
        )
    contact = create_contact(db, payload)
    return ContactResponse.model_validate(contact, from_attributes=True)


@router.patch("/{contact_id}", response_model=ContactResponse)
def update_contact_record(
    contact_id: str,
    payload: UpdateContactRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> ContactResponse:
    contact = get_contact(db, contact_id)
    if not contact:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contact not found")
    if payload.account_id and not account_exists(db, payload.account_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="account_id does not exist in sample_data.accounts",
        )
    updated = update_contact(db, contact, payload)
    return ContactResponse.model_validate(updated, from_attributes=True)

