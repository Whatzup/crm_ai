const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api/v1";

async function parseError(response: Response, fallbackMessage: string): Promise<never> {
  let message = fallbackMessage;
  try {
    const data = (await response.json()) as { detail?: unknown };
    const detail = data.detail;
    if (typeof detail === "string") {
      message = detail;
    } else if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as Record<string, unknown>;
      const firstMessage = typeof first?.msg === "string" ? first.msg : JSON.stringify(first);
      message = firstMessage || fallbackMessage;
    } else if (detail && typeof detail === "object") {
      message = JSON.stringify(detail);
    } else {
      message = fallbackMessage;
    }
  } catch {
    message = fallbackMessage;
  }
  throw new Error(message);
}

export async function getLiveHealth(): Promise<{ status: string }> {
  const response = await fetch(`${API_BASE_URL}/health/live`);
  if (!response.ok) {
    throw new Error("Health check failed");
  }
  return response.json() as Promise<{ status: string }>;
}

export type AuthUser = {
  username: string;
  role: string;
};

export type LoginResponse = {
  access_token: string;
  token_type: string;
  role: string;
};

export async function login(username: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });
  if (!response.ok) {
    await parseError(response, "Invalid username or password");
  }
  return response.json() as Promise<LoginResponse>;
}

export async function getCurrentUser(token: string): Promise<AuthUser> {
  const response = await fetch(`${API_BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Session is invalid");
  }
  return response.json() as Promise<AuthUser>;
}

export async function pingAdmin(token: string): Promise<{ message: string }> {
  const response = await fetch(`${API_BASE_URL}/admin/ping`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Admin endpoint failed");
  }
  return response.json() as Promise<{ message: string }>;
}

export type AdminUser = {
  id: number;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type CreateAdminUserPayload = {
  email: string;
  password: string;
  role: string;
  is_active: boolean;
};

export async function listAdminUsers(token: string, includeInactive: boolean): Promise<AdminUser[]> {
  const response = await fetch(`${API_BASE_URL}/admin/users?include_inactive=${includeInactive}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch users");
  }
  return response.json() as Promise<AdminUser[]>;
}

export async function createAdminUser(token: string, payload: CreateAdminUserPayload): Promise<AdminUser> {
  const response = await fetch(`${API_BASE_URL}/admin/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create user");
  }
  return response.json() as Promise<AdminUser>;
}

export async function updateAdminUserRole(
  token: string,
  userId: number,
  role: string
): Promise<AdminUser> {
  const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ role })
  });
  if (!response.ok) {
    await parseError(response, "Failed to update user role");
  }
  return response.json() as Promise<AdminUser>;
}

export async function updateAdminUserStatus(
  token: string,
  userId: number,
  isActive: boolean
): Promise<AdminUser> {
  const response = await fetch(`${API_BASE_URL}/admin/users/${userId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ is_active: isActive })
  });
  if (!response.ok) {
    await parseError(response, "Failed to update user status");
  }
  return response.json() as Promise<AdminUser>;
}

export type Account = {
  account_id: string;
  account_name: string;
  industry: string;
  segment: string;
  owner_user_id: string;
  region: string;
  country: string;
  status: string;
  annual_revenue_usd: string;
  created_at: string;
};

type CreateAccountPayload = {
  account_id: string;
  account_name: string;
  industry: string;
  segment: string;
  owner_user_id: string;
  region: string;
  country: string;
  status: string;
  annual_revenue_usd: number;
};

type UpdateAccountPayload = Partial<Omit<CreateAccountPayload, "account_id">>;

export async function listAccounts(
  token: string,
  params: { query?: string; status?: string; limit?: number } = {}
): Promise<Account[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }

  const queryString = searchParams.toString();
  const response = await fetch(
    `${API_BASE_URL}/accounts${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch accounts");
  }
  return response.json() as Promise<Account[]>;
}

export async function createAccount(token: string, payload: CreateAccountPayload): Promise<Account> {
  const response = await fetch(`${API_BASE_URL}/accounts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create account");
  }
  return response.json() as Promise<Account>;
}

export async function updateAccount(
  token: string,
  accountId: string,
  payload: UpdateAccountPayload
): Promise<Account> {
  const response = await fetch(`${API_BASE_URL}/accounts/${accountId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update account");
  }
  return response.json() as Promise<Account>;
}

export type Contact = {
  contact_id: string;
  account_id: string;
  first_name: string;
  last_name: string;
  title: string;
  email: string;
  phone: string;
  owner_user_id: string;
  status: string;
  created_at: string;
};

type CreateContactPayload = {
  contact_id: string;
  account_id: string;
  first_name: string;
  last_name: string;
  title: string;
  email: string;
  phone: string;
  owner_user_id: string;
  status: string;
};

type UpdateContactPayload = Partial<Omit<CreateContactPayload, "contact_id">>;

export async function listContacts(
  token: string,
  params: { query?: string; account_id?: string; status?: string; limit?: number } = {}
): Promise<Contact[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.account_id) {
    searchParams.set("account_id", params.account_id);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(
    `${API_BASE_URL}/contacts${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch contacts");
  }
  return response.json() as Promise<Contact[]>;
}

export async function createContact(token: string, payload: CreateContactPayload): Promise<Contact> {
  const response = await fetch(`${API_BASE_URL}/contacts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create contact");
  }
  return response.json() as Promise<Contact>;
}

export async function updateContact(
  token: string,
  contactId: string,
  payload: UpdateContactPayload
): Promise<Contact> {
  const response = await fetch(`${API_BASE_URL}/contacts/${contactId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update contact");
  }
  return response.json() as Promise<Contact>;
}

export type Lead = {
  lead_id: string;
  lead_name: string;
  company_name: string;
  email: string;
  phone: string;
  source: string;
  status: string;
  score: number;
  owner_user_id: string;
  account_id: string | null;
  converted_contact_id: string | null;
  created_at: string;
  converted_at: string | null;
};

type CreateLeadPayload = {
  lead_id: string;
  lead_name: string;
  company_name: string;
  email: string;
  phone: string;
  source: string;
  status: string;
  score: number;
  owner_user_id: string;
  account_id?: string;
  converted_contact_id?: string;
};

type UpdateLeadPayload = Partial<Omit<CreateLeadPayload, "lead_id">>;

type ConvertLeadPayload = {
  account_id?: string;
  contact_id?: string;
  opportunity_id?: string;
  opportunity_name?: string;
  value_usd?: number;
  probability?: number;
  expected_close_date?: string;
  skip_opportunity?: boolean;
};

export type LeadConversionResponse = {
  lead: Lead;
  account: Account;
  contact: Contact;
  opportunity: Opportunity | null;
};

export async function listLeads(
  token: string,
  params: { query?: string; status?: string; account_id?: string; limit?: number } = {}
): Promise<Lead[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.account_id) {
    searchParams.set("account_id", params.account_id);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(`${API_BASE_URL}/leads${queryString ? `?${queryString}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch leads");
  }
  return response.json() as Promise<Lead[]>;
}

export async function createLead(token: string, payload: CreateLeadPayload): Promise<Lead> {
  const response = await fetch(`${API_BASE_URL}/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create lead");
  }
  return response.json() as Promise<Lead>;
}

export async function updateLead(token: string, leadId: string, payload: UpdateLeadPayload): Promise<Lead> {
  const response = await fetch(`${API_BASE_URL}/leads/${leadId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update lead");
  }
  return response.json() as Promise<Lead>;
}

export async function convertLead(
  token: string,
  leadId: string,
  payload: ConvertLeadPayload = {}
): Promise<LeadConversionResponse> {
  const response = await fetch(`${API_BASE_URL}/leads/${leadId}/convert`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to convert lead");
  }
  return response.json() as Promise<LeadConversionResponse>;
}

export type Opportunity = {
  opportunity_id: string;
  opportunity_name: string;
  account_id: string;
  primary_contact_id: string;
  owner_user_id: string;
  stage: string;
  status: string;
  value_usd: string;
  probability: number;
  expected_close_date: string;
  close_date: string | null;
  loss_reason: string | null;
  created_at: string;
};

type CreateOpportunityPayload = {
  opportunity_id: string;
  opportunity_name: string;
  account_id: string;
  primary_contact_id: string;
  owner_user_id: string;
  stage: string;
  status: string;
  value_usd: number;
  probability: number;
  expected_close_date: string;
  close_date?: string;
  loss_reason?: string;
};

type UpdateOpportunityPayload = Partial<Omit<CreateOpportunityPayload, "opportunity_id">>;

export async function listOpportunities(
  token: string,
  params: {
    query?: string;
    status?: string;
    stage?: string;
    account_id?: string;
    limit?: number;
  } = {}
): Promise<Opportunity[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.stage) {
    searchParams.set("stage", params.stage);
  }
  if (params.account_id) {
    searchParams.set("account_id", params.account_id);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(
    `${API_BASE_URL}/opportunities${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch opportunities");
  }
  return response.json() as Promise<Opportunity[]>;
}

export async function createOpportunity(
  token: string,
  payload: CreateOpportunityPayload
): Promise<Opportunity> {
  const response = await fetch(`${API_BASE_URL}/opportunities`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create opportunity");
  }
  return response.json() as Promise<Opportunity>;
}

export async function updateOpportunity(
  token: string,
  opportunityId: string,
  payload: UpdateOpportunityPayload
): Promise<Opportunity> {
  const response = await fetch(`${API_BASE_URL}/opportunities/${opportunityId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update opportunity");
  }
  return response.json() as Promise<Opportunity>;
}

export type Task = {
  task_id: string;
  title: string;
  linked_entity_type: string;
  linked_entity_id: string;
  owner_user_id: string;
  priority: string;
  status: string;
  due_date: string;
  completed_at: string | null;
  created_at: string;
};

type CreateTaskPayload = {
  task_id: string;
  title: string;
  linked_entity_type: string;
  linked_entity_id: string;
  owner_user_id: string;
  priority: string;
  status: string;
  due_date: string;
  completed_at?: string;
};

type UpdateTaskPayload = Partial<Omit<CreateTaskPayload, "task_id">>;

export async function listTasks(
  token: string,
  params: {
    query?: string;
    status?: string;
    priority?: string;
    linked_entity_type?: string;
    owner_user_id?: string;
    limit?: number;
  } = {}
): Promise<Task[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.priority) {
    searchParams.set("priority", params.priority);
  }
  if (params.linked_entity_type) {
    searchParams.set("linked_entity_type", params.linked_entity_type);
  }
  if (params.owner_user_id) {
    searchParams.set("owner_user_id", params.owner_user_id);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(`${API_BASE_URL}/tasks${queryString ? `?${queryString}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch tasks");
  }
  return response.json() as Promise<Task[]>;
}

export async function createTask(token: string, payload: CreateTaskPayload): Promise<Task> {
  const response = await fetch(`${API_BASE_URL}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create task");
  }
  return response.json() as Promise<Task>;
}

export async function updateTask(token: string, taskId: string, payload: UpdateTaskPayload): Promise<Task> {
  const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update task");
  }
  return response.json() as Promise<Task>;
}

export type Project = {
  project_id: string;
  project_name: string;
  program_name: string;
  status: string;
  owner_user_id: string;
  sponsor_user_id: string;
  start_date: string;
  target_end_date: string;
  actual_end_date: string | null;
  budget_usd: string;
  cost_to_date_usd: string;
  reporting_currency: string;
  primary_vendor_id: string | null;
  risk_status: string;
  last_activity_date: string | null;
};

type CreateProjectPayload = {
  project_id: string;
  project_name: string;
  program_name: string;
  status: string;
  owner_user_id: string;
  sponsor_user_id: string;
  start_date: string;
  target_end_date: string;
  actual_end_date?: string;
  budget_usd: number;
  cost_to_date_usd: number;
  reporting_currency: string;
  primary_vendor_id?: string;
  risk_status: string;
  last_activity_date?: string;
};

type UpdateProjectPayload = Partial<Omit<CreateProjectPayload, "project_id">>;

export async function listProjects(
  token: string,
  params: {
    query?: string;
    status?: string;
    risk_status?: string;
    owner_user_id?: string;
    limit?: number;
  } = {}
): Promise<Project[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.risk_status) {
    searchParams.set("risk_status", params.risk_status);
  }
  if (params.owner_user_id) {
    searchParams.set("owner_user_id", params.owner_user_id);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(`${API_BASE_URL}/projects${queryString ? `?${queryString}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch projects");
  }
  return response.json() as Promise<Project[]>;
}

export async function createProject(token: string, payload: CreateProjectPayload): Promise<Project> {
  const response = await fetch(`${API_BASE_URL}/projects`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create project");
  }
  return response.json() as Promise<Project>;
}

export async function updateProject(
  token: string,
  projectId: string,
  payload: UpdateProjectPayload
): Promise<Project> {
  const response = await fetch(`${API_BASE_URL}/projects/${projectId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update project");
  }
  return response.json() as Promise<Project>;
}

export type Assignment = {
  assignment_id: string;
  subject_type: string;
  subject_id: string;
  team_id: string;
  project_id: string;
  role_on_project: string;
  allocation_pct: string;
  start_date: string;
  end_date: string;
  vendor_id: string | null;
  billable_classification: string;
  status: string;
};

type CreateAssignmentPayload = {
  assignment_id: string;
  subject_type: string;
  subject_id: string;
  team_id: string;
  project_id: string;
  role_on_project: string;
  allocation_pct: number;
  start_date: string;
  end_date: string;
  vendor_id?: string;
  billable_classification: string;
  status: string;
};

type UpdateAssignmentPayload = Partial<Omit<CreateAssignmentPayload, "assignment_id">>;

export async function listAssignments(
  token: string,
  params: {
    query?: string;
    status?: string;
    project_id?: string;
    subject_type?: string;
    limit?: number;
  } = {}
): Promise<Assignment[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.project_id) {
    searchParams.set("project_id", params.project_id);
  }
  if (params.subject_type) {
    searchParams.set("subject_type", params.subject_type);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(
    `${API_BASE_URL}/assignments${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch assignments");
  }
  return response.json() as Promise<Assignment[]>;
}

export async function createAssignment(
  token: string,
  payload: CreateAssignmentPayload
): Promise<Assignment> {
  const response = await fetch(`${API_BASE_URL}/assignments`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create assignment");
  }
  return response.json() as Promise<Assignment>;
}

export async function updateAssignment(
  token: string,
  assignmentId: string,
  payload: UpdateAssignmentPayload
): Promise<Assignment> {
  const response = await fetch(`${API_BASE_URL}/assignments/${assignmentId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update assignment");
  }
  return response.json() as Promise<Assignment>;
}

export type Contract = {
  contract_id: string;
  vendor_id: string;
  project_id: string | null;
  contract_type: string;
  currency: string;
  total_contract_value: string;
  start_date: string;
  end_date: string;
  renewal_notice_days: number;
  status: string;
  rate_card_ref: string | null;
};

type CreateContractPayload = {
  contract_id: string;
  vendor_id: string;
  project_id?: string;
  contract_type: string;
  currency: string;
  total_contract_value: number;
  start_date: string;
  end_date: string;
  renewal_notice_days: number;
  status: string;
  rate_card_ref?: string;
};

type UpdateContractPayload = Partial<Omit<CreateContractPayload, "contract_id">>;

export async function listContracts(
  token: string,
  params: {
    query?: string;
    status?: string;
    vendor_id?: string;
    project_id?: string;
    limit?: number;
  } = {}
): Promise<Contract[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.vendor_id) {
    searchParams.set("vendor_id", params.vendor_id);
  }
  if (params.project_id) {
    searchParams.set("project_id", params.project_id);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(
    `${API_BASE_URL}/contracts${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch contracts");
  }
  return response.json() as Promise<Contract[]>;
}

export async function createContract(
  token: string,
  payload: CreateContractPayload
): Promise<Contract> {
  const response = await fetch(`${API_BASE_URL}/contracts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create contract");
  }
  return response.json() as Promise<Contract>;
}

export async function updateContract(
  token: string,
  contractId: string,
  payload: UpdateContractPayload
): Promise<Contract> {
  const response = await fetch(`${API_BASE_URL}/contracts/${contractId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update contract");
  }
  return response.json() as Promise<Contract>;
}

export type CostLine = {
  cost_line_id: string;
  project_id: string;
  vendor_id: string | null;
  contract_id: string | null;
  cost_date: string;
  cost_type: string;
  description: string;
  currency: string;
  amount: string;
  fx_rate_to_usd: string;
  amount_usd: string;
  invoice_status: string;
};

type CreateCostLinePayload = {
  cost_line_id: string;
  project_id: string;
  vendor_id?: string;
  contract_id?: string;
  cost_date: string;
  cost_type: string;
  description: string;
  currency: string;
  amount: number;
  fx_rate_to_usd: number;
  amount_usd: number;
  invoice_status: string;
};

type UpdateCostLinePayload = Partial<Omit<CreateCostLinePayload, "cost_line_id">>;

export async function listCostLines(
  token: string,
  params: {
    query?: string;
    invoice_status?: string;
    project_id?: string;
    vendor_id?: string;
    limit?: number;
  } = {}
): Promise<CostLine[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.invoice_status) {
    searchParams.set("invoice_status", params.invoice_status);
  }
  if (params.project_id) {
    searchParams.set("project_id", params.project_id);
  }
  if (params.vendor_id) {
    searchParams.set("vendor_id", params.vendor_id);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(
    `${API_BASE_URL}/cost-lines${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch cost lines");
  }
  return response.json() as Promise<CostLine[]>;
}

export async function createCostLine(
  token: string,
  payload: CreateCostLinePayload
): Promise<CostLine> {
  const response = await fetch(`${API_BASE_URL}/cost-lines`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create cost line");
  }
  return response.json() as Promise<CostLine>;
}

export async function updateCostLine(
  token: string,
  costLineId: string,
  payload: UpdateCostLinePayload
): Promise<CostLine> {
  const response = await fetch(`${API_BASE_URL}/cost-lines/${costLineId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update cost line");
  }
  return response.json() as Promise<CostLine>;
}

export type Vendor = {
  vendor_id: string;
  legal_name: string;
  display_name: string;
  vendor_type: string;
  status: string;
  primary_contact_name: string;
  primary_contact_email: string;
  default_currency: string;
  risk_tier: string;
  country: string;
  onboarding_status: string;
  created_at: string;
};

type CreateVendorPayload = {
  vendor_id: string;
  legal_name: string;
  display_name: string;
  vendor_type: string;
  status: string;
  primary_contact_name: string;
  primary_contact_email: string;
  default_currency: string;
  risk_tier: string;
  country: string;
  onboarding_status: string;
  created_at: string;
};

type UpdateVendorPayload = Partial<CreateVendorPayload>;

export async function listVendors(
  token: string,
  params: { query?: string; status?: string; risk_tier?: string; limit?: number } = {}
): Promise<Vendor[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.risk_tier) {
    searchParams.set("risk_tier", params.risk_tier);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(`${API_BASE_URL}/vendors${queryString ? `?${queryString}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch vendors");
  }
  return response.json() as Promise<Vendor[]>;
}

export async function createVendor(token: string, payload: CreateVendorPayload): Promise<Vendor> {
  const response = await fetch(`${API_BASE_URL}/vendors`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create vendor");
  }
  return response.json() as Promise<Vendor>;
}

export async function updateVendor(
  token: string,
  vendorId: string,
  payload: UpdateVendorPayload
): Promise<Vendor> {
  const response = await fetch(`${API_BASE_URL}/vendors/${vendorId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update vendor");
  }
  return response.json() as Promise<Vendor>;
}

export type Team = {
  team_id: string;
  team_name: string;
  team_type: string;
  lead_user_id: string;
  capacity_fte: string;
  region: string;
  status: string;
  created_at: string;
};

type CreateTeamPayload = {
  team_id: string;
  team_name: string;
  team_type: string;
  lead_user_id: string;
  capacity_fte: number;
  region: string;
  status: string;
  created_at: string;
};

type UpdateTeamPayload = Partial<CreateTeamPayload>;

export async function listTeams(
  token: string,
  params: { query?: string; status?: string; team_type?: string; region?: string; limit?: number } = {}
): Promise<Team[]> {
  const searchParams = new URLSearchParams();
  if (params.query) {
    searchParams.set("query", params.query);
  }
  if (params.status) {
    searchParams.set("status", params.status);
  }
  if (params.team_type) {
    searchParams.set("team_type", params.team_type);
  }
  if (params.region) {
    searchParams.set("region", params.region);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  const queryString = searchParams.toString();
  const response = await fetch(`${API_BASE_URL}/teams${queryString ? `?${queryString}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch teams");
  }
  return response.json() as Promise<Team[]>;
}

export async function createTeam(token: string, payload: CreateTeamPayload): Promise<Team> {
  const response = await fetch(`${API_BASE_URL}/teams`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create team");
  }
  return response.json() as Promise<Team>;
}

export async function updateTeam(token: string, teamId: string, payload: UpdateTeamPayload): Promise<Team> {
  const response = await fetch(`${API_BASE_URL}/teams/${teamId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update team");
  }
  return response.json() as Promise<Team>;
}

export type SalesDashboard = {
  total_opportunities: number;
  total_pipeline_value_usd: string;
  by_stage: Array<{ stage: string; count: number; total_value_usd: string }>;
  by_owner: Array<{ owner_user_id: string; count: number; total_value_usd: string }>;
  generated_on: string;
};

export type LeadDashboard = {
  total_leads: number;
  converted_leads: number;
  conversion_rate_pct: number;
  by_source: Array<{ source: string; count: number }>;
  by_status: Array<{ status: string; count: number }>;
  generated_on: string;
};

export type PerformanceDashboard = {
  owner_metrics: Array<{
    owner_user_id: string;
    open_opportunities: number;
    won_opportunities: number;
    lost_opportunities: number;
    win_rate_pct: number;
    total_tasks: number;
    completed_tasks: number;
    task_completion_rate_pct: number;
  }>;
  generated_on: string;
};

export type ProjectControlDashboard = {
  generated_on: string;
  data_as_of: string;
  by_project_status: Array<{ status: string; count: number }>;
  by_project_risk: Array<{ risk_status: string; count: number }>;
  top_variance_projects: Array<{
    project_id: string;
    project_name: string;
    budget_usd: string;
    cost_to_date_usd: string;
    variance_pct: number;
    variance_flag: string;
  }>;
  renewal_runway: {
    expiring_in_30_days: number;
    expiring_in_60_days: number;
    expiring_in_90_days: number;
  };
  vendor_risk_concentration: Array<{
    vendor_id: string;
    display_name: string;
    risk_tier: string;
    active_contract_count: number;
    total_contract_value_usd: string;
  }>;
};

type ReportFilters = {
  date_from?: string;
  date_to?: string;
  owner_user_id?: string;
  team_id?: string;
};

function buildReportSearchParams(filters: ReportFilters): string {
  const searchParams = new URLSearchParams();
  if (filters.date_from) {
    searchParams.set("date_from", filters.date_from);
  }
  if (filters.date_to) {
    searchParams.set("date_to", filters.date_to);
  }
  if (filters.owner_user_id) {
    searchParams.set("owner_user_id", filters.owner_user_id);
  }
  if (filters.team_id) {
    searchParams.set("team_id", filters.team_id);
  }
  return searchParams.toString();
}

export async function getSalesDashboard(
  token: string,
  filters: ReportFilters = {}
): Promise<SalesDashboard> {
  const queryString = buildReportSearchParams(filters);
  const response = await fetch(
    `${API_BASE_URL}/reports/sales-dashboard${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch sales dashboard");
  }
  return response.json() as Promise<SalesDashboard>;
}

export async function getLeadDashboard(
  token: string,
  filters: ReportFilters = {}
): Promise<LeadDashboard> {
  const queryString = buildReportSearchParams(filters);
  const response = await fetch(
    `${API_BASE_URL}/reports/lead-dashboard${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch lead dashboard");
  }
  return response.json() as Promise<LeadDashboard>;
}

export async function getPerformanceDashboard(
  token: string,
  filters: ReportFilters = {}
): Promise<PerformanceDashboard> {
  const queryString = buildReportSearchParams(filters);
  const response = await fetch(
    `${API_BASE_URL}/reports/performance-dashboard${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch performance dashboard");
  }
  return response.json() as Promise<PerformanceDashboard>;
}

export async function getProjectControlDashboard(
  token: string,
  filters: ReportFilters = {}
): Promise<ProjectControlDashboard> {
  const queryString = buildReportSearchParams(filters);
  const response = await fetch(
    `${API_BASE_URL}/reports/project-control-dashboard${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to fetch project control dashboard");
  }
  return response.json() as Promise<ProjectControlDashboard>;
}

type CsvDataset = "opportunities" | "leads" | "tasks";

export async function downloadReportCsv(
  token: string,
  dataset: CsvDataset,
  filters: ReportFilters = {}
): Promise<Blob> {
  const queryString = buildReportSearchParams(filters);
  const response = await fetch(
    `${API_BASE_URL}/reports/export/${dataset}${queryString ? `?${queryString}` : ""}`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!response.ok) {
    await parseError(response, "Failed to export CSV report");
  }
  return response.blob();
}

export type GlobalSearchItem = {
  entity_type: string;
  record_id: string;
  title: string;
  subtitle: string;
};

export type GlobalSearchResponse = {
  query: string;
  accounts: GlobalSearchItem[];
  contacts: GlobalSearchItem[];
  leads: GlobalSearchItem[];
  opportunities: GlobalSearchItem[];
};

export type AuditLog = {
  id: number;
  entity_type: string;
  entity_id: string;
  field_name: string;
  old_value: string | null;
  new_value: string | null;
  changed_by: string;
  changed_at: string;
};

export type SavedView = {
  id: number;
  name: string;
  module: string;
  owner_username: string;
  filters: Record<string, string | number | boolean | null>;
  created_at: string;
  updated_at: string;
};

export type BulkUpdateResult = {
  record_id: string;
  success: boolean;
  message: string;
};

export type BulkUpdateResponse = {
  entity_type: "lead" | "opportunity" | "task";
  updated_count: number;
  failed_count: number;
  results: BulkUpdateResult[];
};

export async function searchGlobal(
  token: string,
  query: string,
  perEntityLimit = 5
): Promise<GlobalSearchResponse> {
  const searchParams = new URLSearchParams();
  searchParams.set("query", query);
  searchParams.set("per_entity_limit", String(perEntityLimit));
  const response = await fetch(`${API_BASE_URL}/search/global?${searchParams.toString()}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to run global search");
  }
  return response.json() as Promise<GlobalSearchResponse>;
}

export async function listAuditLogs(
  token: string,
  params: {
    entity_type?: string;
    entity_id?: string;
    changed_by?: string;
    limit?: number;
    offset?: number;
  } = {}
): Promise<AuditLog[]> {
  const searchParams = new URLSearchParams();
  if (params.entity_type) {
    searchParams.set("entity_type", params.entity_type);
  }
  if (params.entity_id) {
    searchParams.set("entity_id", params.entity_id);
  }
  if (params.changed_by) {
    searchParams.set("changed_by", params.changed_by);
  }
  if (params.limit) {
    searchParams.set("limit", String(params.limit));
  }
  if (params.offset) {
    searchParams.set("offset", String(params.offset));
  }
  const queryString = searchParams.toString();
  const response = await fetch(`${API_BASE_URL}/audit-logs${queryString ? `?${queryString}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch audit logs");
  }
  return response.json() as Promise<AuditLog[]>;
}

export async function listSavedViews(
  token: string,
  module?: string
): Promise<SavedView[]> {
  const query = module ? `?module=${encodeURIComponent(module)}` : "";
  const response = await fetch(`${API_BASE_URL}/saved-views${query}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to fetch saved views");
  }
  return response.json() as Promise<SavedView[]>;
}

export async function createSavedView(
  token: string,
  payload: { name: string; module: string; filters: Record<string, string | number | boolean | null> }
): Promise<SavedView> {
  const response = await fetch(`${API_BASE_URL}/saved-views`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to create saved view");
  }
  return response.json() as Promise<SavedView>;
}

export async function updateSavedView(
  token: string,
  viewId: number,
  payload: { name?: string; filters?: Record<string, string | number | boolean | null> }
): Promise<SavedView> {
  const response = await fetch(`${API_BASE_URL}/saved-views/${viewId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to update saved view");
  }
  return response.json() as Promise<SavedView>;
}

export async function deleteSavedView(token: string, viewId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/saved-views/${viewId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!response.ok) {
    await parseError(response, "Failed to delete saved view");
  }
}

export async function bulkUpdateRecords(
  token: string,
  payload: {
    entity_type: "lead" | "opportunity" | "task";
    record_ids: string[];
    status?: string;
    owner_user_id?: string;
    stage?: string;
    loss_reason?: string;
  }
): Promise<BulkUpdateResponse> {
  const response = await fetch(`${API_BASE_URL}/bulk/update`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    await parseError(response, "Failed to run bulk update");
  }
  return response.json() as Promise<BulkUpdateResponse>;
}
