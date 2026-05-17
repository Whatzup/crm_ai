from datetime import datetime

from pydantic import BaseModel, Field


class UserAdminResponse(BaseModel):
    id: int
    email: str
    role: str
    is_active: bool
    created_at: datetime
    updated_at: datetime


class CreateUserRequest(BaseModel):
    email: str = Field(min_length=5, max_length=320)
    password: str = Field(min_length=8, max_length=128)
    role: str = Field(min_length=2, max_length=100)
    is_active: bool = True


class UpdateUserRoleRequest(BaseModel):
    role: str = Field(min_length=2, max_length=100)


class UpdateUserStatusRequest(BaseModel):
    is_active: bool

