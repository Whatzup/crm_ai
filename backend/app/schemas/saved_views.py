from typing import Optional, Union
from datetime import datetime

from pydantic import BaseModel, Field


class SavedViewResponse(BaseModel):
    id: int
    name: str
    module: str
    owner_username: str
    filters: dict[str, Union[str, int, float, bool, None]]
    created_at: datetime
    updated_at: datetime


class CreateSavedViewRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    module: str = Field(min_length=2, max_length=50)
    filters: dict[str, Union[str, int, float, bool, None]] = Field(default_factory=dict)


class UpdateSavedViewRequest(BaseModel):
    name: Optional[str ] = Field(default=None, min_length=2, max_length=120)
    filters: Optional[dict[str, Union[str, int, float, bool, None]]] = None
