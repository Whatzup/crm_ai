from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.db.base import Base
from app.db.session import engine
from app import models  # noqa: F401
from app.models.user import User


def init_db() -> None:
    with engine.begin() as connection:
        connection.execute(text("CREATE SCHEMA IF NOT EXISTS sample_data"))
    Base.metadata.create_all(bind=engine)
    with Session(engine) as session:
        _seed_default_users(session)


def _seed_default_users(session: Session) -> None:
    defaults = [
        (settings.seed_admin_email, settings.seed_admin_password, "admin"),
        (settings.seed_manager_email, settings.seed_manager_password, "manager"),
        (settings.seed_viewer_email, settings.seed_viewer_password, "viewer"),
    ]
    for email, password, role in defaults:
        existing_user = session.scalar(select(User).where(User.email == email))
        if existing_user:
            continue
        session.add(
            User(
                email=email,
                hashed_password=hash_password(password),
                role=role,
                is_active=True,
            )
        )
    session.commit()

