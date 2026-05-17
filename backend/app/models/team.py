from datetime import date
from decimal import Decimal

from sqlalchemy import Date, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Team(Base):
    __tablename__ = "teams"
    __table_args__ = {"schema": "sample_data"}

    team_id: Mapped[str] = mapped_column(String(50), primary_key=True)
    team_name: Mapped[str] = mapped_column(String(255), nullable=False)
    team_type: Mapped[str] = mapped_column(String(50), nullable=False)
    lead_user_id: Mapped[str] = mapped_column(String(50), nullable=False)
    capacity_fte: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    region: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[str] = mapped_column(String(50), nullable=False)
    created_at: Mapped[date] = mapped_column(Date, nullable=False)

