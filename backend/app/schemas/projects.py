from typing import Optional
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class ProjectResponse(BaseModel):
    project_id: str
    project_name: str
    program_name: str
    status: str
    owner_user_id: str
    sponsor_user_id: str
    start_date: date
    target_end_date: date
    actual_end_date: Optional[date ]
    budget_usd: Decimal
    cost_to_date_usd: Decimal
    reporting_currency: str
    primary_vendor_id: Optional[str ]
    risk_status: str
    last_activity_date: Optional[date ]


class CreateProjectRequest(BaseModel):
    project_id: str = Field(min_length=2, max_length=50)
    project_name: str = Field(min_length=2, max_length=255)
    program_name: str = Field(min_length=2, max_length=255)
    status: str = Field(min_length=2, max_length=50)
    owner_user_id: str = Field(min_length=2, max_length=50)
    sponsor_user_id: str = Field(min_length=2, max_length=50)
    start_date: date
    target_end_date: date
    actual_end_date: Optional[date ] = None
    budget_usd: Decimal = Field(ge=0)
    cost_to_date_usd: Decimal = Field(ge=0)
    reporting_currency: str = Field(min_length=2, max_length=20)
    primary_vendor_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    risk_status: str = Field(min_length=2, max_length=50)
    last_activity_date: Optional[date ] = None


class UpdateProjectRequest(BaseModel):
    project_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    program_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    owner_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    sponsor_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    start_date: Optional[date ] = None
    target_end_date: Optional[date ] = None
    actual_end_date: Optional[date ] = None
    budget_usd: Optional[Decimal ] = Field(default=None, ge=0)
    cost_to_date_usd: Optional[Decimal ] = Field(default=None, ge=0)
    reporting_currency: Optional[str ] = Field(default=None, min_length=2, max_length=20)
    primary_vendor_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    risk_status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    last_activity_date: Optional[date ] = None

