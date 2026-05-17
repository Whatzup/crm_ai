from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.audit import AuditLogResponse
from app.schemas.auth import UserResponse
from app.services.audit_service import list_audit_logs

router = APIRouter(prefix="/audit-logs")


@router.get("", response_model=list[AuditLogResponse])
def get_audit_logs(
    entity_type: Optional[str ] = Query(default=None),
    entity_id: Optional[str ] = Query(default=None),
    changed_by: Optional[str ] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> list[AuditLogResponse]:
    rows = list_audit_logs(
        db,
        entity_type=entity_type,
        entity_id=entity_id,
        changed_by=changed_by,
        limit=limit,
        offset=offset,
    )
    return [AuditLogResponse.model_validate(row, from_attributes=True) for row in rows]
