from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.vendors import CreateVendorRequest, UpdateVendorRequest, VendorResponse
from app.services.vendors_service import create_vendor, get_vendor, list_vendors, update_vendor


router = APIRouter(prefix="/vendors")


@router.get("", response_model=list[VendorResponse])
def get_vendors(
    query: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    risk_tier: Optional[str ] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[VendorResponse]:
    try:
        vendors = list_vendors(
            db,
            query=query,
            status=status_filter,
            risk_tier=risk_tier,
            limit=limit,
            offset=offset,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="sample_data.vendors table is missing. Run sample-data import first.",
        ) from exc
    return [VendorResponse.model_validate(vendor, from_attributes=True) for vendor in vendors]


@router.get("/{vendor_id}", response_model=VendorResponse)
def get_vendor_by_id(
    vendor_id: str,
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> VendorResponse:
    vendor = get_vendor(db, vendor_id)
    if not vendor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found")
    return VendorResponse.model_validate(vendor, from_attributes=True)


@router.post("", response_model=VendorResponse, status_code=status.HTTP_201_CREATED)
def create_vendor_record(
    payload: CreateVendorRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> VendorResponse:
    existing = get_vendor(db, payload.vendor_id)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Vendor ID already exists")
    vendor = create_vendor(db, payload)
    return VendorResponse.model_validate(vendor, from_attributes=True)


@router.patch("/{vendor_id}", response_model=VendorResponse)
def update_vendor_record(
    vendor_id: str,
    payload: UpdateVendorRequest,
    _: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> VendorResponse:
    vendor = get_vendor(db, vendor_id)
    if not vendor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found")
    updated = update_vendor(db, vendor, payload)
    return VendorResponse.model_validate(updated, from_attributes=True)

