from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.accounts import AccountResponse
from app.schemas.contacts import ContactResponse
from app.schemas.leads import (
    ConvertLeadRequest,
    LeadConversionResponse,
    CreateLeadRequest,
    LeadResponse,
    UpdateLeadRequest,
)
from app.schemas.opportunities import OpportunityResponse
from app.services.leads_service import (
    account_exists,
    convert_lead,
    contact_exists,
    create_lead,
    get_lead,
    list_leads,
    update_lead,
)


router = APIRouter(prefix="/leads")


@router.get("", response_model=list[LeadResponse])
def get_leads(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    account_id: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[LeadResponse]:
    try:
        leads = list_leads(
            db,
            query=query,
            status=status_filter,
            account_id=account_id,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.leads table is missing. Run sample-data import first.",
        ) from exc
    return [LeadResponse.model_validate(lead, from_attributes=True) for lead in leads]


@router.get("/{lead_id}", response_model=LeadResponse)
def get_lead_by_id(
    lead_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> LeadResponse:
    lead = get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    return LeadResponse.model_validate(lead, from_attributes=True)


@router.post("", response_model=LeadResponse, status_code=status.HTTP_201_CREATED)
def create_lead_record(
    payload: CreateLeadRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> LeadResponse:
    existing = get_lead(db, payload.lead_id)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Lead ID already exists")
    if payload.account_id and not account_exists(db, payload.account_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="account_id does not exist in sample_data.accounts",
        )
    if payload.converted_contact_id and not contact_exists(db, payload.converted_contact_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="converted_contact_id does not exist in sample_data.contacts",
        )
    lead = create_lead(db, payload)
    return LeadResponse.model_validate(lead, from_attributes=True)


@router.patch("/{lead_id}", response_model=LeadResponse)
def update_lead_record(
    lead_id: str,
    payload: UpdateLeadRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> LeadResponse:
    lead = get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    if payload.account_id and not account_exists(db, payload.account_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="account_id does not exist in sample_data.accounts",
        )
    if payload.converted_contact_id and not contact_exists(db, payload.converted_contact_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="converted_contact_id does not exist in sample_data.contacts",
        )
    updated = update_lead(db, lead, payload, changed_by=current_user.username)
    return LeadResponse.model_validate(updated, from_attributes=True)


@router.post("/{lead_id}/convert", response_model=LeadConversionResponse)
def convert_lead_record(
    lead_id: str,
    payload: ConvertLeadRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> LeadConversionResponse:
    lead = get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    try:
        converted_lead, account, contact, opportunity = convert_lead(
            db,
            lead,
            account_id=payload.account_id,
            contact_id=payload.contact_id,
            opportunity_id=payload.opportunity_id,
            opportunity_name=payload.opportunity_name,
            value_usd=payload.value_usd,
            probability=payload.probability,
            expected_close_date=payload.expected_close_date,
            skip_opportunity=payload.skip_opportunity,
            changed_by=current_user.username,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    return LeadConversionResponse(
        lead=LeadResponse.model_validate(converted_lead, from_attributes=True),
        account=AccountResponse.model_validate(account, from_attributes=True),
        contact=ContactResponse.model_validate(contact, from_attributes=True),
        opportunity=(
            OpportunityResponse.model_validate(opportunity, from_attributes=True)
            if opportunity is not None
            else None
        ),
    )

