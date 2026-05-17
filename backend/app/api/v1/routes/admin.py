from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.user_management import (
    CreateUserRequest,
    UpdateUserRoleRequest,
    UpdateUserStatusRequest,
    UserAdminResponse,
)
from app.services.user_service import (
    create_user,
    get_user_by_email,
    get_user_by_id,
    list_users,
    update_user_role,
    update_user_status,
)


router = APIRouter(prefix="/admin")


@router.get("/ping")
def admin_ping(current_user: UserResponse = Depends(require_roles("admin"))) -> dict[str, str]:
    return {"message": f"Welcome admin user {current_user.username}"}


@router.get("/users", response_model=list[UserAdminResponse])
def admin_list_users(
    include_inactive: bool = Query(default=False),
    current_user: UserResponse = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[UserAdminResponse]:
    users = list_users(db, include_inactive=include_inactive)
    # Ensure the currently authenticated admin is visible in the grid even if
    # filter/state mismatches happen in client or data edge cases.
    if not any(user.email == current_user.username for user in users):
        self_user = get_user_by_email(db, current_user.username)
        if self_user is not None:
            users.append(self_user)
    return [UserAdminResponse.model_validate(user, from_attributes=True) for user in users]


@router.post("/users", response_model=UserAdminResponse, status_code=status.HTTP_201_CREATED)
def admin_create_user(
    payload: CreateUserRequest,
    _: UserResponse = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserAdminResponse:
    existing = get_user_by_email(db, payload.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already exists")
    user = create_user(db, payload)
    return UserAdminResponse.model_validate(user, from_attributes=True)


@router.patch("/users/{user_id}/role", response_model=UserAdminResponse)
def admin_update_user_role(
    user_id: int,
    payload: UpdateUserRoleRequest,
    current_user: UserResponse = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserAdminResponse:
    user = get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if current_user.username == user.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot change your own role",
        )
    updated_user = update_user_role(db, user, payload.role)
    return UserAdminResponse.model_validate(updated_user, from_attributes=True)


@router.patch("/users/{user_id}/status", response_model=UserAdminResponse)
def admin_update_user_status(
    user_id: int,
    payload: UpdateUserStatusRequest,
    current_user: UserResponse = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserAdminResponse:
    user = get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if current_user.username == user.email and not payload.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account",
        )
    updated_user = update_user_status(db, user, payload.is_active)
    return UserAdminResponse.model_validate(updated_user, from_attributes=True)

