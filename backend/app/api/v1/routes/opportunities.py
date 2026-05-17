from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.opportunities import (
    CreateOpportunityRequest,
    OpportunityResponse,
    UpdateOpportunityRequest,
)
from app.services.opportunities_service import (
    account_exists,
    contact_exists,
    create_opportunity,
    get_opportunity,
    list_opportunities,
    update_opportunity,
)


router = APIRouter(prefix="/opportunities")


def _validate_closed_lost(status_value: str, loss_reason: Optional[str ]) -> None:
    if status_value != "lost":
        return
    if loss_reason is None or not loss_reason.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="loss_reason is required when status is lost",
        )


@router.get("", response_model=list[OpportunityResponse])
def get_opportunities(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    stage: Optional[str ] = Query(default=None),
    account_id: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[OpportunityResponse]:
    try:
        opportunities = list_opportunities(
            db,
            query=query,
            status=status_filter,
            stage=stage,
            account_id=account_id,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.opportunities table is missing. Run sample-data import first.",
        ) from exc
    return [
        OpportunityResponse.model_validate(opportunity, from_attributes=True)
        for opportunity in opportunities
    ]


@router.get("/{opportunity_id}", response_model=OpportunityResponse)
def get_opportunity_by_id(
    opportunity_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> OpportunityResponse:
    opportunity = get_opportunity(db, opportunity_id)
    if not opportunity:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found")
    return OpportunityResponse.model_validate(opportunity, from_attributes=True)


@router.post("", response_model=OpportunityResponse, status_code=status.HTTP_201_CREATED)
def create_opportunity_record(
    payload: CreateOpportunityRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> OpportunityResponse:
    existing = get_opportunity(db, payload.opportunity_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Opportunity ID already exists",
        )
    if not account_exists(db, payload.account_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="account_id does not exist in sample_data.accounts",
        )
    if not contact_exists(db, payload.primary_contact_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="primary_contact_id does not exist in sample_data.contacts",
        )
    _validate_closed_lost(payload.status, payload.loss_reason)
    opportunity = create_opportunity(db, payload)
    return OpportunityResponse.model_validate(opportunity, from_attributes=True)


@router.patch("/{opportunity_id}", response_model=OpportunityResponse)
def update_opportunity_record(
    opportunity_id: str,
    payload: UpdateOpportunityRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> OpportunityResponse:
    opportunity = get_opportunity(db, opportunity_id)
    if not opportunity:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found")
    if payload.account_id and not account_exists(db, payload.account_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="account_id does not exist in sample_data.accounts",
        )
    if payload.primary_contact_id and not contact_exists(db, payload.primary_contact_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="primary_contact_id does not exist in sample_data.contacts",
        )
    resolved_status = payload.status if payload.status is not None else opportunity.status
    if "loss_reason" in payload.model_fields_set:
        resolved_loss_reason = payload.loss_reason
    else:
        resolved_loss_reason = opportunity.loss_reason
    _validate_closed_lost(resolved_status, resolved_loss_reason)
    updated = update_opportunity(db, opportunity, payload, changed_by=current_user.username)
    return OpportunityResponse.model_validate(updated, from_attributes=True)

