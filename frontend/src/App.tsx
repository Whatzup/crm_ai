import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";

import {
  Account,
  Assignment,
  AdminUser,
  AuditLog,
  AuthUser,
  BulkUpdateResponse,
  Contract,
  CostLine,
  GlobalSearchResponse,
  LeadDashboard,
  PerformanceDashboard,
  ProjectControlDashboard,
  SalesDashboard,
  Team,
  Vendor,
  createAccount,
  createAssignment,
  createAdminUser,
  createContract,
  createCostLine,
  createContact,
  createSavedView,
  Contact,
  createLead,
  convertLead,
  createOpportunity,
  createProject,
  createTask,
  createTeam,
  createVendor,
  downloadReportCsv,
  getCurrentUser,
  getLeadDashboard,
  getLiveHealth,
  getPerformanceDashboard,
  getProjectControlDashboard,
  getSalesDashboard,
  listAccounts,
  listAssignments,
  listAdminUsers,
  listAuditLogs,
  listContacts,
  listContracts,
  listCostLines,
  listLeads,
  listOpportunities,
  listProjects,
  listSavedViews,
  listTasks,
  listTeams,
  listVendors,
  Lead,
  login,
  Opportunity,
  Project,
  pingAdmin,
  searchGlobal,
  SavedView,
  Task,
  bulkUpdateRecords,
  deleteSavedView,
  updateContract,
  updateCostLine,
  updateAssignment,
  updateAccount,
  updateContact,
  updateLead,
  updateOpportunity,
  updateProject,
  updateTeam,
  updateTask,
  updateVendor,
  updateAdminUserRole,
  updateAdminUserStatus,
  updateSavedView
} from "./shared/api/client";

const TOKEN_KEY = "crm_access_token";
const ACCOUNT_STATUS_OPTIONS = ["active", "inactive"] as const;
const CONTACT_STATUS_OPTIONS = ["active", "inactive"] as const;
const LEAD_STATUS_OPTIONS = ["new", "working", "qualified", "disqualified", "converted"] as const;
const OPPORTUNITY_STATUS_OPTIONS = ["open", "won", "lost"] as const;
const OPPORTUNITY_STAGE_OPTIONS = [
  "discovery",
  "qualification",
  "proposal",
  "negotiation",
  "closed_won",
  "closed_lost"
] as const;
const TASK_STATUS_OPTIONS = ["open", "completed", "blocked"] as const;
const TASK_PRIORITY_OPTIONS = ["low", "medium", "high", "urgent"] as const;
const TASK_ENTITY_TYPE_OPTIONS = [
  "account",
  "contact",
  "lead",
  "opportunity",
  "project",
  "assignment",
  "contract",
  "cost_line"
] as const;
const INDUSTRY_OPTIONS = [
  "Technology",
  "Financial Services",
  "Healthcare",
  "Manufacturing",
  "Retail",
  "Telecom"
] as const;
const ACCOUNT_SEGMENT_OPTIONS = ["enterprise", "mid_market", "smb"] as const;
const REGION_OPTIONS = ["NA", "EMEA", "APAC", "LATAM", "US", "IN"] as const;
const COUNTRY_OPTIONS = ["US", "IN", "UK", "CA", "DE", "AU"] as const;
const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "INR", "CAD", "AUD"] as const;
const LEAD_SOURCE_OPTIONS = [
  "inbound_web",
  "referral",
  "outbound",
  "event",
  "partner",
  "campaign"
] as const;
const ASSIGNMENT_ROLE_OPTIONS = [
  "account_executive",
  "project_manager",
  "solution_architect",
  "developer",
  "qa",
  "analyst"
] as const;
const PROJECT_STATUS_OPTIONS = ["active", "on_hold", "completed"] as const;
const PROJECT_RISK_OPTIONS = ["green", "amber", "red"] as const;
const ASSIGNMENT_SUBJECT_TYPE_OPTIONS = ["employee", "contractor", "vendor"] as const;
const ASSIGNMENT_BILLABLE_OPTIONS = ["billable", "non_billable", "internal"] as const;
const ASSIGNMENT_STATUS_OPTIONS = ["active", "completed", "on_hold"] as const;
const CONTRACT_TYPE_OPTIONS = ["SOW", "MSA", "PO", "Amendment"] as const;
const CONTRACT_STATUS_OPTIONS = ["draft", "active", "expired"] as const;
const COST_TYPE_OPTIONS = ["vendor_labor", "software", "subcontractor", "expense"] as const;
const INVOICE_STATUS_OPTIONS = ["submitted", "approved", "rejected", "paid"] as const;
const VENDOR_TYPE_OPTIONS = [
  "implementation_partner",
  "software_provider",
  "staffing_partner",
  "consulting_partner"
] as const;
const VENDOR_STATUS_OPTIONS = ["active", "inactive"] as const;
const VENDOR_RISK_OPTIONS = ["low", "medium", "high", "critical"] as const;
const VENDOR_ONBOARDING_OPTIONS = ["pending", "in_progress", "completed", "blocked"] as const;
const TEAM_TYPE_OPTIONS = ["vendor_pod", "delivery", "pm", "qa", "support"] as const;
const TEAM_STATUS_OPTIONS = ["active", "inactive"] as const;

function formatCurrency(value: number): string {
  return value.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

type DistributionItem = { label: string; count: number };

function DistributionBox({
  title,
  rows,
  barColor,
  trackColor
}: {
  title: string;
  rows: DistributionItem[];
  barColor: string;
  trackColor: string;
}) {
  const maxCount = Math.max(1, ...rows.map((row) => row.count));
  return (
    <div
      style={{
        border: "1px solid rgba(255, 255, 255, 0.12)",
        borderRadius: "12px",
        padding: "0.7rem",
        background: "rgba(15, 23, 42, 0.35)"
      }}
    >
      <strong style={{ display: "block", marginBottom: "0.5rem" }}>{title}</strong>
      <div style={{ display: "grid", gap: "0.35rem" }}>
        {rows.length === 0 ? <span className="muted">No data available</span> : null}
        {rows.map((row) => (
          <div
            key={`${title}-${row.label}`}
            style={{ display: "grid", gridTemplateColumns: "120px minmax(0,1fr) 32px", gap: "0.5rem" }}
          >
            <span style={{ textTransform: "capitalize" }}>{row.label.replace("_", " ")}</span>
            <div style={{ background: trackColor, borderRadius: "999px", overflow: "hidden", height: "14px" }}>
              <div
                style={{
                  width: `${(row.count / maxCount) * 100}%`,
                  background: barColor,
                  height: "100%"
                }}
              />
            </div>
            <strong>{row.count}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

export function App() {
  const [status, setStatus] = useState("checking");
  const [username, setUsername] = useState("admin@crm.local");
  const [password, setPassword] = useState("admin123");
  const [token, setToken] = useState<string | null>(localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authMessage, setAuthMessage] = useState("");
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [globalSearchResults, setGlobalSearchResults] = useState<GlobalSearchResponse | null>(null);
  const [globalSearchMessage, setGlobalSearchMessage] = useState("");
  const [isGlobalSearching, setIsGlobalSearching] = useState(false);
  const [adminMessage, setAdminMessage] = useState("");
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [usersMessage, setUsersMessage] = useState("");
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [newEmail, setNewEmail] = useState("new.user@crm.local");
  const [newPassword, setNewPassword] = useState("welcome123");
  const [newRole, setNewRole] = useState("viewer");
  const [newIsActive, setNewIsActive] = useState(true);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [accountsMessage, setAccountsMessage] = useState("");
  const [accountsQuery, setAccountsQuery] = useState("");
  const [accountsStatus, setAccountsStatus] = useState("");
  const [isAccountsLoading, setIsAccountsLoading] = useState(false);
  const [newAccountId, setNewAccountId] = useState("a051");
  const [newAccountName, setNewAccountName] = useState("New Customer Co");
  const [newIndustry, setNewIndustry] = useState("Technology");
  const [newSegment, setNewSegment] = useState("mid_market");
  const [newOwnerUserId, setNewOwnerUserId] = useState("u003");
  const [newRegion, setNewRegion] = useState("APAC");
  const [newCountry, setNewCountry] = useState("IN");
  const [newAccountStatus, setNewAccountStatus] = useState("active");
  const [newAnnualRevenue, setNewAnnualRevenue] = useState("5000000");
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsMessage, setContactsMessage] = useState("");
  const [contactsQuery, setContactsQuery] = useState("");
  const [contactsStatus, setContactsStatus] = useState("");
  const [contactsAccountFilter, setContactsAccountFilter] = useState("");
  const [isContactsLoading, setIsContactsLoading] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [newContactId, setNewContactId] = useState("c111");
  const [newContactAccountId, setNewContactAccountId] = useState("a001");
  const [newContactFirstName, setNewContactFirstName] = useState("Test");
  const [newContactLastName, setNewContactLastName] = useState("Contact");
  const [newContactTitle, setNewContactTitle] = useState("Program Manager");
  const [newContactEmail, setNewContactEmail] = useState("test.contact@crmtool.local");
  const [newContactPhone, setNewContactPhone] = useState("+91-900009999");
  const [newContactOwnerUserId, setNewContactOwnerUserId] = useState("u003");
  const [newContactStatus, setNewContactStatus] = useState("active");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsMessage, setLeadsMessage] = useState("");
  const [leadsQuery, setLeadsQuery] = useState("");
  const [leadsStatus, setLeadsStatus] = useState("");
  const [leadsAccountFilter, setLeadsAccountFilter] = useState("");
  const [isLeadsLoading, setIsLeadsLoading] = useState(false);
  const [newLeadId, setNewLeadId] = useState("l021");
  const [newLeadName, setNewLeadName] = useState("Test Lead");
  const [newLeadCompanyName, setNewLeadCompanyName] = useState("Test Company");
  const [newLeadEmail, setNewLeadEmail] = useState("test.lead@crmtool.local");
  const [newLeadPhone, setNewLeadPhone] = useState("+91-901009999");
  const [newLeadSource, setNewLeadSource] = useState("inbound_web");
  const [newLeadStatus, setNewLeadStatus] = useState("new");
  const [newLeadScore, setNewLeadScore] = useState("60");
  const [newLeadOwnerUserId, setNewLeadOwnerUserId] = useState("u003");
  const [newLeadAccountId, setNewLeadAccountId] = useState("");
  const [newLeadConvertedContactId, setNewLeadConvertedContactId] = useState("");
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [opportunitiesMessage, setOpportunitiesMessage] = useState("");
  const [opportunitiesQuery, setOpportunitiesQuery] = useState("");
  const [opportunitiesStatus, setOpportunitiesStatus] = useState("");
  const [opportunitiesStage, setOpportunitiesStage] = useState("");
  const [opportunitiesAccountFilter, setOpportunitiesAccountFilter] = useState("");
  const [isOpportunitiesLoading, setIsOpportunitiesLoading] = useState(false);
  const [newOpportunityId, setNewOpportunityId] = useState("o026");
  const [newOpportunityName, setNewOpportunityName] = useState("Test Opportunity");
  const [newOpportunityAccountId, setNewOpportunityAccountId] = useState("a001");
  const [newOpportunityContactId, setNewOpportunityContactId] = useState("c001");
  const [newOpportunityOwnerUserId, setNewOpportunityOwnerUserId] = useState("u003");
  const [newOpportunityStage, setNewOpportunityStage] = useState("discovery");
  const [newOpportunityStatus, setNewOpportunityStatus] = useState("open");
  const [newOpportunityLossReason, setNewOpportunityLossReason] = useState("");
  const [newOpportunityValueUsd, setNewOpportunityValueUsd] = useState("100000");
  const [newOpportunityProbability, setNewOpportunityProbability] = useState("50");
  const [newOpportunityExpectedCloseDate, setNewOpportunityExpectedCloseDate] = useState("2026-06-30");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksMessage, setTasksMessage] = useState("");
  const [tasksQuery, setTasksQuery] = useState("");
  const [tasksStatus, setTasksStatus] = useState("");
  const [tasksPriority, setTasksPriority] = useState("");
  const [tasksEntityType, setTasksEntityType] = useState("");
  const [isTasksLoading, setIsTasksLoading] = useState(false);
  const [newTaskId, setNewTaskId] = useState("tsk039");
  const [newTaskTitle, setNewTaskTitle] = useState("New follow-up task");
  const [newTaskEntityType, setNewTaskEntityType] = useState("opportunity");
  const [newTaskEntityId, setNewTaskEntityId] = useState("o001");
  const [newTaskOwnerUserId, setNewTaskOwnerUserId] = useState("u003");
  const [newTaskPriority, setNewTaskPriority] = useState("medium");
  const [newTaskStatus, setNewTaskStatus] = useState("open");
  const [newTaskDueDate, setNewTaskDueDate] = useState("2026-06-30");
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsMessage, setProjectsMessage] = useState("");
  const [projectsQuery, setProjectsQuery] = useState("");
  const [projectsStatus, setProjectsStatus] = useState("");
  const [projectsRiskStatus, setProjectsRiskStatus] = useState("");
  const [isProjectsLoading, setIsProjectsLoading] = useState(false);
  const [newProjectId, setNewProjectId] = useState("p021");
  const [newProjectName, setNewProjectName] = useState("Test Project");
  const [newProjectProgramName, setNewProjectProgramName] = useState("Test Program");
  const [newProjectStatus, setNewProjectStatus] = useState("active");
  const [newProjectOwnerUserId, setNewProjectOwnerUserId] = useState("u008");
  const [newProjectSponsorUserId, setNewProjectSponsorUserId] = useState("u001");
  const [newProjectStartDate, setNewProjectStartDate] = useState("2026-06-01");
  const [newProjectTargetEndDate, setNewProjectTargetEndDate] = useState("2026-12-31");
  const [newProjectBudgetUsd, setNewProjectBudgetUsd] = useState("500000");
  const [newProjectCostToDateUsd, setNewProjectCostToDateUsd] = useState("0");
  const [newProjectReportingCurrency, setNewProjectReportingCurrency] = useState("USD");
  const [newProjectPrimaryVendorId, setNewProjectPrimaryVendorId] = useState("v001");
  const [newProjectRiskStatus, setNewProjectRiskStatus] = useState("amber");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [assignmentsMessage, setAssignmentsMessage] = useState("");
  const [assignmentsQuery, setAssignmentsQuery] = useState("");
  const [assignmentsStatus, setAssignmentsStatus] = useState("");
  const [assignmentsProjectIdFilter, setAssignmentsProjectIdFilter] = useState("");
  const [assignmentsSubjectTypeFilter, setAssignmentsSubjectTypeFilter] = useState("");
  const [isAssignmentsLoading, setIsAssignmentsLoading] = useState(false);
  const [newAssignmentId, setNewAssignmentId] = useState("as101");
  const [newAssignmentSubjectType, setNewAssignmentSubjectType] = useState("employee");
  const [newAssignmentSubjectId, setNewAssignmentSubjectId] = useState("u003");
  const [newAssignmentTeamId, setNewAssignmentTeamId] = useState("t001");
  const [newAssignmentProjectId, setNewAssignmentProjectId] = useState("p001");
  const [newAssignmentRoleOnProject, setNewAssignmentRoleOnProject] = useState("account_executive");
  const [newAssignmentAllocationPct, setNewAssignmentAllocationPct] = useState("50");
  const [newAssignmentStartDate, setNewAssignmentStartDate] = useState("2026-06-01");
  const [newAssignmentEndDate, setNewAssignmentEndDate] = useState("2026-12-31");
  const [newAssignmentVendorId, setNewAssignmentVendorId] = useState("");
  const [newAssignmentBillableClassification, setNewAssignmentBillableClassification] =
    useState("billable");
  const [newAssignmentStatus, setNewAssignmentStatus] = useState("active");
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [contractsMessage, setContractsMessage] = useState("");
  const [contractsQuery, setContractsQuery] = useState("");
  const [contractsStatus, setContractsStatus] = useState("");
  const [contractsVendorIdFilter, setContractsVendorIdFilter] = useState("");
  const [contractsProjectIdFilter, setContractsProjectIdFilter] = useState("");
  const [isContractsLoading, setIsContractsLoading] = useState(false);
  const [newContractId, setNewContractId] = useState("ct021");
  const [newContractVendorId, setNewContractVendorId] = useState("v001");
  const [newContractProjectId, setNewContractProjectId] = useState("p001");
  const [newContractType, setNewContractType] = useState("SOW");
  const [newContractCurrency, setNewContractCurrency] = useState("USD");
  const [newContractTotalValue, setNewContractTotalValue] = useState("100000");
  const [newContractStartDate, setNewContractStartDate] = useState("2026-06-01");
  const [newContractEndDate, setNewContractEndDate] = useState("2026-12-31");
  const [newContractRenewalNoticeDays, setNewContractRenewalNoticeDays] = useState("30");
  const [newContractStatus, setNewContractStatus] = useState("active");
  const [newContractRateCardRef, setNewContractRateCardRef] = useState("RC-NEW-001");
  const [costLines, setCostLines] = useState<CostLine[]>([]);
  const [costLinesMessage, setCostLinesMessage] = useState("");
  const [costLinesQuery, setCostLinesQuery] = useState("");
  const [costLinesInvoiceStatus, setCostLinesInvoiceStatus] = useState("");
  const [costLinesVendorIdFilter, setCostLinesVendorIdFilter] = useState("");
  const [costLinesProjectIdFilter, setCostLinesProjectIdFilter] = useState("");
  const [isCostLinesLoading, setIsCostLinesLoading] = useState(false);
  const [newCostLineId, setNewCostLineId] = useState("cl055");
  const [newCostLineProjectId, setNewCostLineProjectId] = useState("p001");
  const [newCostLineVendorId, setNewCostLineVendorId] = useState("v001");
  const [newCostLineContractId, setNewCostLineContractId] = useState("ct001");
  const [newCostLineDate, setNewCostLineDate] = useState("2026-06-15");
  const [newCostLineType, setNewCostLineType] = useState("vendor_labor");
  const [newCostLineDescription, setNewCostLineDescription] = useState("New delivery sprint");
  const [newCostLineCurrency, setNewCostLineCurrency] = useState("USD");
  const [newCostLineAmount, setNewCostLineAmount] = useState("10000");
  const [newCostLineFxRate, setNewCostLineFxRate] = useState("1");
  const [newCostLineAmountUsd, setNewCostLineAmountUsd] = useState("10000");
  const [newCostLineInvoiceStatus, setNewCostLineInvoiceStatus] = useState("submitted");
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendorsMessage, setVendorsMessage] = useState("");
  const [vendorsQuery, setVendorsQuery] = useState("");
  const [vendorsStatus, setVendorsStatus] = useState("");
  const [vendorsRiskTier, setVendorsRiskTier] = useState("");
  const [isVendorsLoading, setIsVendorsLoading] = useState(false);
  const [newVendorId, setNewVendorId] = useState("v009");
  const [newVendorLegalName, setNewVendorLegalName] = useState("New Vendor LLC");
  const [newVendorDisplayName, setNewVendorDisplayName] = useState("NewVendor");
  const [newVendorType, setNewVendorType] = useState("implementation_partner");
  const [newVendorStatus, setNewVendorStatus] = useState("active");
  const [newVendorContactName, setNewVendorContactName] = useState("Vendor Contact");
  const [newVendorContactEmail, setNewVendorContactEmail] = useState("contact@newvendor.local");
  const [newVendorCurrency, setNewVendorCurrency] = useState("USD");
  const [newVendorRiskTier, setNewVendorRiskTier] = useState("medium");
  const [newVendorCountry, setNewVendorCountry] = useState("US");
  const [newVendorOnboardingStatus, setNewVendorOnboardingStatus] = useState("completed");
  const [newVendorCreatedAt, setNewVendorCreatedAt] = useState("2026-06-01");
  const [teams, setTeams] = useState<Team[]>([]);
  const [teamsMessage, setTeamsMessage] = useState("");
  const [teamsQuery, setTeamsQuery] = useState("");
  const [teamsStatus, setTeamsStatus] = useState("");
  const [teamsTypeFilter, setTeamsTypeFilter] = useState("");
  const [teamsRegionFilter, setTeamsRegionFilter] = useState("");
  const [isTeamsLoading, setIsTeamsLoading] = useState(false);
  const [newTeamId, setNewTeamId] = useState("t007");
  const [newTeamName, setNewTeamName] = useState("New Delivery Team");
  const [newTeamType, setNewTeamType] = useState("vendor_pod");
  const [newTeamLeadUserId, setNewTeamLeadUserId] = useState("u007");
  const [newTeamCapacityFte, setNewTeamCapacityFte] = useState("10");
  const [newTeamRegion, setNewTeamRegion] = useState("US");
  const [newTeamStatus, setNewTeamStatus] = useState("active");
  const [newTeamCreatedAt, setNewTeamCreatedAt] = useState("2026-06-01");
  const [salesDashboard, setSalesDashboard] = useState<SalesDashboard | null>(null);
  const [leadDashboard, setLeadDashboard] = useState<LeadDashboard | null>(null);
  const [performanceDashboard, setPerformanceDashboard] = useState<PerformanceDashboard | null>(null);
  const [projectControlDashboard, setProjectControlDashboard] = useState<ProjectControlDashboard | null>(null);
  const [reportsDateFrom, setReportsDateFrom] = useState("");
  const [reportsDateTo, setReportsDateTo] = useState("");
  const [reportsOwnerUserId, setReportsOwnerUserId] = useState("");
  const [reportsTeamId, setReportsTeamId] = useState("");
  const [reportsMessage, setReportsMessage] = useState("");
  const [isReportsLoading, setIsReportsLoading] = useState(false);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const [savedViewsMessage, setSavedViewsMessage] = useState("");
  const [selectedReportViewId, setSelectedReportViewId] = useState("");
  const [newReportViewName, setNewReportViewName] = useState("My Report View");
  const [renameReportViewName, setRenameReportViewName] = useState("");
  const [bulkEntityType, setBulkEntityType] = useState<"lead" | "opportunity" | "task">("lead");
  const [bulkRecordIds, setBulkRecordIds] = useState("");
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkOwnerUserId, setBulkOwnerUserId] = useState("");
  const [bulkStage, setBulkStage] = useState("");
  const [bulkLossReason, setBulkLossReason] = useState("");
  const [bulkMessage, setBulkMessage] = useState("");
  const [bulkResult, setBulkResult] = useState<BulkUpdateResponse | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditLogsMessage, setAuditLogsMessage] = useState("");
  const [isAuditLogsLoading, setIsAuditLogsLoading] = useState(false);
  const [auditEntityTypeFilter, setAuditEntityTypeFilter] = useState("");
  const [auditEntityIdFilter, setAuditEntityIdFilter] = useState("");
  const [auditChangedByFilter, setAuditChangedByFilter] = useState("");

  useEffect(() => {
    getLiveHealth()
      .then(() => setStatus("connected"))
      .catch(() => setStatus("disconnected"));
  }, []);

  const canTestAdmin = useMemo(() => user?.role === "admin", [user]);
  const canViewAccounts = useMemo(
    () => user?.role === "admin" || user?.role === "manager" || user?.role === "viewer",
    [user]
  );
  const canManageAccounts = useMemo(
    () => user?.role === "admin" || user?.role === "manager",
    [user]
  );
  const canViewContacts = canViewAccounts;
  const canManageContacts = canManageAccounts;
  const canViewLeads = canViewAccounts;
  const canManageLeads = canManageAccounts;
  const canViewOpportunities = canViewAccounts;
  const canManageOpportunities = canManageAccounts;
  const canViewTasks = canViewAccounts;
  const canManageTasks = canManageAccounts;
  const canViewProjects = canViewAccounts;
  const canManageProjects = canManageAccounts;
  const canViewAssignments = canViewAccounts;
  const canManageAssignments = canManageAccounts;
  const canViewContracts = canViewAccounts;
  const canManageContracts = canManageAccounts;
  const canViewCostLines = canViewAccounts;
  const canManageCostLines = canManageAccounts;
  const canViewVendors = canViewAccounts;
  const canManageVendors = canManageAccounts;
  const canViewTeams = canViewAccounts;
  const canManageTeams = canManageAccounts;
  const canViewReports = canViewAccounts;
  const canViewAuditLogs = canViewAccounts;
  const canUseGlobalSearch = canViewAccounts;
  const quickNavItems = useMemo(() => {
    const items: Array<{ id: string; label: string }> = [];
    if (canTestAdmin) {
      items.push({ id: "admin-users-section", label: "Admin Users" });
    }
    if (canViewAccounts) {
      items.push({ id: "accounts-section", label: "Accounts" });
    }
    if (canViewContacts) {
      items.push({ id: "contacts-section", label: "Contacts" });
    }
    if (canViewLeads) {
      items.push({ id: "leads-section", label: "Leads" });
    }
    if (canViewOpportunities) {
      items.push({ id: "opportunities-section", label: "Opportunities" });
    }
    if (canViewTasks) {
      items.push({ id: "tasks-section", label: "Tasks" });
    }
    if (canViewProjects) {
      items.push({ id: "projects-section", label: "Projects" });
    }
    if (canViewAssignments) {
      items.push({ id: "assignments-section", label: "Assignments" });
    }
    if (canViewContracts) {
      items.push({ id: "contracts-section", label: "Contracts" });
    }
    if (canViewCostLines) {
      items.push({ id: "cost-lines-section", label: "Cost Lines" });
    }
    if (canViewVendors) {
      items.push({ id: "vendors-section", label: "Vendors" });
    }
    if (canViewTeams) {
      items.push({ id: "teams-section", label: "Teams" });
    }
    if (canViewReports) {
      items.push({ id: "reports-section", label: "Reports" });
    }
    if (canViewAuditLogs) {
      items.push({ id: "audit-logs-section", label: "Audit Logs" });
    }
    return items;
  }, [
    canTestAdmin,
    canViewAccounts,
    canViewAssignments,
    canViewAuditLogs,
    canViewContacts,
    canViewContracts,
    canViewCostLines,
    canViewLeads,
    canViewOpportunities,
    canViewProjects,
    canViewReports,
    canViewTasks,
    canViewTeams,
    canViewVendors
  ]);
  const [activeScreen, setActiveScreen] = useState("accounts-section");
  const [activeCreateForm, setActiveCreateForm] = useState<string | null>(null);
  const screenVisuals: Record<
    string,
    { badge: string; title: string; subtitle: string; accent: string }
  > = {
    "admin-users-section": {
      badge: "AU",
      title: "Admin Users",
      subtitle: "Manage users, roles, and activation controls for secure access.",
      accent: "#6366f1"
    },
    "accounts-section": {
      badge: "AC",
      title: "Accounts",
      subtitle: "Track organizations, owners, segments, and revenue health.",
      accent: "#3b82f6"
    },
    "contacts-section": {
      badge: "CT",
      title: "Contacts",
      subtitle: "Maintain account relationships and stakeholder details.",
      accent: "#14b8a6"
    },
    "leads-section": {
      badge: "LD",
      title: "Leads",
      subtitle: "Capture, qualify, and convert pipeline-ready prospects.",
      accent: "#f59e0b"
    },
    "opportunities-section": {
      badge: "OP",
      title: "Opportunities",
      subtitle: "Manage deal stages, value, probability, and close timelines.",
      accent: "#a855f7"
    },
    "tasks-section": {
      badge: "TS",
      title: "Tasks",
      subtitle: "Drive execution with owner-based actions and due dates.",
      accent: "#0ea5e9"
    },
    "projects-section": {
      badge: "PJ",
      title: "Projects",
      subtitle: "Monitor delivery status, risk, budget, and execution progress.",
      accent: "#8b5cf6"
    },
    "assignments-section": {
      badge: "AS",
      title: "Assignments",
      subtitle: "Map resources to project roles, timelines, and allocation.",
      accent: "#64748b"
    },
    "contracts-section": {
      badge: "CN",
      title: "Contracts",
      subtitle: "Control contractual commitments, status, and renewals.",
      accent: "#d946ef"
    },
    "cost-lines-section": {
      badge: "CL",
      title: "Cost Lines",
      subtitle: "Track transaction-level spend for financial visibility.",
      accent: "#ec4899"
    },
    "vendors-section": {
      badge: "VN",
      title: "Vendors",
      subtitle: "Manage partner profiles, risk tiers, and onboarding state.",
      accent: "#22c55e"
    },
    "teams-section": {
      badge: "TM",
      title: "Teams",
      subtitle: "Organize delivery teams with capacity and regional context.",
      accent: "#38bdf8"
    },
    "reports-section": {
      badge: "RP",
      title: "Reports",
      subtitle: "Review dashboards, KPIs, and export-ready operational insights.",
      accent: "#60a5fa"
    },
    "audit-logs-section": {
      badge: "AL",
      title: "Audit Logs",
      subtitle: "Trace record-level history with full change accountability.",
      accent: "#94a3b8"
    }
  };
  const activeScreenVisual = screenVisuals[activeScreen];
  const hasAccounts = accounts.length > 0;
  const hasContacts = contacts.length > 0;
  const hasProjects = projects.length > 0;
  const hasTeams = teams.length > 0;
  const hasVendors = vendors.length > 0;
  const buildOptionCounts = <T,>(rows: T[], options: readonly string[], selector: (row: T) => string | null) =>
    options.map((option) => ({
      label: option,
      count: rows.filter((row) => selector(row) === option).length
    }));
  const buildTopCounts = <T,>(rows: T[], selector: (row: T) => string | null, limit = 5) => {
    const counts = new Map<string, number>();
    rows.forEach((row) => {
      const key = selector(row) ?? "unknown";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    return [...counts.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  };
  const opportunitiesAnalytics = useMemo(() => {
    const total = opportunities.length;
    const openDeals = opportunities.filter((item) => item.status === "open").length;
    const wonDeals = opportunities.filter((item) => item.status === "won").length;
    const lostDeals = opportunities.filter((item) => item.status === "lost").length;
    const totalValue = opportunities.reduce((sum, item) => sum + Number(item.value_usd || 0), 0);
    const stageCounts = OPPORTUNITY_STAGE_OPTIONS.map((stage) => ({
      stage,
      count: opportunities.filter((item) => item.stage === stage).length
    }));
    const statusCounts = OPPORTUNITY_STATUS_OPTIONS.map((status) => ({
      status,
      count: opportunities.filter((item) => item.status === status).length
    }));
    const maxStageCount = Math.max(1, ...stageCounts.map((item) => item.count));
    const maxStatusCount = Math.max(1, ...statusCounts.map((item) => item.count));
    return {
      total,
      openDeals,
      wonDeals,
      lostDeals,
      totalValue,
      winRatePct: total > 0 ? Math.round((wonDeals / total) * 100) : 0,
      stageCounts,
      statusCounts,
      maxStageCount,
      maxStatusCount
    };
  }, [opportunities]);
  const adminUsersAnalytics = useMemo(
    () => ({
      roleCounts: buildOptionCounts(adminUsers, ["admin", "manager", "viewer"], (item) => item.role),
      statusCounts: [
        { label: "active", count: adminUsers.filter((item) => item.is_active).length },
        { label: "inactive", count: adminUsers.filter((item) => !item.is_active).length }
      ]
    }),
    [adminUsers]
  );
  const accountsAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(accounts, ACCOUNT_STATUS_OPTIONS, (item) => item.status),
      regionCounts: buildOptionCounts(accounts, REGION_OPTIONS, (item) => item.region)
    }),
    [accounts]
  );
  const contactsAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(contacts, CONTACT_STATUS_OPTIONS, (item) => item.status),
      ownerCounts: buildTopCounts(contacts, (item) => item.owner_user_id)
    }),
    [contacts]
  );
  const selectedContactDetails = useMemo(() => {
    const contact = contacts.find((item) => item.contact_id === selectedContactId);
    if (!contact) {
      return null;
    }
    const account = accounts.find((item) => item.account_id === contact.account_id) ?? null;
    const accountContacts = contacts.filter((item) => item.account_id === contact.account_id);
    const directAssignments = assignments.filter((item) => item.subject_id === contact.contact_id);
    const primaryOpportunities = opportunities.filter((item) => item.primary_contact_id === contact.contact_id);
    const accountOpportunities = opportunities.filter((item) => item.account_id === contact.account_id);
    const convertedLeads = leads.filter((item) => item.converted_contact_id === contact.contact_id);
    const accountLeads = leads.filter((item) => item.account_id === contact.account_id);
    const relatedOpportunityIds = new Set([
      ...primaryOpportunities.map((item) => item.opportunity_id),
      ...accountOpportunities.map((item) => item.opportunity_id)
    ]);
    const relatedTasks = tasks.filter(
      (item) =>
        (item.linked_entity_type.toLowerCase() === "contact" && item.linked_entity_id === contact.contact_id) ||
        (item.linked_entity_type.toLowerCase() === "account" && item.linked_entity_id === contact.account_id) ||
        (item.linked_entity_type.toLowerCase() === "opportunity" && relatedOpportunityIds.has(item.linked_entity_id))
    );
    const relatedProjectIds = new Set(directAssignments.map((item) => item.project_id));
    const relatedProjects = projects.filter((item) => relatedProjectIds.has(item.project_id));
    const totalAllocation = directAssignments.reduce((sum, item) => sum + Number(item.allocation_pct || 0), 0);

    return {
      contact,
      account,
      accountContacts,
      directAssignments,
      primaryOpportunities,
      accountOpportunities,
      convertedLeads,
      accountLeads,
      relatedTasks,
      relatedProjects,
      totalAllocation
    };
  }, [
    accounts,
    assignments,
    contacts,
    leads,
    opportunities,
    projects,
    selectedContactId,
    tasks
  ]);
  const leadsAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(leads, LEAD_STATUS_OPTIONS, (item) => item.status),
      sourceCounts: buildOptionCounts(leads, LEAD_SOURCE_OPTIONS, (item) => item.source)
    }),
    [leads]
  );
  const tasksAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(tasks, TASK_STATUS_OPTIONS, (item) => item.status),
      priorityCounts: buildOptionCounts(tasks, TASK_PRIORITY_OPTIONS, (item) => item.priority)
    }),
    [tasks]
  );
  const projectsAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(projects, PROJECT_STATUS_OPTIONS, (item) => item.status),
      riskCounts: buildOptionCounts(projects, PROJECT_RISK_OPTIONS, (item) => item.risk_status)
    }),
    [projects]
  );
  const assignmentsAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(assignments, ASSIGNMENT_STATUS_OPTIONS, (item) => item.status),
      subjectCounts: buildOptionCounts(assignments, ASSIGNMENT_SUBJECT_TYPE_OPTIONS, (item) => item.subject_type)
    }),
    [assignments]
  );
  const contractsAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(contracts, CONTRACT_STATUS_OPTIONS, (item) => item.status),
      typeCounts: buildOptionCounts(contracts, CONTRACT_TYPE_OPTIONS, (item) => item.contract_type)
    }),
    [contracts]
  );
  const costLinesAnalytics = useMemo(
    () => ({
      invoiceCounts: buildOptionCounts(costLines, INVOICE_STATUS_OPTIONS, (item) => item.invoice_status),
      typeCounts: buildOptionCounts(costLines, COST_TYPE_OPTIONS, (item) => item.cost_type)
    }),
    [costLines]
  );
  const vendorsAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(vendors, VENDOR_STATUS_OPTIONS, (item) => item.status),
      riskCounts: buildOptionCounts(vendors, VENDOR_RISK_OPTIONS, (item) => item.risk_tier)
    }),
    [vendors]
  );
  const teamsAnalytics = useMemo(
    () => ({
      statusCounts: buildOptionCounts(teams, TEAM_STATUS_OPTIONS, (item) => item.status),
      typeCounts: buildOptionCounts(teams, TEAM_TYPE_OPTIONS, (item) => item.team_type)
    }),
    [teams]
  );

  useEffect(() => {
    if (!quickNavItems.length) {
      return;
    }
    if (!quickNavItems.some((item) => item.id === activeScreen)) {
      setActiveScreen(quickNavItems[0].id);
    }
  }, [activeScreen, quickNavItems]);

  const loadAdminUsers = useCallback(async () => {
    if (!token || !canTestAdmin) {
      setAdminUsers([]);
      return;
    }
    setIsUsersLoading(true);
    try {
      const users = await listAdminUsers(token, includeInactive);
      setAdminUsers(users);
      setUsersMessage(`Loaded ${users.length} user(s)`);
    } catch (error) {
      setUsersMessage((error as Error).message);
    } finally {
      setIsUsersLoading(false);
    }
  }, [canTestAdmin, includeInactive, token]);

  const loadAccounts = useCallback(async () => {
    if (!token || !canViewAccounts) {
      setAccounts([]);
      return;
    }
    setIsAccountsLoading(true);
    try {
      const rows = await listAccounts(token, {
        query: accountsQuery || undefined,
        status: accountsStatus || undefined,
        limit: 50
      });
      setAccounts(rows);
      setAccountsMessage(`Loaded ${rows.length} account(s)`);
    } catch (error) {
      setAccountsMessage((error as Error).message);
    } finally {
      setIsAccountsLoading(false);
    }
  }, [accountsQuery, accountsStatus, canViewAccounts, token]);

  const loadContacts = useCallback(async () => {
    if (!token || !canViewContacts) {
      setContacts([]);
      return;
    }
    setIsContactsLoading(true);
    try {
      const rows = await listContacts(token, {
        query: contactsQuery || undefined,
        account_id: contactsAccountFilter || undefined,
        status: contactsStatus || undefined,
        limit: 50
      });
      setContacts(rows);
      setContactsMessage(`Loaded ${rows.length} contact(s)`);
    } catch (error) {
      setContactsMessage((error as Error).message);
    } finally {
      setIsContactsLoading(false);
    }
  }, [canViewContacts, contactsAccountFilter, contactsQuery, contactsStatus, token]);

  const loadLeads = useCallback(async () => {
    if (!token || !canViewLeads) {
      setLeads([]);
      return;
    }
    setIsLeadsLoading(true);
    try {
      const rows = await listLeads(token, {
        query: leadsQuery || undefined,
        status: leadsStatus || undefined,
        account_id: leadsAccountFilter || undefined,
        limit: 50
      });
      setLeads(rows);
      setLeadsMessage(`Loaded ${rows.length} lead(s)`);
    } catch (error) {
      setLeadsMessage((error as Error).message);
    } finally {
      setIsLeadsLoading(false);
    }
  }, [canViewLeads, leadsAccountFilter, leadsQuery, leadsStatus, token]);

  const loadOpportunities = useCallback(async () => {
    if (!token || !canViewOpportunities) {
      setOpportunities([]);
      return;
    }
    setIsOpportunitiesLoading(true);
    try {
      const rows = await listOpportunities(token, {
        query: opportunitiesQuery || undefined,
        status: opportunitiesStatus || undefined,
        stage: opportunitiesStage || undefined,
        account_id: opportunitiesAccountFilter || undefined,
        limit: 50
      });
      setOpportunities(rows);
      setOpportunitiesMessage(`Loaded ${rows.length} opportunity(s)`);
    } catch (error) {
      setOpportunitiesMessage((error as Error).message);
    } finally {
      setIsOpportunitiesLoading(false);
    }
  }, [
    canViewOpportunities,
    opportunitiesAccountFilter,
    opportunitiesQuery,
    opportunitiesStage,
    opportunitiesStatus,
    token
  ]);

  const loadTasks = useCallback(async () => {
    if (!token || !canViewTasks) {
      setTasks([]);
      return;
    }
    setIsTasksLoading(true);
    try {
      const rows = await listTasks(token, {
        query: tasksQuery || undefined,
        status: tasksStatus || undefined,
        priority: tasksPriority || undefined,
        linked_entity_type: tasksEntityType || undefined,
        limit: 50
      });
      setTasks(rows);
      setTasksMessage(`Loaded ${rows.length} task(s)`);
    } catch (error) {
      setTasksMessage((error as Error).message);
    } finally {
      setIsTasksLoading(false);
    }
  }, [canViewTasks, tasksEntityType, tasksPriority, tasksQuery, tasksStatus, token]);

  const loadProjects = useCallback(async () => {
    if (!token || !canViewProjects) {
      setProjects([]);
      return;
    }
    setIsProjectsLoading(true);
    try {
      const rows = await listProjects(token, {
        query: projectsQuery || undefined,
        status: projectsStatus || undefined,
        risk_status: projectsRiskStatus || undefined,
        limit: 50
      });
      setProjects(rows);
      setProjectsMessage(`Loaded ${rows.length} project(s)`);
    } catch (error) {
      setProjectsMessage((error as Error).message);
    } finally {
      setIsProjectsLoading(false);
    }
  }, [canViewProjects, projectsQuery, projectsRiskStatus, projectsStatus, token]);

  const loadAssignments = useCallback(async () => {
    if (!token || !canViewAssignments) {
      setAssignments([]);
      return;
    }
    setIsAssignmentsLoading(true);
    try {
      const rows = await listAssignments(token, {
        query: assignmentsQuery || undefined,
        status: assignmentsStatus || undefined,
        project_id: assignmentsProjectIdFilter || undefined,
        subject_type: assignmentsSubjectTypeFilter || undefined,
        limit: 50
      });
      setAssignments(rows);
      setAssignmentsMessage(`Loaded ${rows.length} assignment(s)`);
    } catch (error) {
      setAssignmentsMessage((error as Error).message);
    } finally {
      setIsAssignmentsLoading(false);
    }
  }, [
    assignmentsProjectIdFilter,
    assignmentsQuery,
    assignmentsStatus,
    assignmentsSubjectTypeFilter,
    canViewAssignments,
    token
  ]);

  const loadContracts = useCallback(async () => {
    if (!token || !canViewContracts) {
      setContracts([]);
      return;
    }
    setIsContractsLoading(true);
    try {
      const rows = await listContracts(token, {
        query: contractsQuery || undefined,
        status: contractsStatus || undefined,
        vendor_id: contractsVendorIdFilter || undefined,
        project_id: contractsProjectIdFilter || undefined,
        limit: 50
      });
      setContracts(rows);
      setContractsMessage(`Loaded ${rows.length} contract(s)`);
    } catch (error) {
      setContractsMessage((error as Error).message);
    } finally {
      setIsContractsLoading(false);
    }
  }, [
    canViewContracts,
    contractsProjectIdFilter,
    contractsQuery,
    contractsStatus,
    contractsVendorIdFilter,
    token
  ]);

  const loadCostLines = useCallback(async () => {
    if (!token || !canViewCostLines) {
      setCostLines([]);
      return;
    }
    setIsCostLinesLoading(true);
    try {
      const rows = await listCostLines(token, {
        query: costLinesQuery || undefined,
        invoice_status: costLinesInvoiceStatus || undefined,
        vendor_id: costLinesVendorIdFilter || undefined,
        project_id: costLinesProjectIdFilter || undefined,
        limit: 50
      });
      setCostLines(rows);
      setCostLinesMessage(`Loaded ${rows.length} cost line(s)`);
    } catch (error) {
      setCostLinesMessage((error as Error).message);
    } finally {
      setIsCostLinesLoading(false);
    }
  }, [
    canViewCostLines,
    costLinesInvoiceStatus,
    costLinesProjectIdFilter,
    costLinesQuery,
    costLinesVendorIdFilter,
    token
  ]);

  const loadVendors = useCallback(async () => {
    if (!token || !canViewVendors) {
      setVendors([]);
      return;
    }
    setIsVendorsLoading(true);
    try {
      const rows = await listVendors(token, {
        query: vendorsQuery || undefined,
        status: vendorsStatus || undefined,
        risk_tier: vendorsRiskTier || undefined,
        limit: 50
      });
      setVendors(rows);
      setVendorsMessage(`Loaded ${rows.length} vendor(s)`);
    } catch (error) {
      setVendorsMessage((error as Error).message);
    } finally {
      setIsVendorsLoading(false);
    }
  }, [canViewVendors, token, vendorsQuery, vendorsRiskTier, vendorsStatus]);

  const loadTeams = useCallback(async () => {
    if (!token || !canViewTeams) {
      setTeams([]);
      return;
    }
    setIsTeamsLoading(true);
    try {
      const rows = await listTeams(token, {
        query: teamsQuery || undefined,
        status: teamsStatus || undefined,
        team_type: teamsTypeFilter || undefined,
        region: teamsRegionFilter || undefined,
        limit: 50
      });
      setTeams(rows);
      setTeamsMessage(`Loaded ${rows.length} team(s)`);
    } catch (error) {
      setTeamsMessage((error as Error).message);
    } finally {
      setIsTeamsLoading(false);
    }
  }, [canViewTeams, teamsQuery, teamsRegionFilter, teamsStatus, teamsTypeFilter, token]);

  const loadReports = useCallback(async () => {
    if (!token || !canViewReports) {
      setSalesDashboard(null);
      setLeadDashboard(null);
      setPerformanceDashboard(null);
      setProjectControlDashboard(null);
      return;
    }
    setIsReportsLoading(true);
    try {
      const filters = {
        date_from: reportsDateFrom || undefined,
        date_to: reportsDateTo || undefined,
        owner_user_id: reportsOwnerUserId || undefined,
        team_id: reportsTeamId || undefined
      };
      const [sales, leads, performance, projectControl] = await Promise.all([
        getSalesDashboard(token, filters),
        getLeadDashboard(token, filters),
        getPerformanceDashboard(token, filters),
        getProjectControlDashboard(token, filters)
      ]);
      setSalesDashboard(sales);
      setLeadDashboard(leads);
      setPerformanceDashboard(performance);
      setProjectControlDashboard(projectControl);
      setReportsMessage("Dashboard reports loaded");
    } catch (error) {
      setReportsMessage((error as Error).message);
    } finally {
      setIsReportsLoading(false);
    }
  }, [canViewReports, reportsDateFrom, reportsDateTo, reportsOwnerUserId, reportsTeamId, token]);

  const loadAuditLogs = useCallback(async () => {
    if (!token || !canViewAuditLogs) {
      setAuditLogs([]);
      return;
    }
    setIsAuditLogsLoading(true);
    try {
      const rows = await listAuditLogs(token, {
        entity_type: auditEntityTypeFilter || undefined,
        entity_id: auditEntityIdFilter || undefined,
        changed_by: auditChangedByFilter || undefined,
        limit: 100
      });
      setAuditLogs(rows);
      setAuditLogsMessage(`Loaded ${rows.length} audit change(s)`);
    } catch (error) {
      setAuditLogsMessage((error as Error).message);
    } finally {
      setIsAuditLogsLoading(false);
    }
  }, [auditChangedByFilter, auditEntityIdFilter, auditEntityTypeFilter, canViewAuditLogs, token]);

  const loadSavedViews = useCallback(async () => {
    if (!token || !canViewReports) {
      setSavedViews([]);
      return;
    }
    try {
      const rows = await listSavedViews(token, "reports");
      setSavedViews(rows);
      if (rows.length > 0 && !selectedReportViewId) {
        setSelectedReportViewId(String(rows[0].id));
      }
    } catch (error) {
      setSavedViewsMessage((error as Error).message);
    }
  }, [canViewReports, selectedReportViewId, token]);

  useEffect(() => {
    if (!token) {
      setUser(null);
      setGlobalSearchResults(null);
      setAdminUsers([]);
      setAccounts([]);
      setContacts([]);
      setLeads([]);
      setOpportunities([]);
      setTasks([]);
      setProjects([]);
      setAssignments([]);
      setContracts([]);
      setCostLines([]);
      setVendors([]);
      setTeams([]);
      setSalesDashboard(null);
      setLeadDashboard(null);
      setPerformanceDashboard(null);
      setProjectControlDashboard(null);
      setSavedViews([]);
      setAuditLogs([]);
      return;
    }
    getCurrentUser(token)
      .then((me) => {
        setUser(me);
        setAuthMessage("Session loaded");
      })
      .catch((error: Error) => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setAuthMessage(error.message);
      });
  }, [token]);

  useEffect(() => {
    loadAdminUsers();
  }, [loadAdminUsers]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    loadContracts();
  }, [loadContracts]);

  useEffect(() => {
    loadCostLines();
  }, [loadCostLines]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  useEffect(() => {
    loadTeams();
  }, [loadTeams]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  useEffect(() => {
    loadSavedViews();
  }, [loadSavedViews]);

  useEffect(() => {
    loadAuditLogs();
  }, [loadAuditLogs]);

  useEffect(() => {
    if (!hasAccounts) {
      return;
    }
    if (!accounts.some((account) => account.account_id === newContactAccountId)) {
      setNewContactAccountId(accounts[0].account_id);
    }
  }, [accounts, hasAccounts, newContactAccountId]);

  useEffect(() => {
    if (!hasAccounts) {
      return;
    }
    if (!accounts.some((account) => account.account_id === newOpportunityAccountId)) {
      setNewOpportunityAccountId(accounts[0].account_id);
    }
  }, [accounts, hasAccounts, newOpportunityAccountId]);

  useEffect(() => {
    if (!hasContacts) {
      return;
    }
    if (!contacts.some((contact) => contact.contact_id === newOpportunityContactId)) {
      setNewOpportunityContactId(contacts[0].contact_id);
    }
  }, [contacts, hasContacts, newOpportunityContactId]);

  useEffect(() => {
    if (!hasTeams) {
      return;
    }
    if (!teams.some((team) => team.team_id === newAssignmentTeamId)) {
      setNewAssignmentTeamId(teams[0].team_id);
    }
  }, [hasTeams, newAssignmentTeamId, teams]);

  useEffect(() => {
    if (!hasProjects) {
      return;
    }
    if (!projects.some((project) => project.project_id === newAssignmentProjectId)) {
      setNewAssignmentProjectId(projects[0].project_id);
    }
  }, [hasProjects, newAssignmentProjectId, projects]);

  useEffect(() => {
    if (!hasVendors) {
      return;
    }
    if (!vendors.some((vendor) => vendor.vendor_id === newContractVendorId)) {
      setNewContractVendorId(vendors[0].vendor_id);
    }
  }, [hasVendors, newContractVendorId, vendors]);

  useEffect(() => {
    if (!hasProjects) {
      return;
    }
    if (!projects.some((project) => project.project_id === newCostLineProjectId)) {
      setNewCostLineProjectId(projects[0].project_id);
    }
  }, [hasProjects, newCostLineProjectId, projects]);

  useEffect(() => {
    if (newLeadAccountId && !accounts.some((account) => account.account_id === newLeadAccountId)) {
      setNewLeadAccountId("");
    }
  }, [accounts, newLeadAccountId]);

  useEffect(() => {
    if (
      newLeadConvertedContactId &&
      !contacts.some((contact) => contact.contact_id === newLeadConvertedContactId)
    ) {
      setNewLeadConvertedContactId("");
    }
  }, [contacts, newLeadConvertedContactId]);

  useEffect(() => {
    if (newContractProjectId && !projects.some((project) => project.project_id === newContractProjectId)) {
      setNewContractProjectId("");
    }
  }, [newContractProjectId, projects]);

  useEffect(() => {
    if (newCostLineVendorId && !vendors.some((vendor) => vendor.vendor_id === newCostLineVendorId)) {
      setNewCostLineVendorId("");
    }
  }, [newCostLineVendorId, vendors]);

  useEffect(() => {
    if (newCostLineContractId && !contracts.some((contract) => contract.contract_id === newCostLineContractId)) {
      setNewCostLineContractId("");
    }
  }, [contracts, newCostLineContractId]);

  const onLogin = async (event: FormEvent) => {
    event.preventDefault();
    setAdminMessage("");
    setUsersMessage("");
    try {
      const response = await login(username, password);
      localStorage.setItem(TOKEN_KEY, response.access_token);
      setToken(response.access_token);
      setAuthMessage(`Logged in as ${username} (${response.role})`);
    } catch (error) {
      setAuthMessage((error as Error).message);
    }
  };

  const onLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setAuthMessage("Logged out");
    setGlobalSearchResults(null);
    setGlobalSearchMessage("");
    setAdminMessage("");
    setUsersMessage("");
    setAccountsMessage("");
    setContactsMessage("");
    setLeadsMessage("");
    setOpportunitiesMessage("");
    setTasksMessage("");
    setProjectsMessage("");
    setAssignmentsMessage("");
    setContractsMessage("");
    setCostLinesMessage("");
    setVendorsMessage("");
    setTeamsMessage("");
    setReportsMessage("");
    setSavedViewsMessage("");
    setAuditLogsMessage("");
    setReportsTeamId("");
    setAdminUsers([]);
    setAccounts([]);
    setContacts([]);
    setLeads([]);
    setOpportunities([]);
    setTasks([]);
    setProjects([]);
    setAssignments([]);
    setContracts([]);
    setCostLines([]);
    setVendors([]);
    setTeams([]);
    setSalesDashboard(null);
    setLeadDashboard(null);
    setPerformanceDashboard(null);
    setProjectControlDashboard(null);
    setSavedViews([]);
    setAuditLogs([]);
  };

  const onAdminPing = async () => {
    if (!token) {
      return;
    }
    try {
      const response = await pingAdmin(token);
      setAdminMessage(response.message);
    } catch (error) {
      setAdminMessage((error as Error).message);
    }
  };

  const onRunGlobalSearch = async () => {
    if (!token || !canUseGlobalSearch) {
      return;
    }
    const query = globalSearchQuery.trim();
    if (query.length < 2) {
      setGlobalSearchMessage("Enter at least 2 characters to search");
      setGlobalSearchResults(null);
      return;
    }
    setIsGlobalSearching(true);
    try {
      const results = await searchGlobal(token, query, 8);
      setGlobalSearchResults(results);
      const total =
        results.accounts.length +
        results.contacts.length +
        results.leads.length +
        results.opportunities.length;
      setGlobalSearchMessage(`Found ${total} result(s) for "${results.query}"`);
    } catch (error) {
      setGlobalSearchMessage((error as Error).message);
      setGlobalSearchResults(null);
    } finally {
      setIsGlobalSearching(false);
    }
  };

  const onCreateUser = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) {
      return;
    }
    try {
      await createAdminUser(token, {
        email: newEmail,
        password: newPassword,
        role: newRole,
        is_active: newIsActive
      });
      setUsersMessage(`Created user ${newEmail}`);
      await loadAdminUsers();
      setActiveCreateForm(null);
    } catch (error) {
      setUsersMessage((error as Error).message);
    }
  };

  const onUpdateUserRole = async (targetUserId: number, role: string) => {
    if (!token) {
      return;
    }
    try {
      await updateAdminUserRole(token, targetUserId, role);
      setUsersMessage(`Updated role for user ${targetUserId}`);
      await loadAdminUsers();
    } catch (error) {
      setUsersMessage((error as Error).message);
    }
  };

  const onToggleUserStatus = async (targetUser: AdminUser) => {
    if (!token) {
      return;
    }
    try {
      await updateAdminUserStatus(token, targetUser.id, !targetUser.is_active);
      setUsersMessage(`Updated status for ${targetUser.email}`);
      await loadAdminUsers();
    } catch (error) {
      setUsersMessage((error as Error).message);
    }
  };

  const onCreateAccount = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageAccounts) {
      return;
    }
    const annualRevenueValue = Number(newAnnualRevenue);
    if (Number.isNaN(annualRevenueValue)) {
      setAccountsMessage("Annual revenue must be a valid number");
      return;
    }
    try {
      await createAccount(token, {
        account_id: newAccountId,
        account_name: newAccountName,
        industry: newIndustry,
        segment: newSegment,
        owner_user_id: newOwnerUserId,
        region: newRegion,
        country: newCountry,
        status: newAccountStatus,
        annual_revenue_usd: annualRevenueValue
      });
      setAccountsMessage(`Created account ${newAccountId}`);
      await loadAccounts();
      setActiveCreateForm(null);
    } catch (error) {
      setAccountsMessage((error as Error).message);
    }
  };

  const onQuickUpdateAccountStatus = async (account: Account) => {
    if (!token || !canManageAccounts) {
      return;
    }
    const targetStatus = account.status === "active" ? "inactive" : "active";
    try {
      await updateAccount(token, account.account_id, { status: targetStatus });
      setAccountsMessage(`Updated status for ${account.account_id}`);
      await loadAccounts();
    } catch (error) {
      setAccountsMessage((error as Error).message);
    }
  };

  const onCreateContact = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageContacts) {
      return;
    }
    try {
      await createContact(token, {
        contact_id: newContactId,
        account_id: newContactAccountId,
        first_name: newContactFirstName,
        last_name: newContactLastName,
        title: newContactTitle,
        email: newContactEmail,
        phone: newContactPhone,
        owner_user_id: newContactOwnerUserId,
        status: newContactStatus
      });
      setContactsMessage(`Created contact ${newContactId}`);
      await loadContacts();
      setActiveCreateForm(null);
    } catch (error) {
      setContactsMessage((error as Error).message);
    }
  };

  const onQuickToggleContactStatus = async (contact: Contact) => {
    if (!token || !canManageContacts) {
      return;
    }
    const targetStatus = contact.status === "active" ? "inactive" : "active";
    try {
      await updateContact(token, contact.contact_id, { status: targetStatus });
      setContactsMessage(`Updated status for ${contact.contact_id}`);
      await loadContacts();
    } catch (error) {
      setContactsMessage((error as Error).message);
    }
  };

  const onCreateLead = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageLeads) {
      return;
    }
    const scoreValue = Number(newLeadScore);
    if (Number.isNaN(scoreValue)) {
      setLeadsMessage("Lead score must be a valid number");
      return;
    }
    try {
      await createLead(token, {
        lead_id: newLeadId,
        lead_name: newLeadName,
        company_name: newLeadCompanyName,
        email: newLeadEmail,
        phone: newLeadPhone,
        source: newLeadSource,
        status: newLeadStatus,
        score: scoreValue,
        owner_user_id: newLeadOwnerUserId,
        account_id: newLeadAccountId || undefined,
        converted_contact_id: newLeadConvertedContactId || undefined
      });
      setLeadsMessage(`Created lead ${newLeadId}`);
      await loadLeads();
      setActiveCreateForm(null);
    } catch (error) {
      setLeadsMessage((error as Error).message);
    }
  };

  const onQuickUpdateLeadStatus = async (lead: Lead) => {
    if (!token || !canManageLeads) {
      return;
    }
    const targetStatus = lead.status === "new" ? "working" : "new";
    try {
      await updateLead(token, lead.lead_id, { status: targetStatus });
      setLeadsMessage(`Updated status for ${lead.lead_id}`);
      await loadLeads();
    } catch (error) {
      setLeadsMessage((error as Error).message);
    }
  };

  const onConvertLead = async (lead: Lead) => {
    if (!token || !canManageLeads) {
      return;
    }
    try {
      const result = await convertLead(token, lead.lead_id);
      const opportunityMessage = result.opportunity ? ` and opportunity ${result.opportunity.opportunity_id}` : "";
      setLeadsMessage(
        `Converted ${lead.lead_id} to account ${result.account.account_id}, contact ${result.contact.contact_id}${opportunityMessage}`
      );
      await Promise.all([loadLeads(), loadAccounts(), loadContacts(), loadOpportunities()]);
    } catch (error) {
      setLeadsMessage((error as Error).message);
    }
  };

  const onCreateOpportunity = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageOpportunities) {
      return;
    }
    const valueUsd = Number(newOpportunityValueUsd);
    const probability = Number(newOpportunityProbability);
    if (Number.isNaN(valueUsd) || Number.isNaN(probability)) {
      setOpportunitiesMessage("Value and probability must be valid numbers");
      return;
    }
    const trimmedLossReason = newOpportunityLossReason.trim();
    if (newOpportunityStatus === "lost" && !trimmedLossReason) {
      setOpportunitiesMessage("Loss reason is required when status is lost");
      return;
    }
    try {
      await createOpportunity(token, {
        opportunity_id: newOpportunityId,
        opportunity_name: newOpportunityName,
        account_id: newOpportunityAccountId,
        primary_contact_id: newOpportunityContactId,
        owner_user_id: newOpportunityOwnerUserId,
        stage: newOpportunityStage,
        status: newOpportunityStatus,
        value_usd: valueUsd,
        probability,
        expected_close_date: newOpportunityExpectedCloseDate,
        loss_reason: trimmedLossReason || undefined
      });
      setOpportunitiesMessage(`Created opportunity ${newOpportunityId}`);
      await loadOpportunities();
      setActiveCreateForm(null);
    } catch (error) {
      setOpportunitiesMessage((error as Error).message);
    }
  };

  const onQuickUpdateOpportunityStatus = async (opportunity: Opportunity) => {
    if (!token || !canManageOpportunities) {
      return;
    }
    const targetStatus = opportunity.status === "open" ? "won" : "open";
    try {
      await updateOpportunity(token, opportunity.opportunity_id, { status: targetStatus });
      setOpportunitiesMessage(`Updated status for ${opportunity.opportunity_id}`);
      await loadOpportunities();
    } catch (error) {
      setOpportunitiesMessage((error as Error).message);
    }
  };

  const onCreateTask = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageTasks) {
      return;
    }
    try {
      await createTask(token, {
        task_id: newTaskId,
        title: newTaskTitle,
        linked_entity_type: newTaskEntityType,
        linked_entity_id: newTaskEntityId,
        owner_user_id: newTaskOwnerUserId,
        priority: newTaskPriority,
        status: newTaskStatus,
        due_date: newTaskDueDate
      });
      setTasksMessage(`Created task ${newTaskId}`);
      await loadTasks();
      setActiveCreateForm(null);
    } catch (error) {
      setTasksMessage((error as Error).message);
    }
  };

  const onQuickToggleTaskStatus = async (task: Task) => {
    if (!token || !canManageTasks) {
      return;
    }
    const targetStatus = task.status === "open" ? "completed" : "open";
    try {
      const payload =
        targetStatus === "completed"
          ? { status: targetStatus, completed_at: new Date().toISOString().slice(0, 10) }
          : { status: targetStatus, completed_at: undefined };
      await updateTask(token, task.task_id, payload);
      setTasksMessage(`Updated status for ${task.task_id}`);
      await loadTasks();
    } catch (error) {
      setTasksMessage((error as Error).message);
    }
  };

  const onCreateProject = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageProjects) {
      return;
    }
    const budgetUsd = Number(newProjectBudgetUsd);
    const costToDateUsd = Number(newProjectCostToDateUsd);
    if (Number.isNaN(budgetUsd) || Number.isNaN(costToDateUsd)) {
      setProjectsMessage("Budget and cost-to-date must be valid numbers");
      return;
    }
    try {
      await createProject(token, {
        project_id: newProjectId,
        project_name: newProjectName,
        program_name: newProjectProgramName,
        status: newProjectStatus,
        owner_user_id: newProjectOwnerUserId,
        sponsor_user_id: newProjectSponsorUserId,
        start_date: newProjectStartDate,
        target_end_date: newProjectTargetEndDate,
        budget_usd: budgetUsd,
        cost_to_date_usd: costToDateUsd,
        reporting_currency: newProjectReportingCurrency,
        primary_vendor_id: newProjectPrimaryVendorId || undefined,
        risk_status: newProjectRiskStatus
      });
      setProjectsMessage(`Created project ${newProjectId}`);
      await loadProjects();
      setActiveCreateForm(null);
    } catch (error) {
      setProjectsMessage((error as Error).message);
    }
  };

  const onQuickToggleProjectStatus = async (project: Project) => {
    if (!token || !canManageProjects) {
      return;
    }
    const targetStatus = project.status === "active" ? "on_hold" : "active";
    try {
      await updateProject(token, project.project_id, { status: targetStatus });
      setProjectsMessage(`Updated status for ${project.project_id}`);
      await loadProjects();
    } catch (error) {
      setProjectsMessage((error as Error).message);
    }
  };

  const onCreateAssignment = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageAssignments) {
      return;
    }
    const allocationPct = Number(newAssignmentAllocationPct);
    if (Number.isNaN(allocationPct)) {
      setAssignmentsMessage("Allocation percent must be a valid number");
      return;
    }
    try {
      await createAssignment(token, {
        assignment_id: newAssignmentId,
        subject_type: newAssignmentSubjectType,
        subject_id: newAssignmentSubjectId,
        team_id: newAssignmentTeamId,
        project_id: newAssignmentProjectId,
        role_on_project: newAssignmentRoleOnProject,
        allocation_pct: allocationPct,
        start_date: newAssignmentStartDate,
        end_date: newAssignmentEndDate,
        vendor_id: newAssignmentVendorId || undefined,
        billable_classification: newAssignmentBillableClassification,
        status: newAssignmentStatus
      });
      setAssignmentsMessage(`Created assignment ${newAssignmentId}`);
      await loadAssignments();
      setActiveCreateForm(null);
    } catch (error) {
      setAssignmentsMessage((error as Error).message);
    }
  };

  const onQuickToggleAssignmentStatus = async (assignment: Assignment) => {
    if (!token || !canManageAssignments) {
      return;
    }
    const targetStatus = assignment.status === "active" ? "completed" : "active";
    try {
      await updateAssignment(token, assignment.assignment_id, { status: targetStatus });
      setAssignmentsMessage(`Updated status for ${assignment.assignment_id}`);
      await loadAssignments();
    } catch (error) {
      setAssignmentsMessage((error as Error).message);
    }
  };

  const onCreateContract = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageContracts) {
      return;
    }
    const totalValue = Number(newContractTotalValue);
    const renewalNoticeDays = Number(newContractRenewalNoticeDays);
    if (Number.isNaN(totalValue) || Number.isNaN(renewalNoticeDays)) {
      setContractsMessage("Contract value and renewal notice days must be valid numbers");
      return;
    }
    try {
      await createContract(token, {
        contract_id: newContractId,
        vendor_id: newContractVendorId,
        project_id: newContractProjectId || undefined,
        contract_type: newContractType,
        currency: newContractCurrency,
        total_contract_value: totalValue,
        start_date: newContractStartDate,
        end_date: newContractEndDate,
        renewal_notice_days: renewalNoticeDays,
        status: newContractStatus,
        rate_card_ref: newContractRateCardRef || undefined
      });
      setContractsMessage(`Created contract ${newContractId}`);
      await loadContracts();
      setActiveCreateForm(null);
    } catch (error) {
      setContractsMessage((error as Error).message);
    }
  };

  const onQuickToggleContractStatus = async (contract: Contract) => {
    if (!token || !canManageContracts) {
      return;
    }
    const targetStatus = contract.status === "active" ? "expired" : "active";
    try {
      await updateContract(token, contract.contract_id, { status: targetStatus });
      setContractsMessage(`Updated status for ${contract.contract_id}`);
      await loadContracts();
    } catch (error) {
      setContractsMessage((error as Error).message);
    }
  };

  const onCreateCostLine = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageCostLines) {
      return;
    }
    const amount = Number(newCostLineAmount);
    const fxRate = Number(newCostLineFxRate);
    const amountUsd = Number(newCostLineAmountUsd);
    if (Number.isNaN(amount) || Number.isNaN(fxRate) || Number.isNaN(amountUsd)) {
      setCostLinesMessage("Amount, FX rate, and amount USD must be valid numbers");
      return;
    }
    try {
      await createCostLine(token, {
        cost_line_id: newCostLineId,
        project_id: newCostLineProjectId,
        vendor_id: newCostLineVendorId || undefined,
        contract_id: newCostLineContractId || undefined,
        cost_date: newCostLineDate,
        cost_type: newCostLineType,
        description: newCostLineDescription,
        currency: newCostLineCurrency,
        amount,
        fx_rate_to_usd: fxRate,
        amount_usd: amountUsd,
        invoice_status: newCostLineInvoiceStatus
      });
      setCostLinesMessage(`Created cost line ${newCostLineId}`);
      await loadCostLines();
      setActiveCreateForm(null);
    } catch (error) {
      setCostLinesMessage((error as Error).message);
    }
  };

  const onQuickToggleCostLineStatus = async (costLine: CostLine) => {
    if (!token || !canManageCostLines) {
      return;
    }
    const targetStatus = costLine.invoice_status === "submitted" ? "approved" : "submitted";
    try {
      await updateCostLine(token, costLine.cost_line_id, { invoice_status: targetStatus });
      setCostLinesMessage(`Updated invoice status for ${costLine.cost_line_id}`);
      await loadCostLines();
    } catch (error) {
      setCostLinesMessage((error as Error).message);
    }
  };

  const onCreateVendor = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageVendors) {
      return;
    }
    try {
      await createVendor(token, {
        vendor_id: newVendorId,
        legal_name: newVendorLegalName,
        display_name: newVendorDisplayName,
        vendor_type: newVendorType,
        status: newVendorStatus,
        primary_contact_name: newVendorContactName,
        primary_contact_email: newVendorContactEmail,
        default_currency: newVendorCurrency,
        risk_tier: newVendorRiskTier,
        country: newVendorCountry,
        onboarding_status: newVendorOnboardingStatus,
        created_at: newVendorCreatedAt
      });
      setVendorsMessage(`Created vendor ${newVendorId}`);
      await loadVendors();
      setActiveCreateForm(null);
    } catch (error) {
      setVendorsMessage((error as Error).message);
    }
  };

  const onQuickToggleVendorStatus = async (vendor: Vendor) => {
    if (!token || !canManageVendors) {
      return;
    }
    const targetStatus = vendor.status === "active" ? "inactive" : "active";
    try {
      await updateVendor(token, vendor.vendor_id, { status: targetStatus });
      setVendorsMessage(`Updated status for ${vendor.vendor_id}`);
      await loadVendors();
    } catch (error) {
      setVendorsMessage((error as Error).message);
    }
  };

  const onCreateTeam = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !canManageTeams) {
      return;
    }
    const capacity = Number(newTeamCapacityFte);
    if (Number.isNaN(capacity)) {
      setTeamsMessage("Capacity FTE must be a valid number");
      return;
    }
    try {
      await createTeam(token, {
        team_id: newTeamId,
        team_name: newTeamName,
        team_type: newTeamType,
        lead_user_id: newTeamLeadUserId,
        capacity_fte: capacity,
        region: newTeamRegion,
        status: newTeamStatus,
        created_at: newTeamCreatedAt
      });
      setTeamsMessage(`Created team ${newTeamId}`);
      await loadTeams();
      setActiveCreateForm(null);
    } catch (error) {
      setTeamsMessage((error as Error).message);
    }
  };

  const onQuickToggleTeamStatus = async (team: Team) => {
    if (!token || !canManageTeams) {
      return;
    }
    const targetStatus = team.status === "active" ? "inactive" : "active";
    try {
      await updateTeam(token, team.team_id, { status: targetStatus });
      setTeamsMessage(`Updated status for ${team.team_id}`);
      await loadTeams();
    } catch (error) {
      setTeamsMessage((error as Error).message);
    }
  };

  const scrollToSection = (sectionId: string) => {
    setActiveScreen(sectionId);
  };

  const onExportReportCsv = async (dataset: "opportunities" | "leads" | "tasks") => {
    if (!token || !canViewReports) {
      return;
    }
    try {
      const blob = await downloadReportCsv(token, dataset, {
        date_from: reportsDateFrom || undefined,
        date_to: reportsDateTo || undefined,
        owner_user_id: reportsOwnerUserId || undefined,
        team_id: reportsTeamId || undefined
      });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `${dataset}_report.csv`;
      anchor.click();
      window.URL.revokeObjectURL(url);
      setReportsMessage(`Exported ${dataset} CSV report`);
    } catch (error) {
      setReportsMessage((error as Error).message);
    }
  };

  const exportRowsToExcel = <T extends object>(rows: T[], sheetName: string, filename: string) => {
    const workbook = XLSX.utils.book_new();
    const sheet = XLSX.utils.json_to_sheet(rows as Array<Record<string, unknown>>);
    XLSX.utils.book_append_sheet(workbook, sheet, sheetName);
    XLSX.writeFile(workbook, filename);
  };

  const onExportAdminUsersExcel = () => {
    if (!adminUsers.length) {
      setUsersMessage("No admin user rows available to export");
      return;
    }
    exportRowsToExcel(adminUsers, "Admin Users", "admin_users_export.xlsx");
    setUsersMessage("Downloaded admin_users_export.xlsx");
  };

  const onExportAccountsExcel = () => {
    if (!accounts.length) {
      setAccountsMessage("No account rows available to export");
      return;
    }
    exportRowsToExcel(accounts, "Accounts", "accounts_export.xlsx");
    setAccountsMessage("Downloaded accounts_export.xlsx");
  };

  const onExportContactsExcel = () => {
    if (!contacts.length) {
      setContactsMessage("No contact rows available to export");
      return;
    }
    exportRowsToExcel(contacts, "Contacts", "contacts_export.xlsx");
    setContactsMessage("Downloaded contacts_export.xlsx");
  };

  const onExportLeadsExcel = () => {
    if (!leads.length) {
      setLeadsMessage("No lead rows available to export");
      return;
    }
    exportRowsToExcel(leads, "Leads", "leads_export.xlsx");
    setLeadsMessage("Downloaded leads_export.xlsx");
  };

  const onExportTasksExcel = () => {
    if (!tasks.length) {
      setTasksMessage("No task rows available to export");
      return;
    }
    exportRowsToExcel(tasks, "Tasks", "tasks_export.xlsx");
    setTasksMessage("Downloaded tasks_export.xlsx");
  };

  const onExportProjectsExcel = () => {
    if (!projects.length) {
      setProjectsMessage("No project rows available to export");
      return;
    }
    exportRowsToExcel(projects, "Projects", "projects_export.xlsx");
    setProjectsMessage("Downloaded projects_export.xlsx");
  };

  const onExportAssignmentsExcel = () => {
    if (!assignments.length) {
      setAssignmentsMessage("No assignment rows available to export");
      return;
    }
    exportRowsToExcel(assignments, "Assignments", "assignments_export.xlsx");
    setAssignmentsMessage("Downloaded assignments_export.xlsx");
  };

  const onExportContractsExcel = () => {
    if (!contracts.length) {
      setContractsMessage("No contract rows available to export");
      return;
    }
    exportRowsToExcel(contracts, "Contracts", "contracts_export.xlsx");
    setContractsMessage("Downloaded contracts_export.xlsx");
  };

  const onExportCostLinesExcel = () => {
    if (!costLines.length) {
      setCostLinesMessage("No cost line rows available to export");
      return;
    }
    exportRowsToExcel(costLines, "Cost Lines", "cost_lines_export.xlsx");
    setCostLinesMessage("Downloaded cost_lines_export.xlsx");
  };

  const onExportVendorsExcel = () => {
    if (!vendors.length) {
      setVendorsMessage("No vendor rows available to export");
      return;
    }
    exportRowsToExcel(vendors, "Vendors", "vendors_export.xlsx");
    setVendorsMessage("Downloaded vendors_export.xlsx");
  };

  const onExportTeamsExcel = () => {
    if (!teams.length) {
      setTeamsMessage("No team rows available to export");
      return;
    }
    exportRowsToExcel(teams, "Teams", "teams_export.xlsx");
    setTeamsMessage("Downloaded teams_export.xlsx");
  };

  const onExportAuditLogsExcel = () => {
    if (!auditLogs.length) {
      setAuditLogsMessage("No audit log rows available to export");
      return;
    }
    exportRowsToExcel(auditLogs, "Audit Logs", "audit_logs_export.xlsx");
    setAuditLogsMessage("Downloaded audit_logs_export.xlsx");
  };

  const onExportReportsExcel = () => {
    const workbook = XLSX.utils.book_new();
    let appendedSheets = 0;

    if (salesDashboard) {
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(salesDashboard.by_stage as Array<Record<string, unknown>>),
        "Sales By Stage"
      );
      appendedSheets += 1;
    }
    if (leadDashboard) {
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(leadDashboard.by_source as Array<Record<string, unknown>>),
        "Leads By Source"
      );
      appendedSheets += 1;
    }
    if (performanceDashboard) {
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(performanceDashboard.owner_metrics as Array<Record<string, unknown>>),
        "Owner Performance"
      );
      appendedSheets += 1;
    }
    if (projectControlDashboard) {
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(projectControlDashboard.by_project_status as Array<Record<string, unknown>>),
        "Project Status"
      );
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(projectControlDashboard.by_project_risk as Array<Record<string, unknown>>),
        "Project Risk"
      );
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(projectControlDashboard.top_variance_projects as Array<Record<string, unknown>>),
        "Top Variance"
      );
      appendedSheets += 3;
    }

    if (!appendedSheets) {
      setReportsMessage("No report dashboard data available to export");
      return;
    }
    XLSX.writeFile(workbook, "dashboards_export.xlsx");
    setReportsMessage("Downloaded dashboards_export.xlsx");
  };

  const onExportOpportunitiesExcel = () => {
    if (!opportunities.length) {
      setOpportunitiesMessage("No opportunity rows available to export");
      return;
    }
    const workbook = XLSX.utils.book_new();
    const rows = opportunities.map((item) => ({
      opportunity_id: item.opportunity_id,
      opportunity_name: item.opportunity_name,
      account_id: item.account_id,
      primary_contact_id: item.primary_contact_id,
      owner_user_id: item.owner_user_id,
      stage: item.stage,
      status: item.status,
      value_usd: Number(item.value_usd || 0),
      probability: item.probability,
      expected_close_date: item.expected_close_date,
      close_date: item.close_date ?? "",
      loss_reason: item.loss_reason ?? "",
      created_at: item.created_at
    }));
    const sheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, sheet, "Opportunities");
    const summarySheet = XLSX.utils.json_to_sheet([
      {
        total_opportunities: opportunitiesAnalytics.total,
        open_deals: opportunitiesAnalytics.openDeals,
        won_deals: opportunitiesAnalytics.wonDeals,
        lost_deals: opportunitiesAnalytics.lostDeals,
        win_rate_pct: opportunitiesAnalytics.winRatePct,
        total_pipeline_value_usd: opportunitiesAnalytics.totalValue
      }
    ]);
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Summary");
    XLSX.writeFile(workbook, "opportunities_export.xlsx");
    setOpportunitiesMessage("Downloaded opportunities_export.xlsx");
  };

  const onSaveCurrentReportView = async () => {
    if (!token || !canViewReports) {
      return;
    }
    const name = newReportViewName.trim();
    if (!name) {
      setSavedViewsMessage("Saved view name is required");
      return;
    }
    try {
      const created = await createSavedView(token, {
        name,
        module: "reports",
        filters: {
          date_from: reportsDateFrom || null,
          date_to: reportsDateTo || null,
          owner_user_id: reportsOwnerUserId || null,
          team_id: reportsTeamId || null
        }
      });
      setSelectedReportViewId(String(created.id));
      setSavedViewsMessage(`Saved view "${created.name}" created`);
      await loadSavedViews();
    } catch (error) {
      setSavedViewsMessage((error as Error).message);
    }
  };

  const onApplySelectedReportView = () => {
    const target = savedViews.find((view) => String(view.id) === selectedReportViewId);
    if (!target) {
      setSavedViewsMessage("Select a saved view to apply");
      return;
    }
    setReportsDateFrom(String(target.filters.date_from ?? ""));
    setReportsDateTo(String(target.filters.date_to ?? ""));
    setReportsOwnerUserId(String(target.filters.owner_user_id ?? ""));
    setReportsTeamId(String(target.filters.team_id ?? ""));
    setSavedViewsMessage(`Applied "${target.name}"`);
  };

  const onRenameSelectedReportView = async () => {
    if (!token || !selectedReportViewId) {
      return;
    }
    const name = renameReportViewName.trim();
    if (!name) {
      setSavedViewsMessage("Rename value is required");
      return;
    }
    try {
      await updateSavedView(token, Number(selectedReportViewId), { name });
      setSavedViewsMessage("Saved view renamed");
      await loadSavedViews();
    } catch (error) {
      setSavedViewsMessage((error as Error).message);
    }
  };

  const onDeleteSelectedReportView = async () => {
    if (!token || !selectedReportViewId) {
      return;
    }
    try {
      await deleteSavedView(token, Number(selectedReportViewId));
      setSavedViewsMessage("Saved view deleted");
      setSelectedReportViewId("");
      await loadSavedViews();
    } catch (error) {
      setSavedViewsMessage((error as Error).message);
    }
  };

  const onRunBulkUpdate = async () => {
    if (!token || !canManageLeads) {
      return;
    }
    const ids = bulkRecordIds
      .split(/[\n,]+/)
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
    if (ids.length === 0) {
      setBulkMessage("Provide at least one record id");
      setBulkResult(null);
      return;
    }
    if (!bulkStatus && !bulkOwnerUserId && !bulkStage && !bulkLossReason) {
      setBulkMessage("Choose at least one field to update");
      setBulkResult(null);
      return;
    }
    try {
      const result = await bulkUpdateRecords(token, {
        entity_type: bulkEntityType,
        record_ids: ids,
        status: bulkStatus || undefined,
        owner_user_id: bulkOwnerUserId || undefined,
        stage: bulkEntityType === "opportunity" ? bulkStage || undefined : undefined,
        loss_reason: bulkEntityType === "opportunity" ? bulkLossReason || undefined : undefined
      });
      setBulkResult(result);
      setBulkMessage(
        `Bulk update completed. Updated ${result.updated_count}, failed ${result.failed_count}.`
      );
      if (bulkEntityType === "lead") {
        await loadLeads();
      } else if (bulkEntityType === "opportunity") {
        await loadOpportunities();
      } else {
        await loadTasks();
      }
    } catch (error) {
      setBulkMessage((error as Error).message);
      setBulkResult(null);
    }
  };

  if (!user) {
    return (
      <div className="landing crm-login-page">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark">CR</div>
            <span>CRM Tool</span>
          </div>
          <span className={`pill ${status === "connected" ? "green" : status === "disconnected" ? "danger" : ""}`}>
            API {status}
          </span>
        </header>

        <main className="crm-login-shell">
          <section className="crm-login-copy">
            <span className="pill green">Secure workspace</span>
            <h1>Sign in to continue</h1>
            <p className="muted">
              After login, the CRM opens into quick navigation with accounts, contacts, pipeline, delivery,
              vendors, teams, reports, and audit pages.
            </p>
          </section>

          <section className="card crm-login-card">
            <h2>Login</h2>
            <form className="carex-form-stack crm-login-panel" onSubmit={onLogin}>
              <label htmlFor="crm-login-email">Email / username</label>
              <input
                id="crm-login-email"
                type="email"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="username"
              />
              <label htmlFor="crm-login-password">Password</label>
              <input
                id="crm-login-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="password"
              />
              <div className="carex-form-actions">
                <button type="submit">Login</button>
              </div>
            </form>
            {authMessage ? <p>{authMessage}</p> : null}
            {token ? <p className="muted">Checking saved session...</p> : null}
            <div className="crm-demo-users">
              <strong>Demo users</strong>
              <span>admin@crm.local / admin123</span>
              <span>manager@crm.local / manager123</span>
              <span>viewer@crm.local / viewer123</span>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="landing crm-workspace">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">CR</div>
          <span>CRM Tool</span>
        </div>
        <div className="row topbar-actions">
          <span className="muted">{user.username}</span>
          <span className="pill">{user.role}</span>
          <span className={`pill ${status === "connected" ? "green" : status === "disconnected" ? "danger" : ""}`}>
            API {status}
          </span>
          <button type="button" className="secondary" onClick={onLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="crm-app-shell">
        <div className="crm-workspace-intro">
          <div>
            <span className="pill green">Logged in</span>
            <h1>CRM Workspace</h1>
            <p className="muted">Use quick navigation to move between CRM data, delivery controls, and reports.</p>
          </div>
        </div>
            <div className="row" style={{ marginBottom: "0.75rem", gap: "0.5rem", flexWrap: "wrap" }}>
              <button type="button" className="secondary" onClick={onAdminPing} disabled={!canTestAdmin}>
                Test Admin Endpoint
              </button>
            </div>
            <p className="muted">{adminMessage}</p>
          {canUseGlobalSearch ? (
            <div style={{ margin: "0.75rem 0" }}>
              <h2>Global Search</h2>
              <input
                type="text"
                placeholder="Search accounts, contacts, leads, opportunities"
                value={globalSearchQuery}
                onChange={(event) => setGlobalSearchQuery(event.target.value)}
                style={{ width: "420px", maxWidth: "100%", marginRight: "0.5rem" }}
              />
              <button onClick={() => void onRunGlobalSearch()}>Search</button>
              <p>{globalSearchMessage}</p>
              {isGlobalSearching ? <p>Searching...</p> : null}

              {globalSearchResults ? (
                <div style={{ display: "grid", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <p>
                    Accounts: {globalSearchResults.accounts.length} | Contacts:{" "}
                    {globalSearchResults.contacts.length} | Leads: {globalSearchResults.leads.length} |
                    Opportunities: {globalSearchResults.opportunities.length}
                  </p>
                  <table style={{ borderCollapse: "collapse", width: "100%" }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Entity</th>
                        <th style={{ textAlign: "left" }}>Record ID</th>
                        <th style={{ textAlign: "left" }}>Title</th>
                        <th style={{ textAlign: "left" }}>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ...globalSearchResults.accounts,
                        ...globalSearchResults.contacts,
                        ...globalSearchResults.leads,
                        ...globalSearchResults.opportunities
                      ].map((item) => (
                        <tr key={`${item.entity_type}-${item.record_id}`}>
                          <td>{item.entity_type}</td>
                          <td>{item.record_id}</td>
                          <td>{item.title}</td>
                          <td>{item.subtitle}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          ) : null}
          <section className="crm-quick-strip" aria-label="Quick navigation">
            {quickNavItems.map((item) => (
              <button
                key={`strip-${item.id}`}
                type="button"
                className={activeScreen === item.id ? "active" : ""}
                onClick={() => scrollToSection(item.id)}
              >
                <span style={{ background: screenVisuals[item.id]?.accent ?? "#64748b" }}>
                  {screenVisuals[item.id]?.badge ?? "SC"}
                </span>
                {item.label}
              </button>
            ))}
          </section>

          <div className="crm-layout-grid">
            <aside className="sidebar crm-sidebar-sticky">
              <strong>Quick Nav</strong>
              <div className="crm-sidebar-nav">
                {quickNavItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`role-card${activeScreen === item.id ? " active" : ""}`}
                    onClick={() => scrollToSection(item.id)}
                  >
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "1.5rem",
                        height: "1.5rem",
                        borderRadius: "999px",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        color: "#fff",
                        background: screenVisuals[item.id]?.accent ?? "#64748b"
                      }}
                    >
                      {screenVisuals[item.id]?.badge ?? "SC"}
                    </span>
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </aside>
            <div className="card crm-main-card">
              {activeScreenVisual ? (
                <div
                  className="crm-screen-header"
                  style={{
                    borderColor: `${activeScreenVisual.accent}55`,
                    boxShadow: `0 0 0 1px ${activeScreenVisual.accent}28 inset`
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "2rem",
                        height: "2rem",
                        borderRadius: "999px",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        color: "#fff",
                        background: activeScreenVisual.accent
                      }}
                    >
                      {activeScreenVisual.badge}
                    </span>
                    <div>
                      <h3 style={{ margin: 0 }}>{activeScreenVisual.title}</h3>
                      <p className="crm-screen-sub">{activeScreenVisual.subtitle}</p>
                    </div>
                  </div>
                </div>
              ) : null}
          {canViewReports && activeScreen === "reports-section" ? (
            <>
              <h2 id="reports-section">Dashboards & Reports</h2>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="date"
                  value={reportsDateFrom}
                  onChange={(event) => setReportsDateFrom(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <input
                  type="date"
                  value={reportsDateTo}
                  onChange={(event) => setReportsDateTo(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <input
                  type="text"
                  placeholder="owner_user_id (optional)"
                  value={reportsOwnerUserId}
                  onChange={(event) => setReportsOwnerUserId(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={reportsTeamId}
                  onChange={(event) => setReportsTeamId(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">all teams (optional)</option>
                  {teams.map((team) => (
                    <option key={team.team_id} value={team.team_id}>
                      {team.team_id} - {team.team_name}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadReports()}>Refresh Reports</button>
                <button onClick={() => void onExportReportCsv("opportunities")} style={{ marginLeft: "0.5rem" }}>
                  Export Opportunities CSV
                </button>
                <button onClick={() => void onExportReportCsv("leads")} style={{ marginLeft: "0.5rem" }}>
                  Export Leads CSV
                </button>
                <button onClick={() => void onExportReportCsv("tasks")} style={{ marginLeft: "0.5rem" }}>
                  Export Tasks CSV
                </button>
                <button onClick={onExportReportsExcel} style={{ marginLeft: "0.5rem" }}>
                  Download Reports Excel
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="new saved view name"
                  value={newReportViewName}
                  onChange={(event) => setNewReportViewName(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <button onClick={() => void onSaveCurrentReportView()}>Save Report View</button>
                <select
                  value={selectedReportViewId}
                  onChange={(event) => setSelectedReportViewId(event.target.value)}
                  style={{ marginLeft: "0.5rem", marginRight: "0.5rem" }}
                >
                  <option value="">select saved view</option>
                  {savedViews.map((view) => (
                    <option key={view.id} value={view.id}>
                      {view.name}
                    </option>
                  ))}
                </select>
                <button onClick={onApplySelectedReportView}>Apply</button>
                <input
                  type="text"
                  placeholder="rename selected view"
                  value={renameReportViewName}
                  onChange={(event) => setRenameReportViewName(event.target.value)}
                  style={{ marginLeft: "0.5rem", marginRight: "0.5rem" }}
                />
                <button onClick={() => void onRenameSelectedReportView()}>Rename</button>
                <button onClick={() => void onDeleteSelectedReportView()} style={{ marginLeft: "0.5rem" }}>
                  Delete
                </button>
                <p>{savedViewsMessage}</p>
              </div>
              <p>{reportsMessage}</p>
              {isReportsLoading ? <p>Loading dashboard reports...</p> : null}

              {salesDashboard ? (
                <div style={{ marginBottom: "1rem" }}>
                  <h3>Sales Dashboard</h3>
                  <p>Data as of: {salesDashboard.generated_on}</p>
                  <p>
                    Total opportunities: {salesDashboard.total_opportunities} | Pipeline value USD:{" "}
                    {salesDashboard.total_pipeline_value_usd}
                  </p>
                  <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: "0.75rem" }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Stage</th>
                        <th style={{ textAlign: "left" }}>Count</th>
                        <th style={{ textAlign: "left" }}>Value USD</th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesDashboard.by_stage.map((row) => (
                        <tr key={row.stage}>
                          <td>{row.stage}</td>
                          <td>{row.count}</td>
                          <td>{row.total_value_usd}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {leadDashboard ? (
                <div style={{ marginBottom: "1rem" }}>
                  <h3>Lead Dashboard</h3>
                  <p>Data as of: {leadDashboard.generated_on}</p>
                  <p>
                    Total leads: {leadDashboard.total_leads} | Converted: {leadDashboard.converted_leads} |
                    Conversion: {leadDashboard.conversion_rate_pct}%
                  </p>
                  <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: "0.75rem" }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Source</th>
                        <th style={{ textAlign: "left" }}>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leadDashboard.by_source.map((row) => (
                        <tr key={row.source}>
                          <td>{row.source}</td>
                          <td>{row.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {performanceDashboard ? (
                <div style={{ marginBottom: "1rem" }}>
                  <h3>Performance Dashboard</h3>
                  <p>Data as of: {performanceDashboard.generated_on}</p>
                  <table style={{ borderCollapse: "collapse", width: "100%" }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Owner</th>
                        <th style={{ textAlign: "left" }}>Open Opps</th>
                        <th style={{ textAlign: "left" }}>Won</th>
                        <th style={{ textAlign: "left" }}>Lost</th>
                        <th style={{ textAlign: "left" }}>Win Rate</th>
                        <th style={{ textAlign: "left" }}>Tasks</th>
                        <th style={{ textAlign: "left" }}>Task Completion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {performanceDashboard.owner_metrics.map((row) => (
                        <tr key={row.owner_user_id}>
                          <td>{row.owner_user_id}</td>
                          <td>{row.open_opportunities}</td>
                          <td>{row.won_opportunities}</td>
                          <td>{row.lost_opportunities}</td>
                          <td>{row.win_rate_pct}%</td>
                          <td>{row.total_tasks}</td>
                          <td>{row.task_completion_rate_pct}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {projectControlDashboard ? (
                <div style={{ marginBottom: "1rem" }}>
                  <h3>Project Control Dashboard (Visibility V1)</h3>
                  <p>
                    Generated on: {projectControlDashboard.generated_on} | Data as of:{" "}
                    {projectControlDashboard.data_as_of}
                  </p>
                  <p>
                    Renewal runway: 30d {projectControlDashboard.renewal_runway.expiring_in_30_days} | 60d{" "}
                    {projectControlDashboard.renewal_runway.expiring_in_60_days} | 90d{" "}
                    {projectControlDashboard.renewal_runway.expiring_in_90_days}
                  </p>
                  <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: "0.75rem" }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Project Status</th>
                        <th style={{ textAlign: "left" }}>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projectControlDashboard.by_project_status.map((row) => (
                        <tr key={row.status}>
                          <td>{row.status}</td>
                          <td>{row.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: "0.75rem" }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Risk Status</th>
                        <th style={{ textAlign: "left" }}>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projectControlDashboard.by_project_risk.map((row) => (
                        <tr key={row.risk_status}>
                          <td>{row.risk_status}</td>
                          <td>{row.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: "0.75rem" }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Project</th>
                        <th style={{ textAlign: "left" }}>Variance %</th>
                        <th style={{ textAlign: "left" }}>Flag</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projectControlDashboard.top_variance_projects.map((row) => (
                        <tr key={row.project_id}>
                          <td>
                            {row.project_id} - {row.project_name}
                          </td>
                          <td>{row.variance_pct}%</td>
                          <td>{row.variance_flag}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <table style={{ borderCollapse: "collapse", width: "100%" }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: "left" }}>Vendor</th>
                        <th style={{ textAlign: "left" }}>Risk Tier</th>
                        <th style={{ textAlign: "left" }}>Active Contracts</th>
                        <th style={{ textAlign: "left" }}>Contract Value USD</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projectControlDashboard.vendor_risk_concentration.map((row) => (
                        <tr key={row.vendor_id}>
                          <td>
                            {row.vendor_id} - {row.display_name}
                          </td>
                          <td>{row.risk_tier}</td>
                          <td>{row.active_contract_count}</td>
                          <td>{row.total_contract_value_usd}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
              {canManageLeads ? (
                <div className="card" style={{ marginBottom: "1rem" }}>
                  <h3>Bulk Actions</h3>
                  <p>Update leads, opportunities, or tasks by ID with record-level result details.</p>
                  <select
                    value={bulkEntityType}
                    onChange={(event) =>
                      setBulkEntityType(event.target.value as "lead" | "opportunity" | "task")
                    }
                    style={{ marginRight: "0.5rem" }}
                  >
                    <option value="lead">lead</option>
                    <option value="opportunity">opportunity</option>
                    <option value="task">task</option>
                  </select>
                  <input
                    type="text"
                    placeholder="status (optional)"
                    value={bulkStatus}
                    onChange={(event) => setBulkStatus(event.target.value)}
                    style={{ marginRight: "0.5rem" }}
                  />
                  <input
                    type="text"
                    placeholder="owner_user_id (optional)"
                    value={bulkOwnerUserId}
                    onChange={(event) => setBulkOwnerUserId(event.target.value)}
                    style={{ marginRight: "0.5rem" }}
                  />
                  {bulkEntityType === "opportunity" ? (
                    <>
                      <input
                        type="text"
                        placeholder="stage (optional)"
                        value={bulkStage}
                        onChange={(event) => setBulkStage(event.target.value)}
                        style={{ marginRight: "0.5rem" }}
                      />
                      <input
                        type="text"
                        placeholder="loss_reason (required if status=lost)"
                        value={bulkLossReason}
                        onChange={(event) => setBulkLossReason(event.target.value)}
                        style={{ marginRight: "0.5rem" }}
                      />
                    </>
                  ) : null}
                  <div style={{ marginTop: "0.5rem" }}>
                    <textarea
                      placeholder="record IDs separated by comma or new line"
                      value={bulkRecordIds}
                      onChange={(event) => setBulkRecordIds(event.target.value)}
                      rows={4}
                      style={{ width: "100%", maxWidth: "700px" }}
                    />
                  </div>
                  <button onClick={() => void onRunBulkUpdate()} style={{ marginTop: "0.5rem" }}>
                    Run Bulk Update
                  </button>
                  <p>{bulkMessage}</p>
                  {bulkResult ? (
                    <table style={{ borderCollapse: "collapse", width: "100%" }}>
                      <thead>
                        <tr>
                          <th style={{ textAlign: "left" }}>Record ID</th>
                          <th style={{ textAlign: "left" }}>Success</th>
                          <th style={{ textAlign: "left" }}>Message</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bulkResult.results.map((item) => (
                          <tr key={item.record_id}>
                            <td>{item.record_id}</td>
                            <td>{item.success ? "yes" : "no"}</td>
                            <td>{item.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}
          {canViewAuditLogs && activeScreen === "audit-logs-section" ? (
            <>
              <h2 id="audit-logs-section">Audit Logs</h2>
              <div style={{ marginBottom: "1rem" }}>
                <select
                  value={auditEntityTypeFilter}
                  onChange={(event) => setAuditEntityTypeFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All entity types</option>
                  <option value="account">account</option>
                  <option value="task">task</option>
                  <option value="project">project</option>
                  <option value="contract">contract</option>
                  <option value="lead">lead</option>
                  <option value="opportunity">opportunity</option>
                </select>
                <input
                  type="text"
                  placeholder="entity_id (optional)"
                  value={auditEntityIdFilter}
                  onChange={(event) => setAuditEntityIdFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <input
                  type="text"
                  placeholder="changed_by (optional)"
                  value={auditChangedByFilter}
                  onChange={(event) => setAuditChangedByFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <button onClick={() => void loadAuditLogs()}>Refresh Audit Logs</button>
                <button onClick={onExportAuditLogsExcel} style={{ marginLeft: "0.5rem" }}>
                  Download Audit Excel
                </button>
              </div>
              <p>{auditLogsMessage}</p>
              {isAuditLogsLoading ? <p>Loading audit logs...</p> : null}
              {auditLogs.length > 0 ? (
                <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: "1rem" }}>
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left" }}>When</th>
                      <th style={{ textAlign: "left" }}>User</th>
                      <th style={{ textAlign: "left" }}>Entity</th>
                      <th style={{ textAlign: "left" }}>Field</th>
                      <th style={{ textAlign: "left" }}>Old</th>
                      <th style={{ textAlign: "left" }}>New</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((row) => (
                      <tr key={row.id}>
                        <td>{new Date(row.changed_at).toLocaleString()}</td>
                        <td>{row.changed_by}</td>
                        <td>
                          {row.entity_type}:{row.entity_id}
                        </td>
                        <td>{row.field_name}</td>
                        <td>{row.old_value ?? "-"}</td>
                        <td>{row.new_value ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </>
          ) : null}
          {canTestAdmin && activeScreen === "admin-users-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="admin-users-section" style={{ margin: 0 }}>
                  Admin Users
                </h2>
                {activeCreateForm !== "admin-users-section" ? (
                  <button onClick={() => setActiveCreateForm("admin-users-section")}>New User</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <label>
                  <input
                    type="checkbox"
                    checked={includeInactive}
                    onChange={(event) => setIncludeInactive(event.target.checked)}
                  />{" "}
                  Include inactive users
                </label>
                <button onClick={() => void loadAdminUsers()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Users
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Users Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadAdminUsers()}>Refresh Graphs</button>
                    <button onClick={onExportAdminUsersExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Role Distribution"
                    rows={adminUsersAnalytics.roleCounts}
                    barColor="#5b21b6"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Status Distribution"
                    rows={adminUsersAnalytics.statusCounts}
                    barColor="#0f766e"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {activeCreateForm === "admin-users-section" ? (
                <form onSubmit={onCreateUser} style={{ display: "grid", gap: "0.5rem", maxWidth: 360 }}>
                  <input
                    type="email"
                    placeholder="email"
                    value={newEmail}
                    onChange={(event) => setNewEmail(event.target.value)}
                  />
                  <input
                    type="password"
                    placeholder="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                  <select value={newRole} onChange={(event) => setNewRole(event.target.value)}>
                    <option value="admin">admin</option>
                    <option value="manager">manager</option>
                    <option value="viewer">viewer</option>
                  </select>
                  <label>
                    <input
                      type="checkbox"
                      checked={newIsActive}
                      onChange={(event) => setNewIsActive(event.target.checked)}
                    />{" "}
                    Active
                  </label>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="submit">Create User</button>
                    <button type="button" onClick={() => setActiveCreateForm(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              ) : null}

              <p>{usersMessage}</p>
              {isUsersLoading ? <p>Loading users...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Email</th>
                    <th style={{ textAlign: "left" }}>Role</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.map((adminUser) => (
                    <tr key={adminUser.id}>
                      <td>{adminUser.id}</td>
                      <td>{adminUser.email}</td>
                      <td>{adminUser.role}</td>
                      <td>{adminUser.is_active ? "active" : "inactive"}</td>
                      <td>
                        <button
                          onClick={() => {
                            const newUserRole = window.prompt("Enter new role", adminUser.role);
                            if (newUserRole) {
                              void onUpdateUserRole(adminUser.id, newUserRole);
                            }
                          }}
                        >
                          Update Role
                        </button>
                        <button
                          onClick={() => void onToggleUserStatus(adminUser)}
                          style={{ marginLeft: "0.5rem" }}
                        >
                          {adminUser.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewAccounts && activeScreen === "accounts-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="accounts-section" style={{ margin: 0 }}>
                  Accounts
                </h2>
                {canManageAccounts && activeCreateForm !== "accounts-section" ? (
                  <button onClick={() => setActiveCreateForm("accounts-section")}>New Account</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/name/industry/country"
                  value={accountsQuery}
                  onChange={(event) => setAccountsQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select value={accountsStatus} onChange={(event) => setAccountsStatus(event.target.value)}>
                  <option value="">All statuses</option>
                  {ACCOUNT_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadAccounts()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Accounts
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Accounts Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadAccounts()}>Refresh Graphs</button>
                    <button onClick={onExportAccountsExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={accountsAnalytics.statusCounts}
                    barColor="#1d4ed8"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Region Distribution"
                    rows={accountsAnalytics.regionCounts}
                    barColor="#7c3aed"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageAccounts ? (
                activeCreateForm === "accounts-section" ? (
                <form
                  onSubmit={onCreateAccount}
                  style={{
                    display: "grid",
                    gap: "0.5rem",
                    maxWidth: 420,
                    marginBottom: "1rem"
                  }}
                >
                  <input
                    type="text"
                    placeholder="account_id"
                    value={newAccountId}
                    onChange={(event) => setNewAccountId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="account_name"
                    value={newAccountName}
                    onChange={(event) => setNewAccountName(event.target.value)}
                  />
                  <select value={newIndustry} onChange={(event) => setNewIndustry(event.target.value)}>
                    {INDUSTRY_OPTIONS.map((industryOption) => (
                      <option key={industryOption} value={industryOption}>
                        {industryOption}
                      </option>
                    ))}
                  </select>
                  <select value={newSegment} onChange={(event) => setNewSegment(event.target.value)}>
                    {ACCOUNT_SEGMENT_OPTIONS.map((segmentOption) => (
                      <option key={segmentOption} value={segmentOption}>
                        {segmentOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="owner_user_id"
                    value={newOwnerUserId}
                    onChange={(event) => setNewOwnerUserId(event.target.value)}
                  />
                  <select value={newRegion} onChange={(event) => setNewRegion(event.target.value)}>
                    {REGION_OPTIONS.map((regionOption) => (
                      <option key={regionOption} value={regionOption}>
                        {regionOption}
                      </option>
                    ))}
                  </select>
                  <select value={newCountry} onChange={(event) => setNewCountry(event.target.value)}>
                    {COUNTRY_OPTIONS.map((countryOption) => (
                      <option key={countryOption} value={countryOption}>
                        {countryOption}
                      </option>
                    ))}
                  </select>
                  <select value={newAccountStatus} onChange={(event) => setNewAccountStatus(event.target.value)}>
                    {ACCOUNT_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="annual_revenue_usd"
                    value={newAnnualRevenue}
                    onChange={(event) => setNewAnnualRevenue(event.target.value)}
                  />
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="submit">Create Account</button>
                    <button type="button" onClick={() => setActiveCreateForm(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
                ) : null
              ) : null}

              <p>{accountsMessage}</p>
              {isAccountsLoading ? <p>Loading accounts...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Name</th>
                    <th style={{ textAlign: "left" }}>Industry</th>
                    <th style={{ textAlign: "left" }}>Owner</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Revenue (USD)</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => (
                    <tr key={account.account_id}>
                      <td>{account.account_id}</td>
                      <td>{account.account_name}</td>
                      <td>{account.industry}</td>
                      <td>{account.owner_user_id}</td>
                      <td>{account.status}</td>
                      <td>{account.annual_revenue_usd}</td>
                      <td>
                        {canManageAccounts ? (
                          <button onClick={() => void onQuickUpdateAccountStatus(account)}>
                            Toggle Status
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewContacts && activeScreen === "contacts-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="contacts-section" style={{ margin: 0 }}>
                  Contacts
                </h2>
                {canManageContacts && hasAccounts && activeCreateForm !== "contacts-section" ? (
                  <button onClick={() => setActiveCreateForm("contacts-section")}>New Contact</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/name/email"
                  value={contactsQuery}
                  onChange={(event) => setContactsQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={contactsAccountFilter}
                  onChange={(event) => setContactsAccountFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All accounts</option>
                  {accounts.map((account) => (
                    <option key={account.account_id} value={account.account_id}>
                      {account.account_id} - {account.account_name}
                    </option>
                  ))}
                </select>
                <select value={contactsStatus} onChange={(event) => setContactsStatus(event.target.value)}>
                  <option value="">All statuses</option>
                  {CONTACT_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadContacts()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Contacts
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Contacts Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadContacts()}>Refresh Graphs</button>
                    <button onClick={onExportContactsExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={contactsAnalytics.statusCounts}
                    barColor="#0f766e"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Top Owners"
                    rows={contactsAnalytics.ownerCounts}
                    barColor="#b45309"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageContacts ? (
                hasAccounts ? (
                  activeCreateForm === "contacts-section" ? (
                  <form
                    onSubmit={onCreateContact}
                    style={{
                      display: "grid",
                      gap: "0.5rem",
                      maxWidth: 420,
                      marginBottom: "1rem"
                    }}
                  >
                    <input
                      type="text"
                      placeholder="contact_id"
                      value={newContactId}
                      onChange={(event) => setNewContactId(event.target.value)}
                    />
                    <select
                      value={newContactAccountId}
                      onChange={(event) => setNewContactAccountId(event.target.value)}
                    >
                      {accounts.map((account) => (
                        <option key={account.account_id} value={account.account_id}>
                          {account.account_id} - {account.account_name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="first_name"
                      value={newContactFirstName}
                      onChange={(event) => setNewContactFirstName(event.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="last_name"
                      value={newContactLastName}
                      onChange={(event) => setNewContactLastName(event.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="title"
                      value={newContactTitle}
                      onChange={(event) => setNewContactTitle(event.target.value)}
                    />
                    <input
                      type="email"
                      placeholder="email"
                      value={newContactEmail}
                      onChange={(event) => setNewContactEmail(event.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="phone"
                      value={newContactPhone}
                      onChange={(event) => setNewContactPhone(event.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="owner_user_id"
                      value={newContactOwnerUserId}
                      onChange={(event) => setNewContactOwnerUserId(event.target.value)}
                    />
                    <select value={newContactStatus} onChange={(event) => setNewContactStatus(event.target.value)}>
                      {CONTACT_STATUS_OPTIONS.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button type="submit">Create Contact</button>
                      <button type="button" onClick={() => setActiveCreateForm(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                  ) : null
                ) : (
                  <p>
                    Create at least one account before adding contacts.
                    <button onClick={() => scrollToSection("accounts-section")} style={{ marginLeft: "0.5rem" }}>
                      Go to Accounts
                    </button>
                  </p>
                )
              ) : null}

              <p>{contactsMessage}</p>
              {isContactsLoading ? <p>Loading contacts...</p> : null}
              {selectedContactDetails ? (
                <section className="crm-detail-panel" aria-label="Contact details">
                  <div className="row between">
                    <div>
                      <span className="pill">{selectedContactDetails.contact.status}</span>
                      <h3>
                        {selectedContactDetails.contact.first_name} {selectedContactDetails.contact.last_name}
                      </h3>
                      <p className="muted">
                        {selectedContactDetails.contact.title} · {selectedContactDetails.contact.email} ·{" "}
                        {selectedContactDetails.contact.phone}
                      </p>
                    </div>
                    <button type="button" className="secondary" onClick={() => setSelectedContactId(null)}>
                      Close
                    </button>
                  </div>

                  <div className="crm-detail-grid">
                    <div>
                      <strong>Contact Profile</strong>
                      <dl>
                        <dt>Contact ID</dt>
                        <dd>{selectedContactDetails.contact.contact_id}</dd>
                        <dt>Reports / Owner</dt>
                        <dd>{selectedContactDetails.contact.owner_user_id}</dd>
                        <dt>Created</dt>
                        <dd>{selectedContactDetails.contact.created_at}</dd>
                        <dt>Status</dt>
                        <dd>{selectedContactDetails.contact.status}</dd>
                      </dl>
                    </div>

                    <div>
                      <strong>Account</strong>
                      {selectedContactDetails.account ? (
                        <dl>
                          <dt>Name</dt>
                          <dd>{selectedContactDetails.account.account_name}</dd>
                          <dt>Account ID</dt>
                          <dd>{selectedContactDetails.account.account_id}</dd>
                          <dt>Owner</dt>
                          <dd>{selectedContactDetails.account.owner_user_id}</dd>
                          <dt>Industry</dt>
                          <dd>{selectedContactDetails.account.industry}</dd>
                          <dt>Region</dt>
                          <dd>
                            {selectedContactDetails.account.region}, {selectedContactDetails.account.country}
                          </dd>
                        </dl>
                      ) : (
                        <p className="muted">No account record loaded for this contact.</p>
                      )}
                    </div>

                    <div>
                      <strong>Assignments & Allocation</strong>
                      <p className="muted">
                        Total direct allocation: {selectedContactDetails.totalAllocation.toFixed(2)}%
                      </p>
                      {selectedContactDetails.directAssignments.length ? (
                        <table>
                          <thead>
                            <tr>
                              <th>Assignment</th>
                              <th>Project</th>
                              <th>Role</th>
                              <th>Allocation</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedContactDetails.directAssignments.map((assignment) => (
                              <tr key={assignment.assignment_id}>
                                <td>{assignment.assignment_id}</td>
                                <td>{assignment.project_id}</td>
                                <td>{assignment.role_on_project}</td>
                                <td>{assignment.allocation_pct}%</td>
                                <td>{assignment.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      ) : (
                        <p className="muted">No direct assignments found for this contact ID.</p>
                      )}
                    </div>

                    <div>
                      <strong>Cascading Activity</strong>
                      <dl>
                        <dt>Account contacts</dt>
                        <dd>{selectedContactDetails.accountContacts.length}</dd>
                        <dt>Converted leads</dt>
                        <dd>{selectedContactDetails.convertedLeads.length}</dd>
                        <dt>Account leads</dt>
                        <dd>{selectedContactDetails.accountLeads.length}</dd>
                        <dt>Primary opportunities</dt>
                        <dd>{selectedContactDetails.primaryOpportunities.length}</dd>
                        <dt>Account opportunities</dt>
                        <dd>{selectedContactDetails.accountOpportunities.length}</dd>
                        <dt>Related tasks</dt>
                        <dd>{selectedContactDetails.relatedTasks.length}</dd>
                      </dl>
                    </div>
                  </div>

                  <div className="crm-detail-grid compact">
                    <div>
                      <strong>Primary Opportunities</strong>
                      {selectedContactDetails.primaryOpportunities.length ? (
                        <ul>
                          {selectedContactDetails.primaryOpportunities.map((opportunity) => (
                            <li key={opportunity.opportunity_id}>
                              {opportunity.opportunity_name} · {opportunity.stage} · {opportunity.status} ·{" "}
                              {formatCurrency(Number(opportunity.value_usd || 0))}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="muted">No primary opportunities.</p>
                      )}
                    </div>

                    <div>
                      <strong>Related Tasks</strong>
                      {selectedContactDetails.relatedTasks.length ? (
                        <ul>
                          {selectedContactDetails.relatedTasks.map((task) => (
                            <li key={task.task_id}>
                              {task.title} · {task.priority} · {task.status} · due {task.due_date}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="muted">No related tasks.</p>
                      )}
                    </div>
                  </div>
                </section>
              ) : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Account</th>
                    <th style={{ textAlign: "left" }}>Name</th>
                    <th style={{ textAlign: "left" }}>Email</th>
                    <th style={{ textAlign: "left" }}>Owner</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((contact) => (
                    <tr key={contact.contact_id}>
                      <td>{contact.contact_id}</td>
                      <td>{contact.account_id}</td>
                      <td>
                        {contact.first_name} {contact.last_name}
                      </td>
                      <td>{contact.email}</td>
                      <td>{contact.owner_user_id}</td>
                      <td>{contact.status}</td>
                      <td>
                        <button type="button" onClick={() => setSelectedContactId(contact.contact_id)}>
                          View Details
                        </button>
                        {canManageContacts ? (
                          <button
                            type="button"
                            className="secondary"
                            onClick={() => void onQuickToggleContactStatus(contact)}
                            style={{ marginLeft: "0.5rem" }}
                          >
                            Toggle
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewLeads && activeScreen === "leads-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="leads-section" style={{ margin: 0 }}>
                  Leads
                </h2>
                {canManageLeads && activeCreateForm !== "leads-section" ? (
                  <button onClick={() => setActiveCreateForm("leads-section")}>New Lead</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/name/company/email"
                  value={leadsQuery}
                  onChange={(event) => setLeadsQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={leadsAccountFilter}
                  onChange={(event) => setLeadsAccountFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All accounts</option>
                  {accounts.map((account) => (
                    <option key={account.account_id} value={account.account_id}>
                      {account.account_id} - {account.account_name}
                    </option>
                  ))}
                </select>
                <select value={leadsStatus} onChange={(event) => setLeadsStatus(event.target.value)}>
                  <option value="">All statuses</option>
                  {LEAD_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadLeads()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Leads
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Leads Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadLeads()}>Refresh Graphs</button>
                    <button onClick={onExportLeadsExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={leadsAnalytics.statusCounts}
                    barColor="#dc2626"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Source Distribution"
                    rows={leadsAnalytics.sourceCounts}
                    barColor="#2563eb"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageLeads ? (
                activeCreateForm === "leads-section" ? (
                <form
                  onSubmit={onCreateLead}
                  style={{
                    display: "grid",
                    gap: "0.5rem",
                    maxWidth: 420,
                    marginBottom: "1rem"
                  }}
                >
                  <input
                    type="text"
                    placeholder="lead_id"
                    value={newLeadId}
                    onChange={(event) => setNewLeadId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="lead_name"
                    value={newLeadName}
                    onChange={(event) => setNewLeadName(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="company_name"
                    value={newLeadCompanyName}
                    onChange={(event) => setNewLeadCompanyName(event.target.value)}
                  />
                  <input
                    type="email"
                    placeholder="email"
                    value={newLeadEmail}
                    onChange={(event) => setNewLeadEmail(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="phone"
                    value={newLeadPhone}
                    onChange={(event) => setNewLeadPhone(event.target.value)}
                  />
                  <select value={newLeadSource} onChange={(event) => setNewLeadSource(event.target.value)}>
                    {LEAD_SOURCE_OPTIONS.map((sourceOption) => (
                      <option key={sourceOption} value={sourceOption}>
                        {sourceOption}
                      </option>
                    ))}
                  </select>
                  <select value={newLeadStatus} onChange={(event) => setNewLeadStatus(event.target.value)}>
                    {LEAD_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="score (0-100)"
                    value={newLeadScore}
                    onChange={(event) => setNewLeadScore(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="owner_user_id"
                    value={newLeadOwnerUserId}
                    onChange={(event) => setNewLeadOwnerUserId(event.target.value)}
                  />
                  <select
                    value={newLeadAccountId}
                    onChange={(event) => setNewLeadAccountId(event.target.value)}
                  >
                    <option value="">No linked account</option>
                    {accounts.map((account) => (
                      <option key={account.account_id} value={account.account_id}>
                        {account.account_id} - {account.account_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newLeadConvertedContactId}
                    onChange={(event) => setNewLeadConvertedContactId(event.target.value)}
                  >
                    <option value="">No converted contact</option>
                    {contacts.map((contact) => (
                      <option key={contact.contact_id} value={contact.contact_id}>
                        {contact.contact_id} - {contact.first_name} {contact.last_name}
                      </option>
                    ))}
                  </select>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="submit">Create Lead</button>
                    <button type="button" onClick={() => setActiveCreateForm(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
                ) : null
              ) : null}

              <p>{leadsMessage}</p>
              {isLeadsLoading ? <p>Loading leads...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Lead Name</th>
                    <th style={{ textAlign: "left" }}>Company</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Score</th>
                    <th style={{ textAlign: "left" }}>Account</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <tr key={lead.lead_id}>
                      <td>{lead.lead_id}</td>
                      <td>{lead.lead_name}</td>
                      <td>{lead.company_name}</td>
                      <td>{lead.status}</td>
                      <td>{lead.score}</td>
                      <td>{lead.account_id ?? "-"}</td>
                      <td>
                        {canManageLeads ? (
                          <>
                            <button onClick={() => void onQuickUpdateLeadStatus(lead)}>
                              Toggle New/Working
                            </button>
                            <button
                              onClick={() => void onConvertLead(lead)}
                              disabled={lead.status !== "qualified" || lead.converted_at !== null}
                              style={{ marginLeft: "0.5rem" }}
                            >
                              Convert
                            </button>
                          </>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewOpportunities && activeScreen === "opportunities-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="opportunities-section" style={{ margin: 0 }}>
                  Opportunities
                </h2>
                {canManageOpportunities &&
                hasAccounts &&
                hasContacts &&
                activeCreateForm !== "opportunities-section" ? (
                  <button onClick={() => setActiveCreateForm("opportunities-section")}>New Opportunity</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/name/owner"
                  value={opportunitiesQuery}
                  onChange={(event) => setOpportunitiesQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={opportunitiesAccountFilter}
                  onChange={(event) => setOpportunitiesAccountFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All accounts</option>
                  {accounts.map((account) => (
                    <option key={account.account_id} value={account.account_id}>
                      {account.account_id} - {account.account_name}
                    </option>
                  ))}
                </select>
                <select
                  value={opportunitiesStatus}
                  onChange={(event) => setOpportunitiesStatus(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All statuses</option>
                  {OPPORTUNITY_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <select value={opportunitiesStage} onChange={(event) => setOpportunitiesStage(event.target.value)}>
                  <option value="">All stages</option>
                  {OPPORTUNITY_STAGE_OPTIONS.map((stageOption) => (
                    <option key={stageOption} value={stageOption}>
                      {stageOption}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadOpportunities()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Opportunities
                </button>
                <button onClick={onExportOpportunitiesExcel} style={{ marginLeft: "0.5rem" }}>
                  Download Excel
                </button>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "0.6rem",
                  marginBottom: "1rem"
                }}
              >
                <div style={{ border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "8px", padding: "0.6rem" }}>
                  <small>Total Deals</small>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>{opportunitiesAnalytics.total}</div>
                </div>
                <div style={{ border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "8px", padding: "0.6rem" }}>
                  <small>Open</small>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "#1d4ed8" }}>
                    {opportunitiesAnalytics.openDeals}
                  </div>
                </div>
                <div style={{ border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "8px", padding: "0.6rem" }}>
                  <small>Won</small>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "#15803d" }}>
                    {opportunitiesAnalytics.wonDeals}
                  </div>
                </div>
                <div style={{ border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "8px", padding: "0.6rem" }}>
                  <small>Win Rate</small>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>{opportunitiesAnalytics.winRatePct}%</div>
                </div>
                <div style={{ border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "8px", padding: "0.6rem" }}>
                  <small>Pipeline Value</small>
                  <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                    {formatCurrency(opportunitiesAnalytics.totalValue)}
                  </div>
                </div>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "0.5rem"
                  }}
                >
                  <strong>Opportunity Graphs</strong>
                  <button onClick={() => void loadOpportunities()}>Refresh Graphs</button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.7rem" }}>
                  <div style={{ border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "8px", padding: "0.7rem" }}>
                    <strong style={{ display: "block", marginBottom: "0.5rem" }}>Stage Distribution</strong>
                    <div style={{ display: "grid", gap: "0.35rem" }}>
                      {opportunitiesAnalytics.stageCounts.map((row) => (
                        <div
                          key={row.stage}
                          style={{ display: "grid", gridTemplateColumns: "120px minmax(0,1fr) 32px", gap: "0.5rem" }}
                        >
                          <span style={{ textTransform: "capitalize" }}>{row.stage.replace("_", " ")}</span>
                          <div
                            style={{ background: "rgba(99, 102, 241, 0.25)", borderRadius: "999px", overflow: "hidden", height: "14px" }}
                          >
                            <div
                              style={{
                                width: `${(row.count / opportunitiesAnalytics.maxStageCount) * 100}%`,
                                background: "#4f46e5",
                                height: "100%"
                              }}
                            />
                          </div>
                          <strong>{row.count}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ border: "1px solid rgba(255, 255, 255, 0.12)", borderRadius: "8px", padding: "0.7rem" }}>
                    <strong style={{ display: "block", marginBottom: "0.5rem" }}>Status Distribution</strong>
                    <div style={{ display: "grid", gap: "0.35rem" }}>
                      {opportunitiesAnalytics.statusCounts.map((row) => (
                        <div
                          key={row.status}
                          style={{ display: "grid", gridTemplateColumns: "120px minmax(0,1fr) 32px", gap: "0.5rem" }}
                        >
                          <span style={{ textTransform: "capitalize" }}>{row.status}</span>
                          <div
                            style={{ background: "rgba(34, 197, 94, 0.2)", borderRadius: "999px", overflow: "hidden", height: "14px" }}
                          >
                            <div
                              style={{
                                width: `${(row.count / opportunitiesAnalytics.maxStatusCount) * 100}%`,
                                background: "#16a34a",
                                height: "100%"
                              }}
                            />
                          </div>
                          <strong>{row.count}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {canManageOpportunities ? (
                hasAccounts && hasContacts ? (
                  activeCreateForm === "opportunities-section" ? (
                  <form
                    onSubmit={onCreateOpportunity}
                    style={{
                      display: "grid",
                      gap: "0.5rem",
                      maxWidth: 420,
                      marginBottom: "1rem"
                    }}
                  >
                    <input
                      type="text"
                      placeholder="opportunity_id"
                      value={newOpportunityId}
                      onChange={(event) => setNewOpportunityId(event.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="opportunity_name"
                      value={newOpportunityName}
                      onChange={(event) => setNewOpportunityName(event.target.value)}
                    />
                    <select
                      value={newOpportunityAccountId}
                      onChange={(event) => setNewOpportunityAccountId(event.target.value)}
                    >
                      {accounts.map((account) => (
                        <option key={account.account_id} value={account.account_id}>
                          {account.account_id} - {account.account_name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newOpportunityContactId}
                      onChange={(event) => setNewOpportunityContactId(event.target.value)}
                    >
                      {contacts.map((contact) => (
                        <option key={contact.contact_id} value={contact.contact_id}>
                          {contact.contact_id} - {contact.first_name} {contact.last_name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="owner_user_id"
                      value={newOpportunityOwnerUserId}
                      onChange={(event) => setNewOpportunityOwnerUserId(event.target.value)}
                    />
                    <select
                      value={newOpportunityStage}
                      onChange={(event) => setNewOpportunityStage(event.target.value)}
                    >
                      {OPPORTUNITY_STAGE_OPTIONS.map((stageOption) => (
                        <option key={stageOption} value={stageOption}>
                          {stageOption}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newOpportunityStatus}
                      onChange={(event) => setNewOpportunityStatus(event.target.value)}
                    >
                      {OPPORTUNITY_STATUS_OPTIONS.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="loss_reason (required if lost)"
                      value={newOpportunityLossReason}
                      onChange={(event) => setNewOpportunityLossReason(event.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="value_usd"
                      value={newOpportunityValueUsd}
                      onChange={(event) => setNewOpportunityValueUsd(event.target.value)}
                    />
                    <input
                      type="text"
                      placeholder="probability"
                      value={newOpportunityProbability}
                      onChange={(event) => setNewOpportunityProbability(event.target.value)}
                    />
                    <input
                      type="date"
                      value={newOpportunityExpectedCloseDate}
                      onChange={(event) => setNewOpportunityExpectedCloseDate(event.target.value)}
                    />
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button type="submit">Create Opportunity</button>
                      <button type="button" onClick={() => setActiveCreateForm(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                  ) : null
                ) : (
                  <p>
                    Create at least one account and one contact before adding opportunities.
                    <button onClick={() => scrollToSection("accounts-section")} style={{ marginLeft: "0.5rem" }}>
                      Go to Accounts
                    </button>
                    <button onClick={() => scrollToSection("contacts-section")} style={{ marginLeft: "0.5rem" }}>
                      Go to Contacts
                    </button>
                  </p>
                )
              ) : null}

              <p>{opportunitiesMessage}</p>
              {isOpportunitiesLoading ? <p>Loading opportunities...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Name</th>
                    <th style={{ textAlign: "left" }}>Account</th>
                    <th style={{ textAlign: "left" }}>Contact</th>
                    <th style={{ textAlign: "left" }}>Stage</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Value USD</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {opportunities.map((opportunity) => (
                    <tr key={opportunity.opportunity_id}>
                      <td>{opportunity.opportunity_id}</td>
                      <td>{opportunity.opportunity_name}</td>
                      <td>{opportunity.account_id}</td>
                      <td>{opportunity.primary_contact_id}</td>
                      <td>{opportunity.stage}</td>
                      <td>{opportunity.status}</td>
                      <td>{opportunity.value_usd}</td>
                      <td>
                        {canManageOpportunities ? (
                          <button onClick={() => void onQuickUpdateOpportunityStatus(opportunity)}>
                            Toggle Open/Won
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewTasks && activeScreen === "tasks-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="tasks-section" style={{ margin: 0 }}>
                  Tasks
                </h2>
                {canManageTasks && activeCreateForm !== "tasks-section" ? (
                  <button onClick={() => setActiveCreateForm("tasks-section")}>New Task</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/title/entity id"
                  value={tasksQuery}
                  onChange={(event) => setTasksQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={tasksStatus}
                  onChange={(event) => setTasksStatus(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All statuses</option>
                  {TASK_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <select
                  value={tasksPriority}
                  onChange={(event) => setTasksPriority(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All priorities</option>
                  {TASK_PRIORITY_OPTIONS.map((priorityOption) => (
                    <option key={priorityOption} value={priorityOption}>
                      {priorityOption}
                    </option>
                  ))}
                </select>
                <select value={tasksEntityType} onChange={(event) => setTasksEntityType(event.target.value)}>
                  <option value="">All entity types</option>
                  {TASK_ENTITY_TYPE_OPTIONS.map((entityTypeOption) => (
                    <option key={entityTypeOption} value={entityTypeOption}>
                      {entityTypeOption}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadTasks()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Tasks
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Tasks Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadTasks()}>Refresh Graphs</button>
                    <button onClick={onExportTasksExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={tasksAnalytics.statusCounts}
                    barColor="#0f766e"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Priority Distribution"
                    rows={tasksAnalytics.priorityCounts}
                    barColor="#c2410c"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageTasks ? (
                activeCreateForm === "tasks-section" ? (
                <form
                  onSubmit={onCreateTask}
                  style={{
                    display: "grid",
                    gap: "0.5rem",
                    maxWidth: 420,
                    marginBottom: "1rem"
                  }}
                >
                  <input
                    type="text"
                    placeholder="task_id"
                    value={newTaskId}
                    onChange={(event) => setNewTaskId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="title"
                    value={newTaskTitle}
                    onChange={(event) => setNewTaskTitle(event.target.value)}
                  />
                  <select value={newTaskEntityType} onChange={(event) => setNewTaskEntityType(event.target.value)}>
                    {TASK_ENTITY_TYPE_OPTIONS.map((entityTypeOption) => (
                      <option key={entityTypeOption} value={entityTypeOption}>
                        {entityTypeOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="linked_entity_id"
                    value={newTaskEntityId}
                    onChange={(event) => setNewTaskEntityId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="owner_user_id"
                    value={newTaskOwnerUserId}
                    onChange={(event) => setNewTaskOwnerUserId(event.target.value)}
                  />
                  <select value={newTaskPriority} onChange={(event) => setNewTaskPriority(event.target.value)}>
                    {TASK_PRIORITY_OPTIONS.map((priorityOption) => (
                      <option key={priorityOption} value={priorityOption}>
                        {priorityOption}
                      </option>
                    ))}
                  </select>
                  <select value={newTaskStatus} onChange={(event) => setNewTaskStatus(event.target.value)}>
                    {TASK_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={newTaskDueDate}
                    onChange={(event) => setNewTaskDueDate(event.target.value)}
                  />
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="submit">Create Task</button>
                    <button type="button" onClick={() => setActiveCreateForm(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
                ) : null
              ) : null}

              <p>{tasksMessage}</p>
              {isTasksLoading ? <p>Loading tasks...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Title</th>
                    <th style={{ textAlign: "left" }}>Entity</th>
                    <th style={{ textAlign: "left" }}>Owner</th>
                    <th style={{ textAlign: "left" }}>Priority</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Due Date</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <tr key={task.task_id}>
                      <td>{task.task_id}</td>
                      <td>{task.title}</td>
                      <td>
                        {task.linked_entity_type}:{task.linked_entity_id}
                      </td>
                      <td>{task.owner_user_id}</td>
                      <td>{task.priority}</td>
                      <td>{task.status}</td>
                      <td>{task.due_date}</td>
                      <td>
                        {canManageTasks ? (
                          <button onClick={() => void onQuickToggleTaskStatus(task)}>
                            Toggle Open/Completed
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewProjects && activeScreen === "projects-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="projects-section" style={{ margin: 0 }}>
                  Projects
                </h2>
                {canManageProjects && activeCreateForm !== "projects-section" ? (
                  <button onClick={() => setActiveCreateForm("projects-section")}>New Project</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/name/program"
                  value={projectsQuery}
                  onChange={(event) => setProjectsQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={projectsStatus}
                  onChange={(event) => setProjectsStatus(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All statuses</option>
                  {PROJECT_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <select value={projectsRiskStatus} onChange={(event) => setProjectsRiskStatus(event.target.value)}>
                  <option value="">All risk levels</option>
                  {PROJECT_RISK_OPTIONS.map((riskOption) => (
                    <option key={riskOption} value={riskOption}>
                      {riskOption}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadProjects()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Projects
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Projects Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadProjects()}>Refresh Graphs</button>
                    <button onClick={onExportProjectsExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={projectsAnalytics.statusCounts}
                    barColor="#1d4ed8"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Risk Distribution"
                    rows={projectsAnalytics.riskCounts}
                    barColor="#be123c"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageProjects ? (
                activeCreateForm === "projects-section" ? (
                <form
                  onSubmit={onCreateProject}
                  style={{
                    display: "grid",
                    gap: "0.5rem",
                    maxWidth: 420,
                    marginBottom: "1rem"
                  }}
                >
                  <input
                    type="text"
                    placeholder="project_id"
                    value={newProjectId}
                    onChange={(event) => setNewProjectId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="project_name"
                    value={newProjectName}
                    onChange={(event) => setNewProjectName(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="program_name"
                    value={newProjectProgramName}
                    onChange={(event) => setNewProjectProgramName(event.target.value)}
                  />
                  <select value={newProjectStatus} onChange={(event) => setNewProjectStatus(event.target.value)}>
                    {PROJECT_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="owner_user_id"
                    value={newProjectOwnerUserId}
                    onChange={(event) => setNewProjectOwnerUserId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="sponsor_user_id"
                    value={newProjectSponsorUserId}
                    onChange={(event) => setNewProjectSponsorUserId(event.target.value)}
                  />
                  <input
                    type="date"
                    value={newProjectStartDate}
                    onChange={(event) => setNewProjectStartDate(event.target.value)}
                  />
                  <input
                    type="date"
                    value={newProjectTargetEndDate}
                    onChange={(event) => setNewProjectTargetEndDate(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="budget_usd"
                    value={newProjectBudgetUsd}
                    onChange={(event) => setNewProjectBudgetUsd(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="cost_to_date_usd"
                    value={newProjectCostToDateUsd}
                    onChange={(event) => setNewProjectCostToDateUsd(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="reporting_currency"
                    value={newProjectReportingCurrency}
                    onChange={(event) => setNewProjectReportingCurrency(event.target.value)}
                  />
                  <select
                    value={newProjectPrimaryVendorId}
                    onChange={(event) => setNewProjectPrimaryVendorId(event.target.value)}
                  >
                    <option value="">No primary vendor</option>
                    {vendors.map((vendor) => (
                      <option key={vendor.vendor_id} value={vendor.vendor_id}>
                        {vendor.vendor_id} - {vendor.display_name}
                      </option>
                    ))}
                  </select>
                  <select value={newProjectRiskStatus} onChange={(event) => setNewProjectRiskStatus(event.target.value)}>
                    {PROJECT_RISK_OPTIONS.map((riskOption) => (
                      <option key={riskOption} value={riskOption}>
                        {riskOption}
                      </option>
                    ))}
                  </select>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="submit">Create Project</button>
                    <button type="button" onClick={() => setActiveCreateForm(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
                ) : null
              ) : null}

              <p>{projectsMessage}</p>
              {isProjectsLoading ? <p>Loading projects...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Name</th>
                    <th style={{ textAlign: "left" }}>Program</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Risk</th>
                    <th style={{ textAlign: "left" }}>Owner</th>
                    <th style={{ textAlign: "left" }}>Budget USD</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((project) => (
                    <tr key={project.project_id}>
                      <td>{project.project_id}</td>
                      <td>{project.project_name}</td>
                      <td>{project.program_name}</td>
                      <td>{project.status}</td>
                      <td>{project.risk_status}</td>
                      <td>{project.owner_user_id}</td>
                      <td>{project.budget_usd}</td>
                      <td>
                        {canManageProjects ? (
                          <button onClick={() => void onQuickToggleProjectStatus(project)}>
                            Toggle Active/On Hold
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewAssignments && activeScreen === "assignments-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="assignments-section" style={{ margin: 0 }}>
                  Assignments
                </h2>
                {canManageAssignments &&
                hasProjects &&
                hasTeams &&
                activeCreateForm !== "assignments-section" ? (
                  <button onClick={() => setActiveCreateForm("assignments-section")}>New Assignment</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/subject/role"
                  value={assignmentsQuery}
                  onChange={(event) => setAssignmentsQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={assignmentsStatus}
                  onChange={(event) => setAssignmentsStatus(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All statuses</option>
                  {ASSIGNMENT_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <select
                  value={assignmentsProjectIdFilter}
                  onChange={(event) => setAssignmentsProjectIdFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All projects</option>
                  {projects.map((project) => (
                    <option key={project.project_id} value={project.project_id}>
                      {project.project_id} - {project.project_name}
                    </option>
                  ))}
                </select>
                <select
                  value={assignmentsSubjectTypeFilter}
                  onChange={(event) => setAssignmentsSubjectTypeFilter(event.target.value)}
                >
                  <option value="">All subject types</option>
                  {ASSIGNMENT_SUBJECT_TYPE_OPTIONS.map((subjectType) => (
                    <option key={subjectType} value={subjectType}>
                      {subjectType}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadAssignments()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Assignments
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Assignments Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadAssignments()}>Refresh Graphs</button>
                    <button onClick={onExportAssignmentsExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={assignmentsAnalytics.statusCounts}
                    barColor="#0f766e"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Subject Type Distribution"
                    rows={assignmentsAnalytics.subjectCounts}
                    barColor="#7c3aed"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageAssignments ? (
                hasProjects && hasTeams ? (
                  activeCreateForm === "assignments-section" ? (
                  <form
                    onSubmit={onCreateAssignment}
                    style={{
                      display: "grid",
                      gap: "0.5rem",
                      maxWidth: 420,
                      marginBottom: "1rem"
                    }}
                  >
                  <input
                    type="text"
                    placeholder="assignment_id"
                    value={newAssignmentId}
                    onChange={(event) => setNewAssignmentId(event.target.value)}
                  />
                  <select
                    value={newAssignmentSubjectType}
                    onChange={(event) => setNewAssignmentSubjectType(event.target.value)}
                  >
                    {ASSIGNMENT_SUBJECT_TYPE_OPTIONS.map((subjectType) => (
                      <option key={subjectType} value={subjectType}>
                        {subjectType}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="subject_id"
                    value={newAssignmentSubjectId}
                    onChange={(event) => setNewAssignmentSubjectId(event.target.value)}
                  />
                  <select
                    value={newAssignmentTeamId}
                    onChange={(event) => setNewAssignmentTeamId(event.target.value)}
                  >
                    {teams.map((team) => (
                      <option key={team.team_id} value={team.team_id}>
                        {team.team_id} - {team.team_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newAssignmentProjectId}
                    onChange={(event) => setNewAssignmentProjectId(event.target.value)}
                  >
                    {projects.map((project) => (
                      <option key={project.project_id} value={project.project_id}>
                        {project.project_id} - {project.project_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newAssignmentRoleOnProject}
                    onChange={(event) => setNewAssignmentRoleOnProject(event.target.value)}
                  >
                    {ASSIGNMENT_ROLE_OPTIONS.map((roleOption) => (
                      <option key={roleOption} value={roleOption}>
                        {roleOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="allocation_pct"
                    value={newAssignmentAllocationPct}
                    onChange={(event) => setNewAssignmentAllocationPct(event.target.value)}
                  />
                  <input
                    type="date"
                    value={newAssignmentStartDate}
                    onChange={(event) => setNewAssignmentStartDate(event.target.value)}
                  />
                  <input
                    type="date"
                    value={newAssignmentEndDate}
                    onChange={(event) => setNewAssignmentEndDate(event.target.value)}
                  />
                  <select
                    value={newAssignmentVendorId}
                    onChange={(event) => setNewAssignmentVendorId(event.target.value)}
                  >
                    <option value="">No vendor</option>
                    {vendors.map((vendor) => (
                      <option key={vendor.vendor_id} value={vendor.vendor_id}>
                        {vendor.vendor_id} - {vendor.display_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newAssignmentBillableClassification}
                    onChange={(event) => setNewAssignmentBillableClassification(event.target.value)}
                  >
                    {ASSIGNMENT_BILLABLE_OPTIONS.map((classification) => (
                      <option key={classification} value={classification}>
                        {classification}
                      </option>
                    ))}
                  </select>
                  <select value={newAssignmentStatus} onChange={(event) => setNewAssignmentStatus(event.target.value)}>
                    {ASSIGNMENT_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button type="submit">Create Assignment</button>
                      <button type="button" onClick={() => setActiveCreateForm(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                  ) : null
                ) : (
                  <p>
                    Create at least one project and one team before adding assignments.
                    <button onClick={() => scrollToSection("projects-section")} style={{ marginLeft: "0.5rem" }}>
                      Go to Projects
                    </button>
                    <button onClick={() => scrollToSection("teams-section")} style={{ marginLeft: "0.5rem" }}>
                      Go to Teams
                    </button>
                  </p>
                )
              ) : null}

              <p>{assignmentsMessage}</p>
              {isAssignmentsLoading ? <p>Loading assignments...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Subject</th>
                    <th style={{ textAlign: "left" }}>Project</th>
                    <th style={{ textAlign: "left" }}>Role</th>
                    <th style={{ textAlign: "left" }}>Allocation %</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((assignment) => (
                    <tr key={assignment.assignment_id}>
                      <td>{assignment.assignment_id}</td>
                      <td>
                        {assignment.subject_type}:{assignment.subject_id}
                      </td>
                      <td>{assignment.project_id}</td>
                      <td>{assignment.role_on_project}</td>
                      <td>{assignment.allocation_pct}</td>
                      <td>{assignment.status}</td>
                      <td>
                        {canManageAssignments ? (
                          <button onClick={() => void onQuickToggleAssignmentStatus(assignment)}>
                            Toggle Active/Completed
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewContracts && activeScreen === "contracts-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="contracts-section" style={{ margin: 0 }}>
                  Contracts
                </h2>
                {canManageContracts && hasVendors && activeCreateForm !== "contracts-section" ? (
                  <button onClick={() => setActiveCreateForm("contracts-section")}>New Contract</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/type/rate card"
                  value={contractsQuery}
                  onChange={(event) => setContractsQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={contractsStatus}
                  onChange={(event) => setContractsStatus(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All statuses</option>
                  {CONTRACT_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <select
                  value={contractsVendorIdFilter}
                  onChange={(event) => setContractsVendorIdFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All vendors</option>
                  {vendors.map((vendor) => (
                    <option key={vendor.vendor_id} value={vendor.vendor_id}>
                      {vendor.vendor_id} - {vendor.display_name}
                    </option>
                  ))}
                </select>
                <select
                  value={contractsProjectIdFilter}
                  onChange={(event) => setContractsProjectIdFilter(event.target.value)}
                >
                  <option value="">All projects</option>
                  {projects.map((project) => (
                    <option key={project.project_id} value={project.project_id}>
                      {project.project_id} - {project.project_name}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadContracts()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Contracts
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Contracts Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadContracts()}>Refresh Graphs</button>
                    <button onClick={onExportContractsExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={contractsAnalytics.statusCounts}
                    barColor="#1d4ed8"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Type Distribution"
                    rows={contractsAnalytics.typeCounts}
                    barColor="#0f766e"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageContracts ? (
                hasVendors ? (
                  activeCreateForm === "contracts-section" ? (
                  <form
                    onSubmit={onCreateContract}
                    style={{
                      display: "grid",
                      gap: "0.5rem",
                      maxWidth: 420,
                      marginBottom: "1rem"
                    }}
                  >
                  <input
                    type="text"
                    placeholder="contract_id"
                    value={newContractId}
                    onChange={(event) => setNewContractId(event.target.value)}
                  />
                  <select
                    value={newContractVendorId}
                    onChange={(event) => setNewContractVendorId(event.target.value)}
                  >
                    {vendors.map((vendor) => (
                      <option key={vendor.vendor_id} value={vendor.vendor_id}>
                        {vendor.vendor_id} - {vendor.display_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newContractProjectId}
                    onChange={(event) => setNewContractProjectId(event.target.value)}
                  >
                    <option value="">No linked project</option>
                    {projects.map((project) => (
                      <option key={project.project_id} value={project.project_id}>
                        {project.project_id} - {project.project_name}
                      </option>
                    ))}
                  </select>
                  <select value={newContractType} onChange={(event) => setNewContractType(event.target.value)}>
                    {CONTRACT_TYPE_OPTIONS.map((contractType) => (
                      <option key={contractType} value={contractType}>
                        {contractType}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newContractCurrency}
                    onChange={(event) => setNewContractCurrency(event.target.value)}
                  >
                    {CURRENCY_OPTIONS.map((currencyOption) => (
                      <option key={currencyOption} value={currencyOption}>
                        {currencyOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="total_contract_value"
                    value={newContractTotalValue}
                    onChange={(event) => setNewContractTotalValue(event.target.value)}
                  />
                  <input
                    type="date"
                    value={newContractStartDate}
                    onChange={(event) => setNewContractStartDate(event.target.value)}
                  />
                  <input
                    type="date"
                    value={newContractEndDate}
                    onChange={(event) => setNewContractEndDate(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="renewal_notice_days"
                    value={newContractRenewalNoticeDays}
                    onChange={(event) => setNewContractRenewalNoticeDays(event.target.value)}
                  />
                  <select value={newContractStatus} onChange={(event) => setNewContractStatus(event.target.value)}>
                    {CONTRACT_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="rate_card_ref"
                    value={newContractRateCardRef}
                    onChange={(event) => setNewContractRateCardRef(event.target.value)}
                  />
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button type="submit">Create Contract</button>
                      <button type="button" onClick={() => setActiveCreateForm(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                  ) : null
                ) : (
                  <p>
                    Create at least one vendor before adding contracts.
                    <button onClick={() => scrollToSection("vendors-section")} style={{ marginLeft: "0.5rem" }}>
                      Go to Vendors
                    </button>
                  </p>
                )
              ) : null}

              <p>{contractsMessage}</p>
              {isContractsLoading ? <p>Loading contracts...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Vendor</th>
                    <th style={{ textAlign: "left" }}>Project</th>
                    <th style={{ textAlign: "left" }}>Type</th>
                    <th style={{ textAlign: "left" }}>Value</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contracts.map((contract) => (
                    <tr key={contract.contract_id}>
                      <td>{contract.contract_id}</td>
                      <td>{contract.vendor_id}</td>
                      <td>{contract.project_id ?? "-"}</td>
                      <td>{contract.contract_type}</td>
                      <td>{contract.total_contract_value}</td>
                      <td>{contract.status}</td>
                      <td>
                        {canManageContracts ? (
                          <button onClick={() => void onQuickToggleContractStatus(contract)}>
                            Toggle Active/Expired
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewCostLines && activeScreen === "cost-lines-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="cost-lines-section" style={{ margin: 0 }}>
                  Cost Lines
                </h2>
                {canManageCostLines && hasProjects && activeCreateForm !== "cost-lines-section" ? (
                  <button onClick={() => setActiveCreateForm("cost-lines-section")}>New Cost Line</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/description/type"
                  value={costLinesQuery}
                  onChange={(event) => setCostLinesQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={costLinesInvoiceStatus}
                  onChange={(event) => setCostLinesInvoiceStatus(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All invoice statuses</option>
                  {INVOICE_STATUS_OPTIONS.map((invoiceStatus) => (
                    <option key={invoiceStatus} value={invoiceStatus}>
                      {invoiceStatus}
                    </option>
                  ))}
                </select>
                <select
                  value={costLinesVendorIdFilter}
                  onChange={(event) => setCostLinesVendorIdFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All vendors</option>
                  {vendors.map((vendor) => (
                    <option key={vendor.vendor_id} value={vendor.vendor_id}>
                      {vendor.vendor_id} - {vendor.display_name}
                    </option>
                  ))}
                </select>
                <select
                  value={costLinesProjectIdFilter}
                  onChange={(event) => setCostLinesProjectIdFilter(event.target.value)}
                >
                  <option value="">All projects</option>
                  {projects.map((project) => (
                    <option key={project.project_id} value={project.project_id}>
                      {project.project_id} - {project.project_name}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadCostLines()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Cost Lines
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Cost Lines Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadCostLines()}>Refresh Graphs</button>
                    <button onClick={onExportCostLinesExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Invoice Status Distribution"
                    rows={costLinesAnalytics.invoiceCounts}
                    barColor="#2563eb"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Type Distribution"
                    rows={costLinesAnalytics.typeCounts}
                    barColor="#c2410c"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageCostLines ? (
                hasProjects ? (
                  activeCreateForm === "cost-lines-section" ? (
                  <form
                    onSubmit={onCreateCostLine}
                    style={{
                      display: "grid",
                      gap: "0.5rem",
                      maxWidth: 420,
                      marginBottom: "1rem"
                    }}
                  >
                  <input
                    type="text"
                    placeholder="cost_line_id"
                    value={newCostLineId}
                    onChange={(event) => setNewCostLineId(event.target.value)}
                  />
                  <select
                    value={newCostLineProjectId}
                    onChange={(event) => setNewCostLineProjectId(event.target.value)}
                  >
                    {projects.map((project) => (
                      <option key={project.project_id} value={project.project_id}>
                        {project.project_id} - {project.project_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newCostLineVendorId}
                    onChange={(event) => setNewCostLineVendorId(event.target.value)}
                  >
                    <option value="">No vendor</option>
                    {vendors.map((vendor) => (
                      <option key={vendor.vendor_id} value={vendor.vendor_id}>
                        {vendor.vendor_id} - {vendor.display_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newCostLineContractId}
                    onChange={(event) => setNewCostLineContractId(event.target.value)}
                  >
                    <option value="">No contract</option>
                    {contracts.map((contract) => (
                      <option key={contract.contract_id} value={contract.contract_id}>
                        {contract.contract_id} - {contract.vendor_id}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={newCostLineDate}
                    onChange={(event) => setNewCostLineDate(event.target.value)}
                  />
                  <select value={newCostLineType} onChange={(event) => setNewCostLineType(event.target.value)}>
                    {COST_TYPE_OPTIONS.map((costType) => (
                      <option key={costType} value={costType}>
                        {costType}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="description"
                    value={newCostLineDescription}
                    onChange={(event) => setNewCostLineDescription(event.target.value)}
                  />
                  <select
                    value={newCostLineCurrency}
                    onChange={(event) => setNewCostLineCurrency(event.target.value)}
                  >
                    {CURRENCY_OPTIONS.map((currencyOption) => (
                      <option key={currencyOption} value={currencyOption}>
                        {currencyOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="amount"
                    value={newCostLineAmount}
                    onChange={(event) => setNewCostLineAmount(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="fx_rate_to_usd"
                    value={newCostLineFxRate}
                    onChange={(event) => setNewCostLineFxRate(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="amount_usd"
                    value={newCostLineAmountUsd}
                    onChange={(event) => setNewCostLineAmountUsd(event.target.value)}
                  />
                  <select
                    value={newCostLineInvoiceStatus}
                    onChange={(event) => setNewCostLineInvoiceStatus(event.target.value)}
                  >
                    {INVOICE_STATUS_OPTIONS.map((invoiceStatus) => (
                      <option key={invoiceStatus} value={invoiceStatus}>
                        {invoiceStatus}
                      </option>
                    ))}
                  </select>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <button type="submit">Create Cost Line</button>
                      <button type="button" onClick={() => setActiveCreateForm(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                  ) : null
                ) : (
                  <p>
                    Create at least one project before adding cost lines.
                    <button onClick={() => scrollToSection("projects-section")} style={{ marginLeft: "0.5rem" }}>
                      Go to Projects
                    </button>
                  </p>
                )
              ) : null}

              <p>{costLinesMessage}</p>
              {isCostLinesLoading ? <p>Loading cost lines...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Project</th>
                    <th style={{ textAlign: "left" }}>Contract</th>
                    <th style={{ textAlign: "left" }}>Type</th>
                    <th style={{ textAlign: "left" }}>Amount USD</th>
                    <th style={{ textAlign: "left" }}>Invoice Status</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {costLines.map((costLine) => (
                    <tr key={costLine.cost_line_id}>
                      <td>{costLine.cost_line_id}</td>
                      <td>{costLine.project_id}</td>
                      <td>{costLine.contract_id ?? "-"}</td>
                      <td>{costLine.cost_type}</td>
                      <td>{costLine.amount_usd}</td>
                      <td>{costLine.invoice_status}</td>
                      <td>
                        {canManageCostLines ? (
                          <button onClick={() => void onQuickToggleCostLineStatus(costLine)}>
                            Toggle Submitted/Approved
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewVendors && activeScreen === "vendors-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="vendors-section" style={{ margin: 0 }}>
                  Vendors
                </h2>
                {canManageVendors && activeCreateForm !== "vendors-section" ? (
                  <button onClick={() => setActiveCreateForm("vendors-section")}>New Vendor</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/legal/display"
                  value={vendorsQuery}
                  onChange={(event) => setVendorsQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={vendorsStatus}
                  onChange={(event) => setVendorsStatus(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All statuses</option>
                  {VENDOR_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <select value={vendorsRiskTier} onChange={(event) => setVendorsRiskTier(event.target.value)}>
                  <option value="">All risk tiers</option>
                  {VENDOR_RISK_OPTIONS.map((riskOption) => (
                    <option key={riskOption} value={riskOption}>
                      {riskOption}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadVendors()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Vendors
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Vendors Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadVendors()}>Refresh Graphs</button>
                    <button onClick={onExportVendorsExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={vendorsAnalytics.statusCounts}
                    barColor="#0f766e"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Risk Distribution"
                    rows={vendorsAnalytics.riskCounts}
                    barColor="#be123c"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageVendors ? (
                activeCreateForm === "vendors-section" ? (
                <form
                  onSubmit={onCreateVendor}
                  style={{
                    display: "grid",
                    gap: "0.5rem",
                    maxWidth: 420,
                    marginBottom: "1rem"
                  }}
                >
                  <input
                    type="text"
                    placeholder="vendor_id"
                    value={newVendorId}
                    onChange={(event) => setNewVendorId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="legal_name"
                    value={newVendorLegalName}
                    onChange={(event) => setNewVendorLegalName(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="display_name"
                    value={newVendorDisplayName}
                    onChange={(event) => setNewVendorDisplayName(event.target.value)}
                  />
                  <select value={newVendorType} onChange={(event) => setNewVendorType(event.target.value)}>
                    {VENDOR_TYPE_OPTIONS.map((vendorType) => (
                      <option key={vendorType} value={vendorType}>
                        {vendorType}
                      </option>
                    ))}
                  </select>
                  <select value={newVendorStatus} onChange={(event) => setNewVendorStatus(event.target.value)}>
                    {VENDOR_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="primary_contact_name"
                    value={newVendorContactName}
                    onChange={(event) => setNewVendorContactName(event.target.value)}
                  />
                  <input
                    type="email"
                    placeholder="primary_contact_email"
                    value={newVendorContactEmail}
                    onChange={(event) => setNewVendorContactEmail(event.target.value)}
                  />
                  <select value={newVendorCurrency} onChange={(event) => setNewVendorCurrency(event.target.value)}>
                    {CURRENCY_OPTIONS.map((currencyOption) => (
                      <option key={currencyOption} value={currencyOption}>
                        {currencyOption}
                      </option>
                    ))}
                  </select>
                  <select value={newVendorRiskTier} onChange={(event) => setNewVendorRiskTier(event.target.value)}>
                    {VENDOR_RISK_OPTIONS.map((riskOption) => (
                      <option key={riskOption} value={riskOption}>
                        {riskOption}
                      </option>
                    ))}
                  </select>
                  <select value={newVendorCountry} onChange={(event) => setNewVendorCountry(event.target.value)}>
                    {COUNTRY_OPTIONS.map((countryOption) => (
                      <option key={countryOption} value={countryOption}>
                        {countryOption}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newVendorOnboardingStatus}
                    onChange={(event) => setNewVendorOnboardingStatus(event.target.value)}
                  >
                    {VENDOR_ONBOARDING_OPTIONS.map((onboardingStatus) => (
                      <option key={onboardingStatus} value={onboardingStatus}>
                        {onboardingStatus}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={newVendorCreatedAt}
                    onChange={(event) => setNewVendorCreatedAt(event.target.value)}
                  />
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="submit">Create Vendor</button>
                    <button type="button" onClick={() => setActiveCreateForm(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
                ) : null
              ) : null}

              <p>{vendorsMessage}</p>
              {isVendorsLoading ? <p>Loading vendors...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Display Name</th>
                    <th style={{ textAlign: "left" }}>Type</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Risk Tier</th>
                    <th style={{ textAlign: "left" }}>Country</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((vendor) => (
                    <tr key={vendor.vendor_id}>
                      <td>{vendor.vendor_id}</td>
                      <td>{vendor.display_name}</td>
                      <td>{vendor.vendor_type}</td>
                      <td>{vendor.status}</td>
                      <td>{vendor.risk_tier}</td>
                      <td>{vendor.country}</td>
                      <td>
                        {canManageVendors ? (
                          <button onClick={() => void onQuickToggleVendorStatus(vendor)}>
                            Toggle Active/Inactive
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          {canViewTeams && activeScreen === "teams-section" ? (
            <>
              <hr />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 id="teams-section" style={{ margin: 0 }}>
                  Teams
                </h2>
                {canManageTeams && activeCreateForm !== "teams-section" ? (
                  <button onClick={() => setActiveCreateForm("teams-section")}>New Team</button>
                ) : null}
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <input
                  type="text"
                  placeholder="Search by id/name/lead"
                  value={teamsQuery}
                  onChange={(event) => setTeamsQuery(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                />
                <select
                  value={teamsStatus}
                  onChange={(event) => setTeamsStatus(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All statuses</option>
                  {TEAM_STATUS_OPTIONS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
                <select
                  value={teamsTypeFilter}
                  onChange={(event) => setTeamsTypeFilter(event.target.value)}
                  style={{ marginRight: "0.5rem" }}
                >
                  <option value="">All team types</option>
                  {TEAM_TYPE_OPTIONS.map((teamType) => (
                    <option key={teamType} value={teamType}>
                      {teamType}
                    </option>
                  ))}
                </select>
                <select value={teamsRegionFilter} onChange={(event) => setTeamsRegionFilter(event.target.value)}>
                  <option value="">All regions</option>
                  {REGION_OPTIONS.map((regionOption) => (
                    <option key={regionOption} value={regionOption}>
                      {regionOption}
                    </option>
                  ))}
                </select>
                <button onClick={() => void loadTeams()} style={{ marginLeft: "0.5rem" }}>
                  Refresh Teams
                </button>
              </div>
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                  <strong>Teams Graphs</strong>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button onClick={() => void loadTeams()}>Refresh Graphs</button>
                    <button onClick={onExportTeamsExcel}>Download Excel</button>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(240px, 1fr))", gap: "0.75rem" }}>
                  <DistributionBox
                    title="Status Distribution"
                    rows={teamsAnalytics.statusCounts}
                    barColor="#1d4ed8"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                  <DistributionBox
                    title="Team Type Distribution"
                    rows={teamsAnalytics.typeCounts}
                    barColor="#7c3aed"
                    trackColor="rgba(51, 65, 85, 0.55)"
                  />
                </div>
              </div>

              {canManageTeams ? (
                activeCreateForm === "teams-section" ? (
                <form
                  onSubmit={onCreateTeam}
                  style={{
                    display: "grid",
                    gap: "0.5rem",
                    maxWidth: 420,
                    marginBottom: "1rem"
                  }}
                >
                  <input
                    type="text"
                    placeholder="team_id"
                    value={newTeamId}
                    onChange={(event) => setNewTeamId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="team_name"
                    value={newTeamName}
                    onChange={(event) => setNewTeamName(event.target.value)}
                  />
                  <select value={newTeamType} onChange={(event) => setNewTeamType(event.target.value)}>
                    {TEAM_TYPE_OPTIONS.map((teamType) => (
                      <option key={teamType} value={teamType}>
                        {teamType}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="lead_user_id"
                    value={newTeamLeadUserId}
                    onChange={(event) => setNewTeamLeadUserId(event.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="capacity_fte"
                    value={newTeamCapacityFte}
                    onChange={(event) => setNewTeamCapacityFte(event.target.value)}
                  />
                  <select value={newTeamRegion} onChange={(event) => setNewTeamRegion(event.target.value)}>
                    {REGION_OPTIONS.map((regionOption) => (
                      <option key={regionOption} value={regionOption}>
                        {regionOption}
                      </option>
                    ))}
                  </select>
                  <select value={newTeamStatus} onChange={(event) => setNewTeamStatus(event.target.value)}>
                    {TEAM_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={newTeamCreatedAt}
                    onChange={(event) => setNewTeamCreatedAt(event.target.value)}
                  />
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="submit">Create Team</button>
                    <button type="button" onClick={() => setActiveCreateForm(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
                ) : null
              ) : null}

              <p>{teamsMessage}</p>
              {isTeamsLoading ? <p>Loading teams...</p> : null}
              <table style={{ borderCollapse: "collapse", width: "100%", marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left" }}>ID</th>
                    <th style={{ textAlign: "left" }}>Name</th>
                    <th style={{ textAlign: "left" }}>Type</th>
                    <th style={{ textAlign: "left" }}>Lead</th>
                    <th style={{ textAlign: "left" }}>Capacity</th>
                    <th style={{ textAlign: "left" }}>Status</th>
                    <th style={{ textAlign: "left" }}>Region</th>
                    <th style={{ textAlign: "left" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.map((team) => (
                    <tr key={team.team_id}>
                      <td>{team.team_id}</td>
                      <td>{team.team_name}</td>
                      <td>{team.team_type}</td>
                      <td>{team.lead_user_id}</td>
                      <td>{team.capacity_fte}</td>
                      <td>{team.status}</td>
                      <td>{team.region}</td>
                      <td>
                        {canManageTeams ? (
                          <button onClick={() => void onQuickToggleTeamStatus(team)}>
                            Toggle Active/Inactive
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}
            </div>
          </div>
    </main>
    </div>
  );
}
