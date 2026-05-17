from typing import Optional
from datetime import date

from sqlalchemy import Date, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Lead(Base):
    __tablename__ = "leads"
    __table_args__ = {"schema": "sample_data"}

    lead_id: Mapped[str] = mapped_column(String(50), primary_key=True)
    lead_name: Mapped[str] = mapped_column(String(150), nullable=False)
    company_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(320), nullable=False)
    phone: Mapped[str] = mapped_column(String(50), nullable=False)
    source: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    owner_user_id: Mapped[str] = mapped_column(String(50), nullable=False)
    account_id: Mapped[Optional[str ]] = mapped_column(String(50), nullable=True, index=True)
    converted_contact_id: Mapped[Optional[str ]] = mapped_column(String(50), nullable=True, index=True)
    created_at: Mapped[date] = mapped_column(Date, nullable=False)
    converted_at: Mapped[Optional[date ]] = mapped_column(Date, nullable=True)

