from typing import Optional
from datetime import date
from decimal import Decimal

from sqlalchemy import Date, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Opportunity(Base):
    __tablename__ = "opportunities"
    __table_args__ = {"schema": "sample_data"}

    opportunity_id: Mapped[str] = mapped_column(String(50), primary_key=True)
    opportunity_name: Mapped[str] = mapped_column(String(255), nullable=False)
    account_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    primary_contact_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    owner_user_id: Mapped[str] = mapped_column(String(50), nullable=False)
    stage: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    value_usd: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    probability: Mapped[int] = mapped_column(Integer, nullable=False)
    expected_close_date: Mapped[date] = mapped_column(Date, nullable=False)
    close_date: Mapped[Optional[date ]] = mapped_column(Date, nullable=True)
    loss_reason: Mapped[Optional[str ]] = mapped_column(String(255), nullable=True)
    created_at: Mapped[date] = mapped_column(Date, nullable=False)

