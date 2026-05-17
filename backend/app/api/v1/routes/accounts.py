from typing import Optional
from sqlalchemy.exc import ProgrammingError
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.accounts import AccountResponse, CreateAccountRequest, UpdateAccountRequest
from app.schemas.auth import UserResponse
from app.services.accounts_service import create_account, get_account, list_accounts, update_account


router = APIRouter(prefix="/accounts")


@router.get("", response_model=list[AccountResponse])
def get_accounts(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[AccountResponse]:
    try:
        accounts = list_accounts(db, query=query, status=status_filter, limit=limit, offset=offset)
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.accounts table is missing. Run sample-data import first.",
        ) from exc
    return [AccountResponse.model_validate(account, from_attributes=True) for account in accounts]


@router.get("/{account_id}", response_model=AccountResponse)
def get_account_by_id(
    account_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> AccountResponse:
    account = get_account(db, account_id)
    if not account:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")
    return AccountResponse.model_validate(account, from_attributes=True)


@router.post("", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def create_account_record(
    payload: CreateAccountRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> AccountResponse:
    existing = get_account(db, payload.account_id)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Account ID already exists",
        )
    account = create_account(db, payload)
    return AccountResponse.model_validate(account, from_attributes=True)


@router.patch("/{account_id}", response_model=AccountResponse)
def update_account_record(
    account_id: str,
    payload: UpdateAccountRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> AccountResponse:
    account = get_account(db, account_id)
    if not account:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Account not found")
    updated = update_account(db, account, payload, changed_by=current_user.username)
    return AccountResponse.model_validate(updated, from_attributes=True)

