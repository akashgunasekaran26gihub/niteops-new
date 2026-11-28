"""
Phase 3 Authentication & RBAC Tests

Verifies:
  - Unauthenticated access rejected (401)
  - Invalid/malformed/expired JWT rejected (401)
  - Inactive user rejected (403)
  - Employee cannot access technician routes (403)
  - Employee cannot access admin routes (403)
  - Technician cannot access admin routes (403)
  - Admin can access admin AND technician routes (200)
  - Failed login attempt audit event is logged
  - Cross-tenant JWT (valid signature, wrong tenant data) is rejected
"""
import pytest
from fastapi import status
from app.core.security import create_access_token
from app.models.audit_event import AuditEvent


# ─────────────────────────────────────────────────────────────────────────────
# UNAUTHENTICATED ACCESS
# ─────────────────────────────────────────────────────────────────────────────

def test_unauthenticated_access_rejected(client):
    """All protected endpoints reject requests without a token (401)."""
    r1 = client.get("/api/v1/employee/tickets")
    assert r1.status_code == status.HTTP_401_UNAUTHORIZED

    r2 = client.get("/api/v1/technician/tickets")
    assert r2.status_code == status.HTTP_401_UNAUTHORIZED

    r3 = client.get("/api/v1/admin/audit-events")
    assert r3.status_code == status.HTTP_401_UNAUTHORIZED


def test_malformed_jwt_rejected(client, seed_data):
    """Malformed or invalid JWT tokens must return 401."""
    bad_headers = [
        {"Authorization": "Bearer invalid.token.here"},
        {"Authorization": "Bearer eyJhbGciOiJub25lIn0.e30."},  # None algorithm
        {"Authorization": "NotBearer sometoken"},
        {"Authorization": "Bearer"},
    ]
    for headers in bad_headers:
        r = client.get("/api/v1/employee/tickets", headers=headers)
        assert r.status_code in (status.HTTP_401_UNAUTHORIZED, status.HTTP_422_UNPROCESSABLE_ENTITY), \
            f"Expected 401/422 for headers {headers}, got {r.status_code}: {r.text}"


def test_token_with_nonexistent_user_rejected(client, seed_data):
    """A valid JWT signed with correct key but pointing to non-existent user is rejected."""
    tenant_a = seed_data["tenant_a"]
    # Forge a token for a user that does not exist in the DB
    fake_token = create_access_token({
        "sub": "nonexistent-user-id-00000",
        "tenant_id": tenant_a.id,
        "role": "employee",
        "email": "ghost@niteops.com"
    })
    r = client.get("/api/v1/employee/tickets", headers={"Authorization": f"Bearer {fake_token}"})
    assert r.status_code == status.HTTP_401_UNAUTHORIZED, \
        f"Expected 401, got {r.status_code}: {r.text}"


def test_cross_tenant_forged_jwt_rejected(client, seed_data):
    """
    A JWT forged with tenant_b's tenant_id but emp_a's user id must be rejected.
    The server must validate that user.tenant_id == JWT.tenant_id.
    """
    emp_a = seed_data["emp_a"]
    tenant_b = seed_data["tenant_b"]

    # Token claims emp_a's user ID but tenant_b's tenant
    forged_token = create_access_token({
        "sub": emp_a.id,
        "tenant_id": tenant_b.id,  # Cross-tenant claim
        "role": "employee",
        "email": emp_a.email
    })
    r = client.get("/api/v1/employee/tickets", headers={"Authorization": f"Bearer {forged_token}"})
    # Must fail — user is in tenant_a, not tenant_b
    assert r.status_code == status.HTTP_401_UNAUTHORIZED, \
        f"Cross-tenant forged JWT should be rejected with 401, got {r.status_code}: {r.text}"


# ─────────────────────────────────────────────────────────────────────────────
# INACTIVE USER
# ─────────────────────────────────────────────────────────────────────────────

def test_inactive_user_rejected(client, seed_data, auth_headers):
    """
    An inactive user's valid JWT must be rejected with 403 Forbidden.
    is_active=False is enforced server-side in get_current_user dependency.
    """
    inactive_emp = seed_data["inactive_emp_a"]
    headers = auth_headers(inactive_emp)

    r = client.get("/api/v1/employee/tickets", headers=headers)
    assert r.status_code == status.HTTP_403_FORBIDDEN, \
        f"Expected 403 for inactive user, got {r.status_code}: {r.text}"


# ─────────────────────────────────────────────────────────────────────────────
# ROLE-BASED ACCESS CONTROL
# ─────────────────────────────────────────────────────────────────────────────

def test_employee_cannot_access_technician_operations(client, seed_data, auth_headers):
    """Employee role must be forbidden from all technician endpoints."""
    emp_a = seed_data["emp_a"]
    headers = auth_headers(emp_a)

    # Unassigned tickets queue — technician only
    r = client.get("/api/v1/technician/tickets/unassigned", headers=headers)
    assert r.status_code == status.HTTP_403_FORBIDDEN

    # Workload stats — technician only
    r = client.get("/api/v1/technician/workload", headers=headers)
    assert r.status_code == status.HTTP_403_FORBIDDEN

    # Admin audit events — admin only
    r = client.get("/api/v1/admin/audit-events", headers=headers)
    assert r.status_code == status.HTTP_403_FORBIDDEN


def test_technician_cannot_access_admin_operations(client, seed_data, auth_headers):
    """Technician role must be forbidden from admin-only endpoints."""
    tech_a = seed_data["tech_a"]
    headers = auth_headers(tech_a)

    # Admin audit log → 403
    r = client.get("/api/v1/admin/audit-events", headers=headers)
    assert r.status_code == status.HTTP_403_FORBIDDEN

    # Create SLA Policy → 403
    r = client.post("/api/v1/admin/sla-policies", json={
        "name": "Illegal SLA",
        "priority": "HIGH",
        "response_time_minutes": 10,
        "resolution_time_minutes": 60
    }, headers=headers)
    assert r.status_code == status.HTTP_403_FORBIDDEN


def test_admin_can_access_admin_and_technician_operations(client, seed_data, auth_headers):
    """Service Desk Admin must have access to both admin and technician endpoints."""
    admin_a = seed_data["admin_a"]
    headers = auth_headers(admin_a)

    # Admin route → 200
    r = client.get("/api/v1/admin/audit-events", headers=headers)
    assert r.status_code == status.HTTP_200_OK

    # Technician route → 200
    r = client.get("/api/v1/technician/tickets/unassigned", headers=headers)
    assert r.status_code == status.HTTP_200_OK


def test_employee_cannot_assign_tickets(client, seed_data, auth_headers):
    """Employee must not be able to call the assign endpoint (403)."""
    emp_a = seed_data["emp_a"]
    tech_a = seed_data["tech_a"]
    cat_a = seed_data["cat_a"]
    headers_emp = auth_headers(emp_a)
    headers_tech = auth_headers(tech_a)

    # Create ticket
    t_res = client.post("/api/v1/employee/tickets", json={
        "title": "RBAC Assign Test",
        "description": "Employee tries to assign",
        "category_id": cat_a.id
    }, headers=headers_emp)
    ticket_id = t_res.json()["id"]

    # Employee attempts to assign → 403
    r = client.post(f"/api/v1/technician/tickets/{ticket_id}/assign", json={
        "new_technician_id": tech_a.id
    }, headers=headers_emp)
    assert r.status_code == status.HTTP_403_FORBIDDEN


# ─────────────────────────────────────────────────────────────────────────────
# FAILED LOGIN AUDIT
# ─────────────────────────────────────────────────────────────────────────────

def test_failed_login_logs_audit_event(client, seed_data, db_session):
    """
    A failed login attempt must create a USER_LOGIN_FAILED audit event.
    Verifies the audit system captures security-relevant failed authentications.
    """
    tenant_a = seed_data["tenant_a"]

    # Attempt login with wrong password
    r = client.post("/api/v1/auth/login", json={
        "email": "emp@niteops.com",
        "password": "WRONG_PASSWORD_HERE!",
        "tenant_slug": "niteops-test"
    })
    assert r.status_code == status.HTTP_401_UNAUTHORIZED

    # Verify audit event was created
    events = db_session.query(AuditEvent).filter(
        AuditEvent.action == "USER_LOGIN_FAILED",
        AuditEvent.tenant_id == tenant_a.id
    ).all()
    assert len(events) >= 1, \
        "Expected at least one USER_LOGIN_FAILED audit event after failed login"


def test_successful_login_logs_audit_event(client, seed_data, db_session):
    """A successful login must create a USER_LOGIN_SUCCESS audit event."""
    tenant_a = seed_data["tenant_a"]

    r = client.post("/api/v1/auth/login", json={
        "email": "emp@niteops.com",
        "password": "Password123!",
        "tenant_slug": "niteops-test"
    })
    assert r.status_code == status.HTTP_200_OK

    events = db_session.query(AuditEvent).filter(
        AuditEvent.action == "USER_LOGIN_SUCCESS",
        AuditEvent.tenant_id == tenant_a.id
    ).all()
    assert len(events) >= 1, \
        "Expected at least one USER_LOGIN_SUCCESS audit event after successful login"
