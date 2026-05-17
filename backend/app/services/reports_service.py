from typing import Optional, Union
import csv
from datetime import date, timedelta
from decimal import Decimal
from io import StringIO

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.contract import Contract
from app.models.lead import Lead
from app.models.opportunity import Opportunity
from app.models.project import Project
from app.models.task import Task
from app.models.team import Team
from app.models.vendor import Vendor
from app.schemas.reports import (
    ContractRenewalRunway,
    LeadDashboardResponse,
    LeadSourceMetric,
    LeadStatusMetric,
    OwnerPerformanceMetric,
    OwnerPipelineMetric,
    PerformanceDashboardResponse,
    ProjectControlDashboardResponse,
    ProjectRiskMetric,
    ProjectStatusMetric,
    ProjectVarianceItem,
    SalesDashboardResponse,
    StageMetric,
    VendorRiskConcentrationItem,
)


def _apply_date_range(statement, column, date_from: Optional[date ], date_to: Optional[date ]):
    if date_from:
        statement = statement.where(column >= date_from)
    if date_to:
        statement = statement.where(column <= date_to)
    return statement


def _resolve_team_owner(db: Session, team_id: Optional[str ]) -> Optional[str ]:
    if not team_id:
        return None
    team = db.get(Team, team_id)
    if not team:
        return "__no_match__"
    return team.lead_user_id


def get_sales_dashboard(
    db: Session,
    date_from: Optional[date ] = None,
    date_to: Optional[date ] = None,
    owner_user_id: Optional[str ] = None,
    team_id: Optional[str ] = None,
) -> SalesDashboardResponse:
    resolved_owner = owner_user_id or _resolve_team_owner(db, team_id)
    conditions = []
    if date_from:
        conditions.append(Opportunity.created_at >= date_from)
    if date_to:
        conditions.append(Opportunity.created_at <= date_to)
    if resolved_owner:
        conditions.append(Opportunity.owner_user_id == resolved_owner)

    stage_rows = db.execute(
        select(
            Opportunity.stage.label("stage"),
            func.count().label("count"),
            func.coalesce(func.sum(Opportunity.value_usd), 0).label("total_value_usd"),
        )
        .where(*conditions)
        .group_by(Opportunity.stage)
        .order_by(Opportunity.stage.asc())
    ).all()
    owner_rows = db.execute(
        select(
            Opportunity.owner_user_id.label("owner_user_id"),
            func.count().label("count"),
            func.coalesce(func.sum(Opportunity.value_usd), 0).label("total_value_usd"),
        )
        .where(*conditions)
        .group_by(Opportunity.owner_user_id)
        .order_by(Opportunity.owner_user_id.asc())
    ).all()

    totals = db.execute(
        select(
            func.count().label("total_opportunities"),
            func.coalesce(func.sum(Opportunity.value_usd), 0).label("total_pipeline_value_usd"),
        ).where(*conditions)
    ).one()

    return SalesDashboardResponse(
        total_opportunities=int(totals.total_opportunities or 0),
        total_pipeline_value_usd=Decimal(totals.total_pipeline_value_usd or 0),
        by_stage=[
            StageMetric(
                stage=str(row.stage),
                count=int(row.count or 0),
                total_value_usd=Decimal(row.total_value_usd or 0),
            )
            for row in stage_rows
        ],
        by_owner=[
            OwnerPipelineMetric(
                owner_user_id=str(row.owner_user_id),
                count=int(row.count or 0),
                total_value_usd=Decimal(row.total_value_usd or 0),
            )
            for row in owner_rows
        ],
        generated_on=date.today(),
    )


def get_lead_dashboard(
    db: Session,
    date_from: Optional[date ] = None,
    date_to: Optional[date ] = None,
    owner_user_id: Optional[str ] = None,
    team_id: Optional[str ] = None,
) -> LeadDashboardResponse:
    resolved_owner = owner_user_id or _resolve_team_owner(db, team_id)
    conditions = []
    if date_from:
        conditions.append(Lead.created_at >= date_from)
    if date_to:
        conditions.append(Lead.created_at <= date_to)
    if resolved_owner:
        conditions.append(Lead.owner_user_id == resolved_owner)

    source_rows = db.execute(
        select(Lead.source.label("source"), func.count().label("count"))
        .where(*conditions)
        .group_by(Lead.source)
        .order_by(Lead.source.asc())
    ).all()
    status_rows = db.execute(
        select(Lead.status.label("status"), func.count().label("count"))
        .where(*conditions)
        .group_by(Lead.status)
        .order_by(Lead.status.asc())
    ).all()
    totals = db.execute(
        select(
            func.count().label("total_leads"),
            func.count().filter(Lead.status == "converted").label("converted_leads"),
        ).where(*conditions)
    ).one()

    total_leads = int(totals.total_leads or 0)
    converted_leads = int(totals.converted_leads or 0)
    conversion_rate = round((converted_leads / total_leads) * 100, 2) if total_leads else 0.0

    return LeadDashboardResponse(
        total_leads=total_leads,
        converted_leads=converted_leads,
        conversion_rate_pct=conversion_rate,
        by_source=[LeadSourceMetric(source=str(row.source), count=int(row.count or 0)) for row in source_rows],
        by_status=[LeadStatusMetric(status=str(row.status), count=int(row.count or 0)) for row in status_rows],
        generated_on=date.today(),
    )


def get_performance_dashboard(
    db: Session,
    date_from: Optional[date ] = None,
    date_to: Optional[date ] = None,
    owner_user_id: Optional[str ] = None,
    team_id: Optional[str ] = None,
) -> PerformanceDashboardResponse:
    resolved_owner = owner_user_id or _resolve_team_owner(db, team_id)
    opp_statement = select(Opportunity)
    opp_statement = _apply_date_range(opp_statement, Opportunity.created_at, date_from, date_to)
    if resolved_owner:
        opp_statement = opp_statement.where(Opportunity.owner_user_id == resolved_owner)
    opp_rows = db.scalars(opp_statement).all()

    task_statement = select(Task)
    task_statement = _apply_date_range(task_statement, Task.created_at, date_from, date_to)
    if resolved_owner:
        task_statement = task_statement.where(Task.owner_user_id == resolved_owner)
    task_rows = db.scalars(task_statement).all()

    metrics: dict[str, dict[str, int]] = {}
    for opportunity in opp_rows:
        owner = opportunity.owner_user_id
        owner_metrics = metrics.setdefault(
            owner,
            {
                "open_opportunities": 0,
                "won_opportunities": 0,
                "lost_opportunities": 0,
                "total_tasks": 0,
                "completed_tasks": 0,
            },
        )
        if opportunity.status == "won":
            owner_metrics["won_opportunities"] += 1
        elif opportunity.status == "lost":
            owner_metrics["lost_opportunities"] += 1
        else:
            owner_metrics["open_opportunities"] += 1
    for task in task_rows:
        owner = task.owner_user_id
        owner_metrics = metrics.setdefault(
            owner,
            {
                "open_opportunities": 0,
                "won_opportunities": 0,
                "lost_opportunities": 0,
                "total_tasks": 0,
                "completed_tasks": 0,
            },
        )
        owner_metrics["total_tasks"] += 1
        if task.status == "completed":
            owner_metrics["completed_tasks"] += 1

    owner_metrics_list: list[OwnerPerformanceMetric] = []
    for owner, value in sorted(metrics.items(), key=lambda item: item[0]):
        closed_count = value["won_opportunities"] + value["lost_opportunities"]
        win_rate = round((value["won_opportunities"] / closed_count) * 100, 2) if closed_count else 0.0
        completion_rate = (
            round((value["completed_tasks"] / value["total_tasks"]) * 100, 2)
            if value["total_tasks"]
            else 0.0
        )
        owner_metrics_list.append(
            OwnerPerformanceMetric(
                owner_user_id=owner,
                open_opportunities=value["open_opportunities"],
                won_opportunities=value["won_opportunities"],
                lost_opportunities=value["lost_opportunities"],
                win_rate_pct=win_rate,
                total_tasks=value["total_tasks"],
                completed_tasks=value["completed_tasks"],
                task_completion_rate_pct=completion_rate,
            )
        )

    return PerformanceDashboardResponse(owner_metrics=owner_metrics_list, generated_on=date.today())


def get_project_control_dashboard(
    db: Session,
    date_from: Optional[date ] = None,
    date_to: Optional[date ] = None,
    owner_user_id: Optional[str ] = None,
    team_id: Optional[str ] = None,
) -> ProjectControlDashboardResponse:
    resolved_owner = owner_user_id or _resolve_team_owner(db, team_id)
    project_statement = select(Project)
    project_statement = _apply_date_range(project_statement, Project.start_date, date_from, date_to)
    if resolved_owner:
        project_statement = project_statement.where(Project.owner_user_id == resolved_owner)
    projects = list(db.scalars(project_statement).all())

    by_status: dict[str, int] = {}
    by_risk: dict[str, int] = {}
    variance_rows: list[ProjectVarianceItem] = []

    for project in projects:
        by_status[project.status] = by_status.get(project.status, 0) + 1
        by_risk[project.risk_status] = by_risk.get(project.risk_status, 0) + 1
        budget = Decimal(project.budget_usd or 0)
        cost_to_date = Decimal(project.cost_to_date_usd or 0)
        variance_pct = 0.0 if budget == 0 else round(float(((cost_to_date - budget) / budget) * 100), 2)
        if variance_pct >= 20:
            flag = "red"
        elif variance_pct >= 10:
            flag = "amber"
        else:
            flag = "green"
        variance_rows.append(
            ProjectVarianceItem(
                project_id=project.project_id,
                project_name=project.project_name,
                budget_usd=budget,
                cost_to_date_usd=cost_to_date,
                variance_pct=variance_pct,
                variance_flag=flag,
            )
        )

    contract_statement = select(Contract)
    if date_from:
        contract_statement = contract_statement.where(Contract.end_date >= date_from)
    if date_to:
        contract_statement = contract_statement.where(Contract.end_date <= date_to)
    contracts = list(db.scalars(contract_statement).all())
    today = date.today()

    expiring_30 = sum(1 for c in contracts if c.end_date and today <= c.end_date <= today + timedelta(days=30))
    expiring_60 = sum(1 for c in contracts if c.end_date and today <= c.end_date <= today + timedelta(days=60))
    expiring_90 = sum(1 for c in contracts if c.end_date and today <= c.end_date <= today + timedelta(days=90))

    vendor_map = {vendor.vendor_id: vendor for vendor in db.scalars(select(Vendor)).all()}
    vendor_rollup: dict[str, Union[dict[str, Decimal, int, str]]] = {}
    for contract in contracts:
        vendor = vendor_map.get(contract.vendor_id)
        if not vendor:
            continue
        existing = vendor_rollup.setdefault(
            vendor.vendor_id,
            {
                "display_name": vendor.display_name,
                "risk_tier": vendor.risk_tier,
                "active_contract_count": 0,
                "total_contract_value_usd": Decimal(0),
            },
        )
        if contract.status == "active":
            existing["active_contract_count"] = int(existing["active_contract_count"]) + 1
        existing["total_contract_value_usd"] = Decimal(existing["total_contract_value_usd"]) + Decimal(
            contract.total_contract_value or 0
        )

    return ProjectControlDashboardResponse(
        generated_on=today,
        data_as_of=today,
        by_project_status=[
            ProjectStatusMetric(status=status_name, count=count)
            for status_name, count in sorted(by_status.items(), key=lambda item: item[0])
        ],
        by_project_risk=[
            ProjectRiskMetric(risk_status=risk_name, count=count)
            for risk_name, count in sorted(by_risk.items(), key=lambda item: item[0])
        ],
        top_variance_projects=sorted(variance_rows, key=lambda row: row.variance_pct, reverse=True)[:10],
        renewal_runway=ContractRenewalRunway(
            expiring_in_30_days=expiring_30,
            expiring_in_60_days=expiring_60,
            expiring_in_90_days=expiring_90,
        ),
        vendor_risk_concentration=[
            VendorRiskConcentrationItem(
                vendor_id=vendor_id,
                display_name=str(data["display_name"]),
                risk_tier=str(data["risk_tier"]),
                active_contract_count=int(data["active_contract_count"]),
                total_contract_value_usd=Decimal(data["total_contract_value_usd"]),
            )
            for vendor_id, data in sorted(
                vendor_rollup.items(),
                key=lambda item: Decimal(item[1]["total_contract_value_usd"]),
                reverse=True,
            )[:10]
        ],
    )


def export_dataset_csv(
    db: Session,
    dataset: str,
    *,
    date_from: Optional[date ] = None,
    date_to: Optional[date ] = None,
    owner_user_id: Optional[str ] = None,
    status: Optional[str ] = None,
    stage: Optional[str ] = None,
    source: Optional[str ] = None,
    role: str = "viewer",
    team_id: Optional[str ] = None,
) -> str:
    resolved_owner = owner_user_id or _resolve_team_owner(db, team_id)
    if dataset == "opportunities":
        statement = select(Opportunity)
        statement = _apply_date_range(statement, Opportunity.created_at, date_from, date_to)
        if resolved_owner:
            statement = statement.where(Opportunity.owner_user_id == resolved_owner)
        if status:
            statement = statement.where(Opportunity.status == status)
        if stage:
            statement = statement.where(Opportunity.stage == stage)
        rows = list(db.scalars(statement).all())
        fields = [
            "opportunity_id",
            "opportunity_name",
            "account_id",
            "primary_contact_id",
            "owner_user_id",
            "stage",
            "status",
            "value_usd",
            "probability",
            "expected_close_date",
            "close_date",
            "created_at",
        ]
        if role == "viewer":
            fields = [field for field in fields if field != "owner_user_id"]
    elif dataset == "leads":
        statement = select(Lead)
        statement = _apply_date_range(statement, Lead.created_at, date_from, date_to)
        if resolved_owner:
            statement = statement.where(Lead.owner_user_id == resolved_owner)
        if status:
            statement = statement.where(Lead.status == status)
        if source:
            statement = statement.where(Lead.source == source)
        rows = list(db.scalars(statement).all())
        fields = [
            "lead_id",
            "lead_name",
            "company_name",
            "email",
            "phone",
            "source",
            "status",
            "score",
            "owner_user_id",
            "account_id",
            "converted_contact_id",
            "created_at",
            "converted_at",
        ]
        if role == "viewer":
            fields = [field for field in fields if field not in {"email", "phone", "owner_user_id"}]
    elif dataset == "tasks":
        statement = select(Task)
        statement = _apply_date_range(statement, Task.created_at, date_from, date_to)
        if resolved_owner:
            statement = statement.where(Task.owner_user_id == resolved_owner)
        if status:
            statement = statement.where(Task.status == status)
        rows = list(db.scalars(statement).all())
        fields = [
            "task_id",
            "title",
            "linked_entity_type",
            "linked_entity_id",
            "owner_user_id",
            "priority",
            "status",
            "due_date",
            "completed_at",
            "created_at",
        ]
        if role == "viewer":
            fields = [field for field in fields if field != "owner_user_id"]
    else:
        raise ValueError("Unsupported dataset. Use opportunities, leads, or tasks.")

    output = StringIO()
    writer = csv.DictWriter(output, fieldnames=fields)
    writer.writeheader()
    for row in rows:
        writer.writerow({field: getattr(row, field) for field in fields})
    return output.getvalue()
