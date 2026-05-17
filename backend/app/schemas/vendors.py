from typing import Optional
from datetime import date

from pydantic import BaseModel, Field


class VendorResponse(BaseModel):
    vendor_id: str
    legal_name: str
    display_name: str
    vendor_type: str
    status: str
    primary_contact_name: str
    primary_contact_email: str
    default_currency: str
    risk_tier: str
    country: str
    onboarding_status: str
    created_at: date


class CreateVendorRequest(BaseModel):
    vendor_id: str = Field(min_length=2, max_length=50)
    legal_name: str = Field(min_length=2, max_length=255)
    display_name: str = Field(min_length=2, max_length=255)
    vendor_type: str = Field(min_length=2, max_length=100)
    status: str = Field(min_length=2, max_length=50)
    primary_contact_name: str = Field(min_length=2, max_length=255)
    primary_contact_email: str = Field(min_length=5, max_length=320)
    default_currency: str = Field(min_length=2, max_length=20)
    risk_tier: str = Field(min_length=2, max_length=50)
    country: str = Field(min_length=2, max_length=50)
    onboarding_status: str = Field(min_length=2, max_length=50)
    created_at: date


class UpdateVendorRequest(BaseModel):
    legal_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    display_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    vendor_type: Optional[str ] = Field(default=None, min_length=2, max_length=100)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    primary_contact_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    primary_contact_email: Optional[str ] = Field(default=None, min_length=5, max_length=320)
    default_currency: Optional[str ] = Field(default=None, min_length=2, max_length=20)
    risk_tier: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    country: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    onboarding_status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    created_at: Optional[date ] = None

