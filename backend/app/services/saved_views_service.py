from typing import Optional, Union
import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.saved_view import SavedView


def list_saved_views(db: Session, owner_username: str, module: Optional[str ] = None) -> list[SavedView]:
    statement = (
        select(SavedView)
        .where(SavedView.owner_username == owner_username)
        .order_by(SavedView.updated_at.desc(), SavedView.id.desc())
    )
    if module:
        statement = statement.where(SavedView.module == module)
    return list(db.scalars(statement).all())


def get_saved_view(db: Session, view_id: int) -> Optional[SavedView ]:
    return db.get(SavedView, view_id)


def create_saved_view(
    db: Session,
    *,
    name: str,
    module: str,
    owner_username: str,
    filters: dict[str, Union[str, int, float, bool, None]],
) -> SavedView:
    view = SavedView(
        name=name,
        module=module,
        owner_username=owner_username,
        filters_json=json.dumps(filters),
    )
    db.add(view)
    db.commit()
    db.refresh(view)
    return view


def update_saved_view(
    db: Session,
    view: SavedView,
    *,
    name: Optional[str ] = None,
    filters: Optional[dict[str, Union[str, int, float, bool, None]]] = None,
) -> SavedView:
    if name is not None:
        view.name = name
    if filters is not None:
        view.filters_json = json.dumps(filters)
    db.add(view)
    db.commit()
    db.refresh(view)
    return view


def delete_saved_view(db: Session, view: SavedView) -> None:
    db.delete(view)
    db.commit()
