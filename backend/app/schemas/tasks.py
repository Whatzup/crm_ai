from typing import Optional
from datetime import date

from pydantic import BaseModel, Field


class TaskResponse(BaseModel):
    task_id: str
    title: str
    linked_entity_type: str
    linked_entity_id: str
    owner_user_id: str
    priority: str
    status: str
    due_date: date
    completed_at: Optional[date ]
    created_at: date


class CreateTaskRequest(BaseModel):
    task_id: str = Field(min_length=2, max_length=50)
    title: str = Field(min_length=2, max_length=255)
    linked_entity_type: str = Field(min_length=2, max_length=50)
    linked_entity_id: str = Field(min_length=2, max_length=50)
    owner_user_id: str = Field(min_length=2, max_length=50)
    priority: str = Field(min_length=2, max_length=50)
    status: str = Field(min_length=2, max_length=50)
    due_date: date
    completed_at: Optional[date ] = None
    created_at: Optional[date ] = None


class UpdateTaskRequest(BaseModel):
    title: Optional[str ] = Field(default=None, min_length=2, max_length=255)
    linked_entity_type: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    linked_entity_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    owner_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    priority: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    due_date: Optional[date ] = None
    completed_at: Optional[date ] = None

