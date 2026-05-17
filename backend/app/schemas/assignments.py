from typing import Optional
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class AssignmentResponse(BaseModel):
    assignment_id: str
    subject_type: str
    subject_id: str
    team_id: str
    project_id: str
    role_on_project: str
    allocation_pct: Decimal
    start_date: date
    end_date: date
    vendor_id: Optional[str ]
    billable_classification: str
    status: str


class CreateAssignmentRequest(BaseModel):
    assignment_id: str = Field(min_length=2, max_length=50)
    subject_type: str = Field(min_length=2, max_length=50)
    subject_id: str = Field(min_length=2, max_length=100)
    team_id: str = Field(min_length=2, max_length=50)
    project_id: str = Field(min_length=2, max_length=50)
    role_on_project: str = Field(min_length=2, max_length=100)
    allocation_pct: Decimal = Field(ge=0, le=100)
    start_date: date
    end_date: date
    vendor_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    billable_classification: str = Field(min_length=2, max_length=50)
    status: str = Field(min_length=2, max_length=50)


class UpdateAssignmentRequest(BaseModel):
    subject_type: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    subject_id: Optional[str ] = Field(default=None, min_length=2, max_length=100)
    team_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    project_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    role_on_project: Optional[str ] = Field(default=None, min_length=2, max_length=100)
    allocation_pct: Optional[Decimal ] = Field(default=None, ge=0, le=100)
    start_date: Optional[date ] = None
    end_date: Optional[date ] = None
    vendor_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    billable_classification: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)

