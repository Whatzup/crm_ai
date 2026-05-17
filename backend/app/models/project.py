from typing import Optional
from datetime import date
from decimal import Decimal

from sqlalchemy import Date, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Project(Base):
    __tablename__ = "projects"
    __table_args__ = {"schema": "sample_data"}

    project_id: Mapped[str] = mapped_column(String(50), primary_key=True)
    project_name: Mapped[str] = mapped_column(String(255), nullable=False)
    program_name: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    owner_user_id: Mapped[str] = mapped_column(String(50), nullable=False)
    sponsor_user_id: Mapped[str] = mapped_column(String(50), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    target_end_date: Mapped[date] = mapped_column(Date, nullable=False)
    actual_end_date: Mapped[Optional[date ]] = mapped_column(Date, nullable=True)
    budget_usd: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    cost_to_date_usd: Mapped[Decimal] = mapped_column(Numeric(18, 6), nullable=False)
    reporting_currency: Mapped[str] = mapped_column(String(20), nullable=False)
    primary_vendor_id: Mapped[Optional[str ]] = mapped_column(String(50), nullable=True)
    risk_status: Mapped[str] = mapped_column(String(50), nullable=False)
    last_activity_date: Mapped[Optional[date ]] = mapped_column(Date, nullable=True)

