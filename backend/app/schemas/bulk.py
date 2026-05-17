from typing import Optional
from pydantic import BaseModel, Field


class BulkUpdateRequest(BaseModel):
    entity_type: str = Field(pattern="^(lead|opportunity|task)$")
    record_ids: list[str] = Field(min_length=1, max_length=200)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    owner_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    stage: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    loss_reason: Optional[str ] = Field(default=None, max_length=255)


class BulkUpdateResultItem(BaseModel):
    record_id: str
    success: bool
    message: str


class BulkUpdateResponse(BaseModel):
    entity_type: str
    updated_count: int
    failed_count: int
    results: list[BulkUpdateResultItem]
