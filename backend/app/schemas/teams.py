from typing import Optional
from datetime import date
from decimal import Decimal

from pydantic import BaseModel, Field


class TeamResponse(BaseModel):
    team_id: str
    team_name: str
    team_type: str
    lead_user_id: str
    capacity_fte: Decimal
    region: str
    status: str
    created_at: date


class CreateTeamRequest(BaseModel):
    team_id: str = Field(min_length=2, max_length=50)
    team_name: str = Field(min_length=2, max_length=255)
    team_type: str = Field(min_length=2, max_length=50)
    lead_user_id: str = Field(min_length=2, max_length=50)
    capacity_fte: Decimal = Field(ge=0)
    region: str = Field(min_length=2, max_length=50)
    status: str = Field(min_length=2, max_length=50)
    created_at: date


class UpdateTeamRequest(BaseModel):
    team_name: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    team_type: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    lead_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    capacity_fte: Optional[Decimal ] = Field(default=None, ge=0)
    region: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    created_at: Optional[date ] = None

