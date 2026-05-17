from typing import Optional
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field

from app.schemas.accounts import AccountResponse
from app.schemas.contacts import ContactResponse
from app.schemas.opportunities import OpportunityResponse


class LeadResponse(BaseModel):
    lead_id: str
    lead_name: str
    company_name: str
    email: str
    phone: str
    source: str
    status: str
    score: int
    owner_user_id: str
    account_id: Optional[str ]
    converted_contact_id: Optional[str ]
    created_at: date
    converted_at: Optional[date ]


class CreateLeadRequest(BaseModel):
    lead_id: str = Field(min_length=2, max_length=50)
    lead_name: str = Field(min_length=2, max_length=150)
    company_name: str = Field(min_length=2, max_length=255)
    email: str = Field(min_length=5, max_length=320)
    phone: str = Field(min_length=3, max_length=50)
    source: str = Field(min_length=2, max_length=50)
    status: str = Field(min_length=2, max_length=50)
    score: int = Field(ge=0, le=100)
    owner_user_id: str = Field(min_length=2, max_length=50)
    account_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    converted_contact_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    created_at: Optional[date ] = None
    converted_at: Optional[date ] = None


class UpdateLeadRequest(BaseModel):
    lead_name: Optional[str ] = Field(default=None, min_length=2, max_length=150)
    company_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    email: Optional[str ] = Field(default=None, min_length=5, max_length=320)
    phone: Optional[str ] = Field(default=None, min_length=3, max_length=50)
    source: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    score: Optional[int ] = Field(default=None, ge=0, le=100)
    owner_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    account_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    converted_contact_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    converted_at: Optional[date ] = None


class ConvertLeadRequest(BaseModel):
    account_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    contact_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    opportunity_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    opportunity_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    value_usd: Decimal = Field(default=Decimal("50000"), ge=0)
    probability: int = Field(default=50, ge=0, le=100)
    expected_close_date: Optional[date ] = None
    skip_opportunity: bool = False


class LeadConversionResponse(BaseModel):
    lead: LeadResponse
    account: AccountResponse
    contact: ContactResponse
    opportunity: Optional[OpportunityResponse ]

