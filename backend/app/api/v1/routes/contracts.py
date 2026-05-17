from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.contracts import CreateContractRequest, ContractResponse, UpdateContractRequest
from app.services.contracts_service import (
    create_contract,
    get_contract,
    list_contracts,
    project_exists,
    update_contract,
    vendor_exists,
)


router = APIRouter(prefix="/contracts")


@router.get("", response_model=list[ContractResponse])
def get_contracts(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    vendor_id: Optional[str ] = Query(default=None),
    project_id: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[ContractResponse]:
    try:
        contracts = list_contracts(
            db,
            query=query,
            status=status_filter,
            vendor_id=vendor_id,
            project_id=project_id,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.contracts table is missing. Run sample-data import first.",
        ) from exc
    return [ContractResponse.model_validate(contract, from_attributes=True) for contract in contracts]


@router.get("/{contract_id}", response_model=ContractResponse)
def get_contract_by_id(
    contract_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> ContractResponse:
    contract = get_contract(db, contract_id)
    if not contract:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contract not found")
    return ContractResponse.model_validate(contract, from_attributes=True)


@router.post("", response_model=ContractResponse, status_code=status.HTTP_201_CREATED)
def create_contract_record(
    payload: CreateContractRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> ContractResponse:
    existing = get_contract(db, payload.contract_id)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Contract ID already exists")
    if not vendor_exists(db, payload.vendor_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="vendor_id does not exist in sample_data.vendors",
        )
    if payload.project_id and not project_exists(db, payload.project_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="project_id does not exist in sample_data.projects",
        )
    contract = create_contract(db, payload)
    return ContractResponse.model_validate(contract, from_attributes=True)


@router.patch("/{contract_id}", response_model=ContractResponse)
def update_contract_record(
    contract_id: str,
    payload: UpdateContractRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> ContractResponse:
    contract = get_contract(db, contract_id)
    if not contract:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Contract not found")
    if payload.vendor_id and not vendor_exists(db, payload.vendor_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="vendor_id does not exist in sample_data.vendors",
        )
    if payload.project_id and not project_exists(db, payload.project_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="project_id does not exist in sample_data.projects",
        )
    updated = update_contract(db, contract, payload, changed_by=current_user.username)
    return ContractResponse.model_validate(updated, from_attributes=True)

