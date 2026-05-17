from typing import Optional
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class ContractResponse(BaseModel):
    contract_id: str
    vendor_id: str
    project_id: Optional[str ]
    contract_type: str
    currency: str
    total_contract_value: Decimal
    start_date: date
    end_date: date
    renewal_notice_days: int
    status: str
    rate_card_ref: Optional[str ]


class CreateContractRequest(BaseModel):
    contract_id: str = Field(min_length=2, max_length=50)
    vendor_id: str = Field(min_length=2, max_length=50)
    project_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    contract_type: str = Field(min_length=2, max_length=50)
    currency: str = Field(min_length=2, max_length=20)
    total_contract_value: Decimal = Field(ge=0)
    start_date: date
    end_date: date
    renewal_notice_days: int = Field(ge=0)
    status: str = Field(min_length=2, max_length=50)
    rate_card_ref: Optional[str ] = Field(default=None, max_length=100)


class UpdateContractRequest(BaseModel):
    vendor_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    project_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    contract_type: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    currency: Optional[str ] = Field(default=None, min_length=2, max_length=20)
    total_contract_value: Optional[Decimal ] = Field(default=None, ge=0)
    start_date: Optional[date ] = None
    end_date: Optional[date ] = None
    renewal_notice_days: Optional[int ] = Field(default=None, ge=0)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    rate_card_ref: Optional[str ] = Field(default=None, max_length=100)

