from typing import Optional
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class CostLineResponse(BaseModel):
    cost_line_id: str
    project_id: str
    vendor_id: Optional[str ]
    contract_id: Optional[str ]
    cost_date: date
    cost_type: str
    description: str
    currency: str
    amount: Decimal
    fx_rate_to_usd: Decimal
    amount_usd: Decimal
    invoice_status: str


class CreateCostLineRequest(BaseModel):
    cost_line_id: str = Field(min_length=2, max_length=50)
    project_id: str = Field(min_length=2, max_length=50)
    vendor_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    contract_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    cost_date: date
    cost_type: str = Field(min_length=2, max_length=50)
    description: str = Field(min_length=2, max_length=255)
    currency: str = Field(min_length=2, max_length=20)
    amount: Decimal = Field(ge=0)
    fx_rate_to_usd: Decimal = Field(gt=0)
    amount_usd: Decimal = Field(ge=0)
    invoice_status: str = Field(min_length=2, max_length=50)


class UpdateCostLineRequest(BaseModel):
    project_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    vendor_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    contract_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    cost_date: Optional[date ] = None
    cost_type: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    description: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    currency: Optional[str ] = Field(default=None, min_length=2, max_length=20)
    amount: Optional[Decimal ] = Field(default=None, ge=0)
    fx_rate_to_usd: Optional[Decimal ] = Field(default=None, gt=0)
    amount_usd: Optional[Decimal ] = Field(default=None, ge=0)
    invoice_status: Optional[str ] = Field(default=None, min_length=2, max_length=50)

