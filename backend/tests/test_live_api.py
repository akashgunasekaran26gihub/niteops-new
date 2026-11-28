import os
import io
import pytest
import requests

BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000/api/v1")

@pytest.fixture(scope="session")
def tokens():
    # Login as Employee A (Tenant 1: niteops-enterprise)
    res_emp = requests.post(f"{BASE_URL}/auth/login", json={
        "email": "employee@niteops.com",
        "password": "Emp@NiteOps2026",
        "tenant_slug": "niteops-enterprise"
    })
    assert res_emp.status_code == 200, f"Emp login failed: {res_emp.text}"
    token_emp_a = res_emp.json()["access_token"]

    # Login as Technician A (Tenant 1: niteops-enterprise)
    res_tech = requests.post(f"{BASE_URL}/auth/login", json={
        "email": "tech@niteops.com",
        "password": "Tech@NiteOps2026",
        "tenant_slug": "niteops-enterprise"
    })
    assert res_tech.status_code == 200, f"Tech login failed: {res_tech.text}"
    token_tech_a = res_tech.json()["access_token"]

    # Login as Admin A (Tenant 1: niteops-enterprise)
    res_admin = requests.post(f"{BASE_URL}/auth/login", json={
        "email": "admin@niteops.com",
        "password": "Admin@NiteOps2026",
        "tenant_slug": "niteops-enterprise"
    })
    assert res_admin.status_code == 200, f"Admin login failed: {res_admin.text}"
    token_admin_a = res_admin.json()["access_token"]

    # Login as Employee B (Tenant 2: acme-solutions)
    res_emp_b = requests.post(f"{BASE_URL}/auth/login", json={
        "email": "alice@acme.com",
        "password": "Alice@Acme2026",
        "tenant_slug": "acme-solutions"
    })
    assert res_emp_b.status_code == 200, f"Emp B login failed: {res_emp_b.text}"
    token_emp_b = res_emp_b.json()["access_token"]

    return {
        "emp_a": {"Authorization": f"Bearer {token_emp_a}"},
        "tech_a": {"Authorization": f"Bearer {token_tech_a}"},
        "admin_a": {"Authorization": f"Bearer {token_admin_a}"},
        "emp_b": {"Authorization": f"Bearer {token_emp_b}"}
    }

# 1. AUTH & RBAC TESTS
def test_unauthenticated_rejected():
    res = requests.get(f"{BASE_URL}/employee/tickets")
    assert res.status_code == 401

def test_employee_cannot_access_technician_routes(tokens):
    res = requests.get(f"{BASE_URL}/technician/tickets/unassigned", headers=tokens["emp_a"])
    assert res.status_code == 403

def test_technician_cannot_access_admin_routes(tokens):
    res = requests.get(f"{BASE_URL}/admin/audit-events", headers=tokens["tech_a"])
    assert res.status_code == 403

def test_admin_can_access_admin_routes(tokens):
    res = requests.get(f"{BASE_URL}/admin/audit-events", headers=tokens["admin_a"])
    assert res.status_code == 200

# 2. TENANT ISOLATION TESTS
def test_tenant_isolation_complete(tokens):
    # Get a category in Tenant A
    cat_res = requests.get(f"{BASE_URL}/admin/categories", headers=tokens["admin_a"])
    assert cat_res.status_code == 200
    cat_a_id = cat_res.json()[0]["id"]

    # Tenant A Employee creates ticket
    create_res = requests.post(f"{BASE_URL}/employee/tickets", json={
        "title": "Confidential Tenant A Network Ticket",
        "description": "Internal database server latency",
        "category_id": cat_a_id,
        "priority": "HIGH"
    }, headers=tokens["emp_a"])
    assert create_res.status_code == 201
    ticket = create_res.json()
    ticket_id = ticket["id"]
    ticket_num = ticket["ticket_number"]

    # Tenant B attempts to read Tenant A ticket -> 404/403
    read_res_b = requests.get(f"{BASE_URL}/employee/tickets/{ticket_id}", headers=tokens["emp_b"])
    assert read_res_b.status_code in (404, 403)

    # Tenant B attempts to comment on Tenant A ticket -> 404/403
    comment_res_b = requests.post(f"{BASE_URL}/employee/tickets/{ticket_id}/comments", json={
        "content": "Malicious comment from Tenant B"
    }, headers=tokens["emp_b"])
    assert comment_res_b.status_code in (404, 403)

    # Tenant B attempts to check status via Chatbot -> 404/403
    chat_status_b = requests.post(f"{BASE_URL}/chatbot/ticket-status", json={
        "ticket_number": ticket_num
    }, headers=tokens["emp_b"])
    assert chat_status_b.status_code in (404, 403)

# 3. TICKET LIFECYCLE & SERVER-AUTHORITATIVE TRANSITIONS
def test_ticket_lifecycle_transitions(tokens):
    cat_res = requests.get(f"{BASE_URL}/admin/categories", headers=tokens["admin_a"])
    cat_id = cat_res.json()[0]["id"]

    # Create ticket -> OPEN
    res_create = requests.post(f"{BASE_URL}/employee/tickets", json={
        "title": "Lifecycle E2E Verification",
        "description": "Validating server-authoritative state transitions",
        "category_id": cat_id,
        "priority": "MEDIUM"
    }, headers=tokens["emp_a"])
    assert res_create.status_code == 201
    ticket_id = res_create.json()["id"]

    # Invalid jump: OPEN -> PENDING_USER -> REJECTED (422)
    bad_res = requests.post(f"{BASE_URL}/technician/tickets/{ticket_id}/status", json={
        "status": "PENDING_USER"
    }, headers=tokens["tech_a"])
    assert bad_res.status_code == 422

    # Valid: OPEN -> ASSIGNED
    assign_res = requests.post(f"{BASE_URL}/technician/tickets/{ticket_id}/assign", json={
        "reason": "Assigning to duty technician"
    }, headers=tokens["tech_a"])
    assert assign_res.status_code == 200

    # Valid: ASSIGNED -> IN_PROGRESS
    prog_res = requests.post(f"{BASE_URL}/technician/tickets/{ticket_id}/status", json={
        "status": "IN_PROGRESS"
    }, headers=tokens["tech_a"])
    assert prog_res.status_code == 200
    assert prog_res.json()["status"] == "IN_PROGRESS"

    # Valid: IN_PROGRESS -> PENDING_USER
    pend_res = requests.post(f"{BASE_URL}/technician/tickets/{ticket_id}/status", json={
        "status": "PENDING_USER"
    }, headers=tokens["tech_a"])
    assert pend_res.status_code == 200
    assert pend_res.json()["status"] == "PENDING_USER"

    # Valid: User comments -> auto advances back to IN_PROGRESS
    com_res = requests.post(f"{BASE_URL}/employee/tickets/{ticket_id}/comments", json={
        "content": "Requested details provided."
    }, headers=tokens["emp_a"])
    assert com_res.status_code == 201

    check_res = requests.get(f"{BASE_URL}/technician/tickets/{ticket_id}", headers=tokens["tech_a"])
    assert check_res.json()["status"] == "IN_PROGRESS"

    # Invalid: RESOLVED without resolution notes -> REJECTED (422)
    bad_res_res = requests.post(f"{BASE_URL}/technician/tickets/{ticket_id}/status", json={
        "status": "RESOLVED"
    }, headers=tokens["tech_a"])
    assert bad_res_res.status_code == 422

    # Valid: RESOLVED with notes
    res_res = requests.post(f"{BASE_URL}/technician/tickets/{ticket_id}/resolve", json={
        "status": "RESOLVED",
        "resolution_notes": "Issue successfully verified and resolved."
    }, headers=tokens["tech_a"])
    assert res_res.status_code == 200
    assert res_res.json()["status"] == "RESOLVED"

    # Valid: RESOLVED -> CLOSED
    close_res = requests.post(f"{BASE_URL}/technician/tickets/{ticket_id}/status", json={
        "status": "CLOSED"
    }, headers=tokens["tech_a"])
    assert close_res.status_code == 200
    assert close_res.json()["status"] == "CLOSED"

    # Submit satisfaction rating on closed ticket
    sat_res = requests.post(f"{BASE_URL}/employee/tickets/{ticket_id}/satisfaction", json={
        "rating": 5,
        "feedback": "Outstanding turnaround time and support."
    }, headers=tokens["emp_a"])
    assert sat_res.status_code == 201

# 4. SECURE ATTACHMENTS
def test_attachment_security(tokens):
    cat_res = requests.get(f"{BASE_URL}/admin/categories", headers=tokens["admin_a"])
    cat_id = cat_res.json()[0]["id"]

    res_create = requests.post(f"{BASE_URL}/employee/tickets", json={
        "title": "Attachment Security Ticket",
        "description": "Testing secure uploads and validation",
        "category_id": cat_id
    }, headers=tokens["emp_a"])
    ticket_id = res_create.json()["id"]

    # 1. Valid PDF upload
    pdf_bytes = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"
    files = {"file": ("diagnostic.pdf", pdf_bytes, "application/pdf")}
    up_res = requests.post(f"{BASE_URL}/tickets/{ticket_id}/attachments", files=files, headers=tokens["emp_a"])
    assert up_res.status_code == 200
    att_id = up_res.json()["id"]

    # 2. Reject executable .exe -> 415
    files_exe = {"file": ("trojan.exe", b"MZ\x90\x00\x03\x00\x00\x00", "application/x-msdownload")}
    up_exe = requests.post(f"{BASE_URL}/tickets/{ticket_id}/attachments", files=files_exe, headers=tokens["emp_a"])
    assert up_exe.status_code == 415

    # 3. Reject spoofed magic bytes -> 422
    files_spoofed = {"file": ("fake.png", b"NOT_A_PNG_FILE_HEADER", "image/png")}
    up_spoofed = requests.post(f"{BASE_URL}/tickets/{ticket_id}/attachments", files=files_spoofed, headers=tokens["emp_a"])
    assert up_spoofed.status_code == 422

    # 4. Cross-tenant download rejected -> 404/403
    dl_b = requests.get(f"{BASE_URL}/attachments/{att_id}", headers=tokens["emp_b"])
    assert dl_b.status_code in (404, 403)

    # 5. Authorized download -> 200
    dl_a = requests.get(f"{BASE_URL}/attachments/{att_id}", headers=tokens["emp_a"])
    assert dl_a.status_code == 200
    assert dl_a.content == pdf_bytes

# 5. CHATBOT API TESTS
def test_chatbot_api(tokens):
    # Collect issue
    coll_res = requests.post(f"{BASE_URL}/chatbot/collect-issue", json={
        "description": "UltraViewer remote session blocked clipboard",
        "os_version": "Windows 11"
    }, headers=tokens["emp_a"])
    assert coll_res.status_code == 200
    assert "detected_symptoms" in coll_res.json()

    # Suggestions (non-AI rule based)
    sug_res = requests.post(f"{BASE_URL}/chatbot/suggestions", json={
        "query": "clipboard dlp ultraviewer blocked"
    }, headers=tokens["emp_a"])
    assert sug_res.status_code == 200
    assert sug_res.json()["count"] > 0

    # Create ticket from chatbot
    chat_ticket = requests.post(f"{BASE_URL}/chatbot/create-ticket", json={
        "title": "Chatbot Generated Ticket",
        "description": "Printer queue stalled",
        "symptoms": ["Spooler error", "Jobs queued"],
        "category_name": "Hardware & Workstation",
        "priority": "MEDIUM"
    }, headers=tokens["emp_a"])
    assert chat_ticket.status_code == 201
    ticket_id = chat_ticket.json()["id"]

    # Escalate to human
    esc_res = requests.post(f"{BASE_URL}/chatbot/escalate", json={
        "ticket_id": ticket_id,
        "reason": "Urgent executive print requirement"
    }, headers=tokens["emp_a"])
    assert esc_res.status_code == 200
    assert esc_res.json()["priority"] == "HIGH"
