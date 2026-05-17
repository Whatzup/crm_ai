from typing import Optional
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog


def _to_string(value) -> Optional[str ]:
    if value is None:
        return None
    return str(value)


def log_field_change(
    db: Session,
    *,
    entity_type: str,
    entity_id: str,
    field_name: str,
    old_value,
    new_value,
    changed_by: str,
) -> None:
    if old_value == new_value:
        return
    db.add(
        AuditLog(
            entity_type=entity_type,
            entity_id=entity_id,
            field_name=field_name,
            old_value=_to_string(old_value),
            new_value=_to_string(new_value),
            changed_by=changed_by,
        )
    )


def list_audit_logs(
    db: Session,
    *,
    entity_type: Optional[str ] = None,
    entity_id: Optional[str ] = None,
    changed_by: Optional[str ] = None,
    limit: int = 100,
    offset: int = 0,
) -> list[AuditLog]:
    statement = select(AuditLog).order_by(AuditLog.changed_at.desc(), AuditLog.id.desc())
    if entity_type:
        statement = statement.where(AuditLog.entity_type == entity_type)
    if entity_id:
        statement = statement.where(AuditLog.entity_id == entity_id)
    if changed_by:
        statement = statement.where(AuditLog.changed_by == changed_by)
    statement = statement.limit(limit).offset(offset)
    return list(db.scalars(statement).all())
