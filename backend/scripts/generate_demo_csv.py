import csv
from datetime import date, timedelta
from pathlib import Path


ROOT_DIR = Path(__file__).resolve().parents[2]
CSV_DIR = ROOT_DIR / "sample-data" / "csv"


def write_csv(file_name: str, fieldnames: list[str], rows: list[dict[str, object]]) -> None:
    CSV_DIR.mkdir(parents=True, exist_ok=True)
    with (CSV_DIR / file_name).open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def iso(day_offset: int) -> str:
    return (date(2026, 1, 1) + timedelta(days=day_offset)).isoformat()


def main() -> None:
    owners = ["admin@crm.local", "manager@crm.local", "viewer@crm.local"]
    accounts = [
        {
            "account_id": "ACC-001",
            "account_name": "Apex Care Network",
            "industry": "Healthcare",
            "segment": "Enterprise",
            "owner_user_id": owners[0],
            "region": "North America",
            "country": "United States",
            "status": "Active",
            "annual_revenue_usd": "125000000.00",
            "created_at": iso(0),
        },
        {
            "account_id": "ACC-002",
            "account_name": "BrightPath Clinics",
            "industry": "Healthcare",
            "segment": "Mid Market",
            "owner_user_id": owners[1],
            "region": "North America",
            "country": "United States",
            "status": "Active",
            "annual_revenue_usd": "48000000.00",
            "created_at": iso(4),
        },
        {
            "account_id": "ACC-003",
            "account_name": "NexaMed Diagnostics",
            "industry": "Life Sciences",
            "segment": "Enterprise",
            "owner_user_id": owners[0],
            "region": "Europe",
            "country": "United Kingdom",
            "status": "Active",
            "annual_revenue_usd": "87000000.00",
            "created_at": iso(8),
        },
        {
            "account_id": "ACC-004",
            "account_name": "HarborWell Health",
            "industry": "Healthcare",
            "segment": "Growth",
            "owner_user_id": owners[2],
            "region": "APAC",
            "country": "India",
            "status": "Active",
            "annual_revenue_usd": "22000000.00",
            "created_at": iso(12),
        },
    ]

    first_names = [
        "Aarav", "Maya", "Noah", "Emma", "Liam", "Olivia", "Ethan", "Sophia",
        "Arjun", "Zara", "Lucas", "Ava", "Mason", "Isla", "Logan", "Mia",
        "Kabir", "Anika", "James", "Ella", "Henry", "Chloe", "Leo", "Nora",
        "Rohan",
    ]
    last_names = [
        "Shah", "Patel", "Miller", "Davis", "Wilson", "Brown", "Taylor", "Clark",
        "Mehta", "Kapoor", "Lewis", "Young", "Walker", "Hall", "Allen", "King",
        "Rao", "Iyer", "Scott", "Green", "Baker", "Adams", "Nelson", "Carter",
        "Singh",
    ]
    titles = [
        "Chief Medical Officer", "VP Operations", "Procurement Lead", "IT Director",
        "Finance Controller", "Clinical Program Manager", "Transformation Lead",
        "Patient Experience Lead", "Data Platform Owner", "Compliance Manager",
    ]
    contacts = []
    for index in range(100):
        account = accounts[index % len(accounts)]
        first_name = first_names[index % len(first_names)]
        last_name = last_names[(index * 3) % len(last_names)]
        contacts.append(
            {
                "contact_id": f"CON-{index + 1:03d}",
                "account_id": account["account_id"],
                "first_name": first_name,
                "last_name": last_name,
                "title": titles[index % len(titles)],
                "email": f"{first_name.lower()}.{last_name.lower()}{index + 1}@example-crm.local",
                "phone": f"+1-555-{2000 + index:04d}",
                "owner_user_id": owners[index % len(owners)],
                "status": "Active" if index % 9 else "Engaged",
                "created_at": iso(15 + index),
            }
        )

    vendors = [
        ("VEN-001", "CloudWorks Implementation Partners LLC", "CloudWorks", "Systems Integrator", "Low", "United States"),
        ("VEN-002", "DataBridge Analytics Ltd", "DataBridge", "Analytics", "Medium", "United Kingdom"),
        ("VEN-003", "SecureOps Global Pvt Ltd", "SecureOps", "Security", "Low", "India"),
        ("VEN-004", "PeopleFlow Consulting Inc", "PeopleFlow", "Consulting", "Medium", "United States"),
        ("VEN-005", "MedStack Integration GmbH", "MedStack", "Platform", "High", "Germany"),
    ]
    vendor_rows = [
        {
            "vendor_id": vendor_id,
            "legal_name": legal_name,
            "display_name": display_name,
            "vendor_type": vendor_type,
            "status": "Active",
            "primary_contact_name": f"{display_name} Delivery Desk",
            "primary_contact_email": f"delivery@{display_name.lower()}.example",
            "default_currency": "USD",
            "risk_tier": risk_tier,
            "country": country,
            "onboarding_status": "Approved",
            "created_at": iso(20 + index),
        }
        for index, (vendor_id, legal_name, display_name, vendor_type, risk_tier, country) in enumerate(vendors)
    ]

    teams = [
        {
            "team_id": "TEAM-001",
            "team_name": "CRM Delivery Team",
            "team_type": "Delivery",
            "lead_user_id": owners[0],
            "capacity_fte": "8.50",
            "region": "Global",
            "status": "Active",
            "created_at": iso(30),
        },
        {
            "team_id": "TEAM-002",
            "team_name": "Revenue Operations Team",
            "team_type": "Operations",
            "lead_user_id": owners[1],
            "capacity_fte": "5.00",
            "region": "North America",
            "status": "Active",
            "created_at": iso(31),
        },
    ]

    lead_statuses = ["New", "Working", "Qualified", "Converted", "Nurture"]
    sources = ["Webinar", "Referral", "Website", "Partner", "Event"]
    leads = []
    for index in range(10):
        account = accounts[index % len(accounts)]
        contact = contacts[index * 3]
        converted = index in {3, 7}
        leads.append(
            {
                "lead_id": f"LEAD-{index + 1:03d}",
                "lead_name": f"{contact['first_name']} {contact['last_name']} Expansion Interest",
                "company_name": account["account_name"],
                "email": contact["email"],
                "phone": contact["phone"],
                "source": sources[index % len(sources)],
                "status": "Converted" if converted else lead_statuses[index % len(lead_statuses)],
                "score": 55 + index * 4,
                "owner_user_id": owners[index % len(owners)],
                "account_id": account["account_id"],
                "converted_contact_id": contact["contact_id"] if converted else "",
                "created_at": iso(45 + index),
                "converted_at": iso(70 + index) if converted else "",
            }
        )

    stages = ["Discovery", "Qualification", "Proposal", "Negotiation", "Closed Won"]
    opportunities = []
    for index in range(10):
        account = accounts[index % len(accounts)]
        contact = contacts[index * 5]
        closed_won = index in {4, 9}
        opportunities.append(
            {
                "opportunity_id": f"OPP-{index + 1:03d}",
                "opportunity_name": f"{account['account_name']} {['CRM Modernization', 'Analytics Rollout', 'Integration Program'][index % 3]}",
                "account_id": account["account_id"],
                "primary_contact_id": contact["contact_id"],
                "owner_user_id": owners[index % len(owners)],
                "stage": "Closed Won" if closed_won else stages[index % 4],
                "status": "Won" if closed_won else "Open",
                "value_usd": f"{180000 + index * 45000:.2f}",
                "probability": 100 if closed_won else 25 + index * 6,
                "expected_close_date": iso(100 + index * 9),
                "close_date": iso(105 + index * 9) if closed_won else "",
                "loss_reason": "",
                "created_at": iso(50 + index),
            }
        )

    projects = []
    risk_cycle = ["Green", "Amber", "Green", "Red", "Amber"]
    for index in range(15):
        opportunity = opportunities[index % len(opportunities)]
        vendor = vendor_rows[index % len(vendor_rows)]
        status = ["Planning", "Active", "Active", "On Hold", "Completed"][index % 5]
        projects.append(
            {
                "project_id": f"PROJ-{index + 1:03d}",
                "project_name": f"{opportunity['opportunity_name']} Phase {index // 5 + 1}",
                "program_name": ["Revenue Transformation", "Care Delivery Platform", "Data Quality Program"][index % 3],
                "status": status,
                "owner_user_id": owners[index % len(owners)],
                "sponsor_user_id": owners[(index + 1) % len(owners)],
                "start_date": iso(75 + index * 4),
                "target_end_date": iso(180 + index * 5),
                "actual_end_date": iso(170 + index * 5) if status == "Completed" else "",
                "budget_usd": f"{250000 + index * 30000:.2f}",
                "cost_to_date_usd": f"{45000 + index * 12500:.2f}",
                "reporting_currency": "USD",
                "primary_vendor_id": vendor["vendor_id"],
                "risk_status": risk_cycle[index % len(risk_cycle)],
                "last_activity_date": iso(95 + index * 3),
            }
        )

    assignments = []
    for index in range(10):
        project = projects[index]
        team = teams[index % len(teams)]
        vendor = vendor_rows[index % len(vendor_rows)]
        subject_type = "Vendor" if index % 2 else "Team"
        assignments.append(
            {
                "assignment_id": f"ASN-{index + 1:03d}",
                "subject_type": subject_type,
                "subject_id": vendor["vendor_id"] if subject_type == "Vendor" else team["team_id"],
                "team_id": team["team_id"],
                "project_id": project["project_id"],
                "role_on_project": ["Implementation Lead", "Business Analyst", "Data Engineer", "QA Lead", "Change Manager"][index % 5],
                "allocation_pct": f"{40 + (index % 4) * 15:.2f}",
                "start_date": project["start_date"],
                "end_date": project["target_end_date"],
                "vendor_id": vendor["vendor_id"] if subject_type == "Vendor" else "",
                "billable_classification": "Billable" if index % 3 else "Non Billable",
                "status": "Active",
            }
        )

    contracts = []
    for index in range(10):
        vendor = vendor_rows[index % len(vendor_rows)]
        project = projects[index]
        contracts.append(
            {
                "contract_id": f"CTR-{index + 1:03d}",
                "vendor_id": vendor["vendor_id"],
                "project_id": project["project_id"],
                "contract_type": ["MSA", "SOW", "Subscription", "Support"][index % 4],
                "currency": "USD",
                "total_contract_value": f"{90000 + index * 22000:.2f}",
                "start_date": project["start_date"],
                "end_date": project["target_end_date"],
                "renewal_notice_days": 60 if index % 2 else 90,
                "status": "Active",
                "rate_card_ref": f"RC-{vendor['vendor_id'][-3:]}-{2026}",
            }
        )

    cost_types = ["Services", "License", "Travel", "Support", "Cloud"]
    invoice_statuses = ["Draft", "Submitted", "Approved", "Paid"]
    cost_lines = []
    for index in range(10):
        project = projects[index]
        contract = contracts[index]
        amount = 12000 + index * 3500
        cost_lines.append(
            {
                "cost_line_id": f"COST-{index + 1:03d}",
                "project_id": project["project_id"],
                "vendor_id": contract["vendor_id"],
                "contract_id": contract["contract_id"],
                "cost_date": iso(100 + index * 7),
                "cost_type": cost_types[index % len(cost_types)],
                "description": f"{cost_types[index % len(cost_types)]} for {project['project_name']}",
                "currency": "USD",
                "amount": f"{amount:.2f}",
                "fx_rate_to_usd": "1.000000",
                "amount_usd": f"{amount:.2f}",
                "invoice_status": invoice_statuses[index % len(invoice_statuses)],
            }
        )

    tasks = []
    linked_entities = [
        ("Account", accounts[0]["account_id"]),
        ("Contact", contacts[0]["contact_id"]),
        ("Lead", leads[0]["lead_id"]),
        ("Opportunity", opportunities[0]["opportunity_id"]),
        ("Project", projects[0]["project_id"]),
    ]
    for index in range(10):
        entity_type, entity_id = linked_entities[index % len(linked_entities)]
        completed = index in {2, 6}
        tasks.append(
            {
                "task_id": f"TASK-{index + 1:03d}",
                "title": f"{['Follow up', 'Prepare review', 'Validate budget', 'Schedule workshop', 'Send proposal'][index % 5]} for {entity_id}",
                "linked_entity_type": entity_type,
                "linked_entity_id": entity_id,
                "owner_user_id": owners[index % len(owners)],
                "priority": ["High", "Medium", "Low"][index % 3],
                "status": "Completed" if completed else ["Open", "In Progress"][index % 2],
                "due_date": iso(120 + index * 3),
                "completed_at": iso(118 + index * 3) if completed else "",
                "created_at": iso(80 + index),
            }
        )

    order = [
        ("accounts.csv", "Account master data"),
        ("contacts.csv", "Contacts linked to accounts"),
        ("vendors.csv", "Vendors used by projects, contracts, assignments, and cost lines"),
        ("teams.csv", "Internal delivery and operations teams"),
        ("leads.csv", "Leads tied back to accounts and contacts where converted"),
        ("opportunities.csv", "Opportunities tied to accounts and primary contacts"),
        ("projects.csv", "Projects tied to vendors and opportunity themes"),
        ("assignments.csv", "Assignments tied to teams, vendors, and projects"),
        ("contracts.csv", "Contracts tied to vendors and projects"),
        ("cost_lines.csv", "Cost lines tied to projects, vendors, and contracts"),
        ("tasks.csv", "Tasks linked across CRM entities"),
    ]
    write_csv("00_import_order_and_notes.csv", ["file_name", "notes"], [{"file_name": name, "notes": notes} for name, notes in order])

    write_csv("accounts.csv", list(accounts[0].keys()), accounts)
    write_csv("contacts.csv", list(contacts[0].keys()), contacts)
    write_csv("vendors.csv", list(vendor_rows[0].keys()), vendor_rows)
    write_csv("teams.csv", list(teams[0].keys()), teams)
    write_csv("leads.csv", list(leads[0].keys()), leads)
    write_csv("opportunities.csv", list(opportunities[0].keys()), opportunities)
    write_csv("projects.csv", list(projects[0].keys()), projects)
    write_csv("assignments.csv", list(assignments[0].keys()), assignments)
    write_csv("contracts.csv", list(contracts[0].keys()), contracts)
    write_csv("cost_lines.csv", list(cost_lines[0].keys()), cost_lines)
    write_csv("tasks.csv", list(tasks[0].keys()), tasks)

    print(f"Wrote demo CSV dataset to {CSV_DIR}")


if __name__ == "__main__":
    main()
