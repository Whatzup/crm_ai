from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.bulk import BulkUpdateRequest, BulkUpdateResponse, BulkUpdateResultItem
from app.schemas.leads import UpdateLeadRequest
from app.schemas.opportunities import UpdateOpportunityRequest
from app.schemas.tasks import UpdateTaskRequest
from app.services.leads_service import get_lead, update_lead
from app.services.opportunities_service import get_opportunity, update_opportunity
from app.services.tasks_service import get_task, update_task

router = APIRouter(prefix="/bulk")


def _validate_loss_reason_for_lost(status_value: Optional[str ], loss_reason: Optional[str ]) -> None:
    if status_value != "lost":
        return
    if loss_reason is None or not loss_reason.strip():
        raise ValueError("loss_reason is required when status is lost")


@router.post("/update", response_model=BulkUpdateResponse)
def bulk_update_records(
    payload: BulkUpdateRequest,
    current_user: UserResponse = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
) -> BulkUpdateResponse:
    if not any(
        [
            payload.status is not None,
            payload.owner_user_id is not None,
            payload.stage is not None,
            payload.loss_reason is not None,
        ]
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one update field is required",
        )

    results: list[BulkUpdateResultItem] = []
    updated_count = 0
    failed_count = 0

    for record_id in payload.record_ids:
        try:
            if payload.entity_type == "lead":
                row = get_lead(db, record_id)
                if not row:
                    raise ValueError("Lead not found")
                update_lead(
                    db,
                    row,
                    UpdateLeadRequest(status=payload.status, owner_user_id=payload.owner_user_id),
                    changed_by=current_user.username,
                )
            elif payload.entity_type == "opportunity":
                row = get_opportunity(db, record_id)
                if not row:
                    raise ValueError("Opportunity not found")
                resolved_status = payload.status if payload.status is not None else row.status
                resolved_loss_reason = payload.loss_reason if payload.loss_reason is not None else row.loss_reason
                _validate_loss_reason_for_lost(resolved_status, resolved_loss_reason)
                update_opportunity(
                    db,
                    row,
                    UpdateOpportunityRequest(
                        status=payload.status,
                        owner_user_id=payload.owner_user_id,
                        stage=payload.stage,
                        loss_reason=payload.loss_reason,
                    ),
                    changed_by=current_user.username,
                )
            else:
                row = get_task(db, record_id)
                if not row:
                    raise ValueError("Task not found")
                update_task(
                    db,
                    row,
                    UpdateTaskRequest(status=payload.status, owner_user_id=payload.owner_user_id),
                    changed_by=current_user.username,
                )
            results.append(BulkUpdateResultItem(record_id=record_id, success=True, message="updated"))
            updated_count += 1
        except ValueError as exc:
            results.append(BulkUpdateResultItem(record_id=record_id, success=False, message=str(exc)))
            failed_count += 1

    return BulkUpdateResponse(
        entity_type=payload.entity_type,
        updated_count=updated_count,
        failed_count=failed_count,
        results=results,
    )
