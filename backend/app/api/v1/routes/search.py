from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.search import GlobalSearchResponse
from app.services.search_service import global_search


router = APIRouter(prefix="/search")


@router.get("/global", response_model=GlobalSearchResponse)
def search_global(
    query: str = Query(min_length=2),
    per_entity_limit: int = Query(default=5, ge=1, le=25),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> GlobalSearchResponse:
    try:
        return global_search(db, query=query, per_entity_limit=per_entity_limit)
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Search tables are missing. Run sample-data import first.",
        ) from exc
