from typing import Optional
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import verify_password
from app.models.user import User


def authenticate_user(db: Session, username: str, password: str) -> Optional[User ]:
    user = db.scalar(select(User).where(User.email == username))
    if not user or not user.is_active:
        return None
    if not verify_password(password, user.hashed_password):
        return None
    return user


def get_user(db: Session, username: str) -> Optional[User ]:
    return db.scalar(select(User).where(User.email == username, User.is_active.is_(True)))

