from typing import Optional
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class OpportunityResponse(BaseModel):
    opportunity_id: str
    opportunity_name: str
    account_id: str
    primary_contact_id: str
    owner_user_id: str
    stage: str
    status: str
    value_usd: Decimal
    probability: int
    expected_close_date: date
    close_date: Optional[date ]
    loss_reason: Optional[str ]
    created_at: date


class CreateOpportunityRequest(BaseModel):
    opportunity_id: str = Field(min_length=2, max_length=50)
    opportunity_name: str = Field(min_length=2, max_length=255)
    account_id: str = Field(min_length=2, max_length=50)
    primary_contact_id: str = Field(min_length=2, max_length=50)
    owner_user_id: str = Field(min_length=2, max_length=50)
    stage: str = Field(min_length=2, max_length=50)
    status: str = Field(min_length=2, max_length=50)
    value_usd: Decimal = Field(ge=0)
    probability: int = Field(ge=0, le=100)
    expected_close_date: date
    close_date: Optional[date ] = None
    loss_reason: Optional[str ] = Field(default=None, max_length=255)
    created_at: Optional[date ] = None


class UpdateOpportunityRequest(BaseModel):
    opportunity_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    account_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    primary_contact_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    owner_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    stage: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    value_usd: Optional[Decimal ] = Field(default=None, ge=0)
    probability: Optional[int ] = Field(default=None, ge=0, le=100)
    expected_close_date: Optional[date ] = None
    close_date: Optional[date ] = None
    loss_reason: Optional[str ] = Field(default=None, max_length=255)

