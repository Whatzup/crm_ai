from typing import Optional
from datetime import datetime

from pydantic import BaseModel


class AuditLogResponse(BaseModel):
    id: int
    entity_type: str
    entity_id: str
    field_name: str
    old_value: Optional[str ]
    new_value: Optional[str ]
    changed_by: str
    changed_at: datetime
