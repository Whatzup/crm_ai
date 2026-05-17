from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class StageMetric(BaseModel):
    stage: str
    count: int
    total_value_usd: Decimal


class OwnerPipelineMetric(BaseModel):
    owner_user_id: str
    count: int
    total_value_usd: Decimal


class SalesDashboardResponse(BaseModel):
    total_opportunities: int
    total_pipeline_value_usd: Decimal
    by_stage: list[StageMetric]
    by_owner: list[OwnerPipelineMetric]
    generated_on: date


class LeadSourceMetric(BaseModel):
    source: str
    count: int


class LeadStatusMetric(BaseModel):
    status: str
    count: int


class LeadDashboardResponse(BaseModel):
    total_leads: int
    converted_leads: int
    conversion_rate_pct: float
    by_source: list[LeadSourceMetric]
    by_status: list[LeadStatusMetric]
    generated_on: date


class OwnerPerformanceMetric(BaseModel):
    owner_user_id: str
    open_opportunities: int
    won_opportunities: int
    lost_opportunities: int
    win_rate_pct: float
    total_tasks: int
    completed_tasks: int
    task_completion_rate_pct: float


class PerformanceDashboardResponse(BaseModel):
    owner_metrics: list[OwnerPerformanceMetric]
    generated_on: date


class ProjectStatusMetric(BaseModel):
    status: str
    count: int


class ProjectRiskMetric(BaseModel):
    risk_status: str
    count: int


class ProjectVarianceItem(BaseModel):
    project_id: str
    project_name: str
    budget_usd: Decimal
    cost_to_date_usd: Decimal
    variance_pct: float
    variance_flag: str


class VendorRiskConcentrationItem(BaseModel):
    vendor_id: str
    display_name: str
    risk_tier: str
    active_contract_count: int
    total_contract_value_usd: Decimal


class ContractRenewalRunway(BaseModel):
    expiring_in_30_days: int
    expiring_in_60_days: int
    expiring_in_90_days: int


class ProjectControlDashboardResponse(BaseModel):
    generated_on: date
    data_as_of: date
    by_project_status: list[ProjectStatusMetric]
    by_project_risk: list[ProjectRiskMetric]
    top_variance_projects: list[ProjectVarianceItem]
    renewal_runway: ContractRenewalRunway
    vendor_risk_concentration: list[VendorRiskConcentrationItem]
