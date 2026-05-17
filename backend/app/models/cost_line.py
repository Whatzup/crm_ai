from typing import Optional
from datetime import date
from decimal import Decimal

from sqlalchemy import Date, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class CostLine(Base):
    __tablename__ = "cost_lines"
    __table_args__ = {"schema": "sample_data"}

    cost_line_id: Mapped[str] = mapped_column(String(50), primary_key=True)
    project_id: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    vendor_id: Mapped[Optional[str ]] = mapped_column(String(50), nullable=True, index=True)
    contract_id: Mapped[Optional[str ]] = mapped_column(String(50), nullable=True, index=True)
    cost_date: Mapped[date] = mapped_column(Date, nullable=False)
    cost_type: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=False)
    currency: Mapped[str] = mapped_column(String(20), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    fx_rate_to_usd: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    amount_usd: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    invoice_status: Mapped[str] = mapped_column(String(50), nullable=False)

