from typing import Optional
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.vendor import Vendor
from app.schemas.vendors import CreateVendorRequest, UpdateVendorRequest


def list_vendors(
    db: Session,
    query: Optional[str ] = None,
    status: Optional[str ] = None,
    risk_tier: Optional[str ] = None,
    limit: int = 50,
    offset: int = 0,
) -> list[Vendor]:
    statement = select(Vendor).order_by(Vendor.vendor_id.asc())
    if query:
        like_query = f"%{query.strip()}%"
        statement = statement.where(
            or_(
                Vendor.vendor_id.ilike(like_query),
                Vendor.display_name.ilike(like_query),
                Vendor.legal_name.ilike(like_query),
            )
        )
    if status:
        statement = statement.where(Vendor.status == status)
    if risk_tier:
        statement = statement.where(Vendor.risk_tier == risk_tier)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())


def get_vendor(db: Session, vendor_id: str) -> Optional[Vendor ]:
    return db.get(Vendor, vendor_id)


def create_vendor(db: Session, payload: CreateVendorRequest) -> Vendor:
    vendor = Vendor(**payload.model_dump())
    db.add(vendor)
    db.commit()
    db.refresh(vendor)
    return vendor


def update_vendor(db: Session, vendor: Vendor, payload: UpdateVendorRequest) -> Vendor:
    changes = payload.model_dump(exclude_unset=True)
    if "primary_contact_email" in changes and changes["primary_contact_email"] is not None:
        changes["primary_contact_email"] = str(changes["primary_contact_email"])
    for field, value in changes.items():
        setattr(vendor, field, value)
    db.commit()
    db.refresh(vendor)
    return vendor

