from fastapi import APIRouter

from app.api.v1.routes.assignments import router as assignments_router
from app.api.v1.routes.admin import router as admin_router
from app.api.v1.routes.accounts import router as accounts_router
from app.api.v1.routes.audit_logs import router as audit_logs_router
from app.api.v1.routes.bulk_actions import router as bulk_actions_router
from app.api.v1.routes.auth import router as auth_router
from app.api.v1.routes.contacts import router as contacts_router
from app.api.v1.routes.contracts import router as contracts_router
from app.api.v1.routes.cost_lines import router as cost_lines_router
from app.api.v1.routes.health import router as health_router
from app.api.v1.routes.leads import router as leads_router
from app.api.v1.routes.opportunities import router as opportunities_router
from app.api.v1.routes.projects import router as projects_router
from app.api.v1.routes.reports import router as reports_router
from app.api.v1.routes.saved_views import router as saved_views_router
from app.api.v1.routes.search import router as search_router
from app.api.v1.routes.tasks import router as tasks_router
from app.api.v1.routes.teams import router as teams_router
from app.api.v1.routes.vendors import router as vendors_router


api_v1_router = APIRouter()
api_v1_router.include_router(health_router, tags=["health"])
api_v1_router.include_router(auth_router, tags=["auth"])
api_v1_router.include_router(admin_router, tags=["admin"])
api_v1_router.include_router(audit_logs_router, tags=["audit-logs"])
api_v1_router.include_router(bulk_actions_router, tags=["bulk"])
api_v1_router.include_router(assignments_router, tags=["assignments"])
api_v1_router.include_router(accounts_router, tags=["accounts"])
api_v1_router.include_router(contacts_router, tags=["contacts"])
api_v1_router.include_router(contracts_router, tags=["contracts"])
api_v1_router.include_router(cost_lines_router, tags=["cost-lines"])
api_v1_router.include_router(leads_router, tags=["leads"])
api_v1_router.include_router(opportunities_router, tags=["opportunities"])
api_v1_router.include_router(projects_router, tags=["projects"])
api_v1_router.include_router(reports_router, tags=["reports"])
api_v1_router.include_router(saved_views_router, tags=["saved-views"])
api_v1_router.include_router(search_router, tags=["search"])
api_v1_router.include_router(tasks_router, tags=["tasks"])
api_v1_router.include_router(teams_router, tags=["teams"])
api_v1_router.include_router(vendors_router, tags=["vendors"])

