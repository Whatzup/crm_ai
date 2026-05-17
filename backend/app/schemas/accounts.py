from typing import Optional
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class AccountResponse(BaseModel):
    account_id: str
    account_name: str
    industry: str
    segment: str
    owner_user_id: str
    region: str
    country: str
    status: str
    annual_revenue_usd: Decimal
    created_at: date


class CreateAccountRequest(BaseModel):
    account_id: str = Field(min_length=2, max_length=50)
    account_name: str = Field(min_length=2, max_length=255)
    industry: str = Field(min_length=2, max_length=100)
    segment: str = Field(min_length=2, max_length=100)
    owner_user_id: str = Field(min_length=2, max_length=50)
    region: str = Field(min_length=2, max_length=50)
    country: str = Field(min_length=2, max_length=50)
    status: str = Field(min_length=2, max_length=50)
    annual_revenue_usd: Decimal = Field(ge=0)
    created_at: Optional[date ] = None


class UpdateAccountRequest(BaseModel):
    account_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    industry: Optional[str ] = Field(default=None, min_length=2, max_length=100)
    segment: Optional[str ] = Field(default=None, min_length=2, max_length=100)
    owner_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    region: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    country: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    annual_revenue_usd: Optional[Decimal ] = Field(default=None, ge=0)

