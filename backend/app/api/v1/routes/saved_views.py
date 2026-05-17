from typing import Optional
import json

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.saved_views import CreateSavedViewRequest, SavedViewResponse, UpdateSavedViewRequest
from app.services.saved_views_service import (
    create_saved_view,
    delete_saved_view,
    get_saved_view,
    list_saved_views,
    update_saved_view,
)

router = APIRouter(prefix="/saved-views")


def _to_response(view) -> SavedViewResponse:
    return SavedViewResponse(
        id=view.id,
        name=view.name,
        module=view.module,
        owner_username=view.owner_username,
        filters=json.loads(view.filters_json),
        created_at=view.created_at,
        updated_at=view.updated_at,
    )


@router.get("", response_model=list[SavedViewResponse])
def get_saved_views(
    module: Optional[str ] = Query(default=None),
    current_user: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[SavedViewResponse]:
    rows = list_saved_views(db, owner_username=current_user.username, module=module)
    return [_to_response(row) for row in rows]


@router.post("", response_model=SavedViewResponse, status_code=status.HTTP_201_CREATED)
def create_saved_view_record(
    payload: CreateSavedViewRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> SavedViewResponse:
    row = create_saved_view(
        db,
        name=payload.name,
        module=payload.module,
        owner_username=current_user.username,
        filters=payload.filters,
    )
    return _to_response(row)


@router.patch("/{view_id}", response_model=SavedViewResponse)
def update_saved_view_record(
    view_id: int,
    payload: UpdateSavedViewRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> SavedViewResponse:
    row = get_saved_view(db, view_id)
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved view not found")
    if row.owner_username != current_user.username:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot modify another user's saved view")
    updated = update_saved_view(db, row, name=payload.name, filters=payload.filters)
    return _to_response(updated)


@router.delete("/{view_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_view_record(
    view_id: int,
    current_user: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> None:
    row = get_saved_view(db, view_id)
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved view not found")
    if row.owner_username != current_user.username:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot delete another user's saved view")
    delete_saved_view(db, row)
