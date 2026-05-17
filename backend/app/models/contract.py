from typing import Optional
from datetime import date
from decimal import Decimal

from sqlalchemy import Date, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Contract(Base):
    __tablename__ = "contracts"
    __table_args__ = {"schema": "sample_data"}

    contract_id: Mapped[str] = mapped_column(String(50), primary_key=True)
    vendor_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    project_id: Mapped[Optional[str ]] = mapped_column(String(50), nullable=True, index=True)
    contract_type: Mapped[str] = mapped_column(String(50), nullable=False)
    currency: Mapped[str] = mapped_column(String(20), nullable=False)
    total_contract_value: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    renewal_notice_days: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    rate_card_ref: Mapped[Optional[str ]] = mapped_column(String(100), nullable=True)

