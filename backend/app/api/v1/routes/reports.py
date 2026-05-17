from typing import Optional
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session

from app.api.deps.auth import require_roles
from app.db.deps import get_db
from app.schemas.auth import UserResponse
from app.schemas.reports import (
    LeadDashboardResponse,
    PerformanceDashboardResponse,
    ProjectControlDashboardResponse,
    SalesDashboardResponse,
)
from app.services.reports_service import (
    export_dataset_csv,
    get_lead_dashboard,
    get_performance_dashboard,
    get_project_control_dashboard,
    get_sales_dashboard,
)


router = APIRouter(prefix="/reports")


@router.get("/sales-dashboard", response_model=SalesDashboardResponse)
def sales_dashboard(
    date_from: Optional[date ] = Query(default=None),
    date_to: Optional[date ] = Query(default=None),
    owner_user_id: Optional[str ] = Query(default=None),
    team_id: Optional[str ] = Query(default=None),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> SalesDashboardResponse:
    try:
        return get_sales_dashboard(
            db,
            date_from=date_from,
            date_to=date_to,
            owner_user_id=owner_user_id,
            team_id=team_id,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Reporting tables are missing. Run sample-data import first.",
        ) from exc


@router.get("/lead-dashboard", response_model=LeadDashboardResponse)
def lead_dashboard(
    date_from: Optional[date ] = Query(default=None),
    date_to: Optional[date ] = Query(default=None),
    owner_user_id: Optional[str ] = Query(default=None),
    team_id: Optional[str ] = Query(default=None),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> LeadDashboardResponse:
    try:
        return get_lead_dashboard(
            db,
            date_from=date_from,
            date_to=date_to,
            owner_user_id=owner_user_id,
            team_id=team_id,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Reporting tables are missing. Run sample-data import first.",
        ) from exc


@router.get("/performance-dashboard", response_model=PerformanceDashboardResponse)
def performance_dashboard(
    date_from: Optional[date ] = Query(default=None),
    date_to: Optional[date ] = Query(default=None),
    owner_user_id: Optional[str ] = Query(default=None),
    team_id: Optional[str ] = Query(default=None),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> PerformanceDashboardResponse:
    try:
        return get_performance_dashboard(
            db,
            date_from=date_from,
            date_to=date_to,
            owner_user_id=owner_user_id,
            team_id=team_id,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Reporting tables are missing. Run sample-data import first.",
        ) from exc


@router.get("/project-control-dashboard", response_model=ProjectControlDashboardResponse)
def project_control_dashboard(
    date_from: Optional[date ] = Query(default=None),
    date_to: Optional[date ] = Query(default=None),
    owner_user_id: Optional[str ] = Query(default=None),
    team_id: Optional[str ] = Query(default=None),
    _: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> ProjectControlDashboardResponse:
    try:
        return get_project_control_dashboard(
            db,
            date_from=date_from,
            date_to=date_to,
            owner_user_id=owner_user_id,
            team_id=team_id,
        )
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Reporting tables are missing. Run sample-data import first.",
        ) from exc


@router.get("/export/{dataset}")
def export_report_csv(
    dataset: str,
    date_from: Optional[date ] = Query(default=None),
    date_to: Optional[date ] = Query(default=None),
    owner_user_id: Optional[str ] = Query(default=None),
    team_id: Optional[str ] = Query(default=None),
    status_filter: Optional[str ] = Query(default=None, alias="status"),
    stage: Optional[str ] = Query(default=None),
    source: Optional[str ] = Query(default=None),
    current_user: UserResponse = Depends(require_roles("admin", "manager", "viewer")),
    db: Session = Depends(get_db),
) -> Response:
    try:
        csv_content = export_dataset_csv(
            db,
            dataset=dataset,
            date_from=date_from,
            date_to=date_to,
            owner_user_id=owner_user_id,
            team_id=team_id,
            status=status_filter,
            stage=stage,
            source=source,
            role=current_user.role,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except ProgrammingError as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Reporting tables are missing. Run sample-data import first.",
        ) from exc

    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{dataset}_report.csv"'},
    )
