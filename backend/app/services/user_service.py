from typing import Optional
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.models.user import User
from app.schemas.user_management import CreateUserRequest


def list_users(db: Session, include_inactive: bool = False) -> list[User]:
    query = select(User).order_by(User.id.asc())
    if not include_inactive:
        query = query.where(User.is_active.is_(True))
    return list(db.scalars(query).all())


def create_user(db: Session, payload: CreateUserRequest) -> User:
    new_user = User(
        email=payload.email.lower(),
        hashed_password=hash_password(payload.password),
        role=payload.role,
        is_active=payload.is_active,
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


def get_user_by_email(db: Session, email: str) -> Optional[User ]:
    return db.scalar(select(User).where(User.email == email.lower()))


def get_user_by_id(db: Session, user_id: int) -> Optional[User ]:
    return db.scalar(select(User).where(User.id == user_id))


def update_user_role(db: Session, user: User, role: str) -> User:
    user.role = role
    db.commit()
    db.refresh(user)
    return user


def update_user_status(db: Session, user: User, is_active: bool) -> User:
    user.is_active = is_active
    db.commit()
    db.refresh(user)
    return user

