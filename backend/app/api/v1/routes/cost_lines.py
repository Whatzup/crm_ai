from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.cost_lines import CostLineResponse, CreateCostLineRequest, UpdateCostLineRequest
from app.services.cost_lines_service import (
    contract_exists,
    create_cost_line,
    get_cost_line,
    list_cost_lines,
    project_exists,
    update_cost_line,
    vendor_exists,
)


router = APIRouter(prefix="/cost-lines")


@router.get("", response_model=list[CostLineResponse])
def get_cost_lines(
    query: Optional[str ] = Query(default=None),
    invoice_status: Optional[str ] = Query(default=None),
    project_id: Optional[str ] = Query(default=None),
    vendor_id: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[CostLineResponse]:
    try:
        cost_lines = list_cost_lines(
            db,
            query=query,
            invoice_status=invoice_status,
            project_id=project_id,
            vendor_id=vendor_id,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.cost_lines table is missing. Run sample-data import first.",
        ) from exc
    return [
        CostLineResponse.model_validate(cost_line, from_attributes=True) for cost_line in cost_lines
    ]


@router.get("/{cost_line_id}", response_model=CostLineResponse)
def get_cost_line_by_id(
    cost_line_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> CostLineResponse:
    cost_line = get_cost_line(db, cost_line_id)
    if not cost_line:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cost line not found")
    return CostLineResponse.model_validate(cost_line, from_attributes=True)


@router.post("", response_model=CostLineResponse, status_code=status.HTTP_201_CREATED)
def create_cost_line_record(
    payload: CreateCostLineRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> CostLineResponse:
    existing = get_cost_line(db, payload.cost_line_id)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Cost line ID already exists")
    if not project_exists(db, payload.project_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="project_id does not exist in sample_data.projects",
        )
    if payload.vendor_id and not vendor_exists(db, payload.vendor_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="vendor_id does not exist in sample_data.vendors",
        )
    if payload.contract_id and not contract_exists(db, payload.contract_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="contract_id does not exist in sample_data.contracts",
        )
    cost_line = create_cost_line(db, payload)
    return CostLineResponse.model_validate(cost_line, from_attributes=True)


@router.patch("/{cost_line_id}", response_model=CostLineResponse)
def update_cost_line_record(
    cost_line_id: str,
    payload: UpdateCostLineRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> CostLineResponse:
    cost_line = get_cost_line(db, cost_line_id)
    if not cost_line:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cost line not found")
    if payload.project_id and not project_exists(db, payload.project_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="project_id does not exist in sample_data.projects",
        )
    if payload.vendor_id and not vendor_exists(db, payload.vendor_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="vendor_id does not exist in sample_data.vendors",
        )
    if payload.contract_id and not contract_exists(db, payload.contract_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="contract_id does not exist in sample_data.contracts",
        )
    updated = update_cost_line(db, cost_line, payload)
    return CostLineResponse.model_validate(updated, from_attributes=True)

