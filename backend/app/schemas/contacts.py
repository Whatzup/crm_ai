from typing import Optional
from datetime import date

from pydantic import BaseModel, Field


class ContactResponse(BaseModel):
    contact_id: str
    account_id: str
    first_name: str
    last_name: str
    title: str
    email: str
    phone: str
    owner_user_id: str
    status: str
    created_at: date


class CreateContactRequest(BaseModel):
    contact_id: str = Field(min_length=2, max_length=50)
    account_id: str = Field(min_length=2, max_length=50)
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=2, max_length=150)
    email: str = Field(min_length=5, max_length=320)
    phone: str = Field(min_length=3, max_length=50)
    owner_user_id: str = Field(min_length=2, max_length=50)
    status: str = Field(min_length=2, max_length=50)
    created_at: Optional[date ] = None


class UpdateContactRequest(BaseModel):
    account_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    first_name: Optional[str ] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str ] = Field(default=None, min_length=1, max_length=100)
    title: Optional[str ] = Field(default=None, min_length=2, max_length=150)
    email: Optional[str ] = Field(default=None, min_length=5, max_length=320)
    phone: Optional[str ] = Field(default=None, min_length=3, max_length=50)
    owner_user_id: Optional[str ] = Field(default=None, min_length=2, max_length=50)
    status: Optional[str ] = Field(default=None, min_length=2, max_length=50)

