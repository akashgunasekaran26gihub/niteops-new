import pytest
from fastapi import status

def test_tenant_isolation_ticket_creation_and_access(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    emp_b = seed_data["emp_b"]
    cat_a = seed_data["cat_a"]
    cat_b = seed_data["cat_b"]

    headers_a = auth_headers(emp_a)
    headers_b = auth_headers(emp_b)

    # 1. Tenant A employee creates ticket in Tenant A
    create_payload = {
        "title": "Tenant A Confidential Issue",
        "description": "Sensitive internal operational problem",
        "category_id": cat_a.id,
        "priority": "HIGH"
    }
    res = client.post("/api/v1/employee/tickets", json=create_payload, headers=headers_a)
    assert res.status_code == status.HTTP_201_CREATED
    ticket_a = res.json()
    ticket_a_id = ticket_a["id"]
    assert ticket_a["tenant_id"] == seed_data["tenant_a"].id

    # 2. Tenant B employee attempts to access Tenant A ticket -> REJECTED (404/403)
    res_b = client.get(f"/api/v1/employee/tickets/{ticket_a_id}", headers=headers_b)
    assert res_b.status_code in (status.HTTP_404_NOT_FOUND, status.HTTP_403_FORBIDDEN)

    # 3. Tenant B employee attempts to comment on Tenant A ticket -> REJECTED (404/403)
    comment_payload = {"content": "Cross-tenant malicious comment", "is_internal": False}
    res_comment_b = client.post(f"/api/v1/employee/tickets/{ticket_a_id}/comments", json=comment_payload, headers=headers_b)
    assert res_comment_b.status_code in (status.HTTP_404_NOT_FOUND, status.HTTP_403_FORBIDDEN)

    # 4. Tenant B technician attempts to assign Tenant A ticket -> REJECTED (404/403)
    tech_b = seed_data["tech_b"]
    headers_tech_b = auth_headers(tech_b)
    assign_payload = {"new_technician_id": tech_b.id}
    res_assign = client.post(f"/api/v1/technician/tickets/{ticket_a_id}/assign", json=assign_payload, headers=headers_tech_b)
    assert res_assign.status_code in (status.HTTP_404_NOT_FOUND, status.HTTP_403_FORBIDDEN)

    # 5. Tenant B user attempts to query Tenant A ticket status via Chatbot -> REJECTED (404/403)
    status_payload = {"ticket_number": ticket_a["ticket_number"]}
    res_chat_status = client.post("/api/v1/chatbot/ticket-status", json=status_payload, headers=headers_b)
    assert res_chat_status.status_code in (status.HTTP_404_NOT_FOUND, status.HTTP_403_FORBIDDEN)

def test_tenant_b_cannot_use_tenant_a_category(client, seed_data, auth_headers):
    emp_b = seed_data["emp_b"]
    cat_a = seed_data["cat_a"] # Category from Tenant A
    headers_b = auth_headers(emp_b)

    # Attempt to create ticket in Tenant B referencing Tenant A's category -> REJECTED (404)
    create_payload = {
        "title": "Cross Tenant Category Test",
        "description": "Testing category isolation",
        "category_id": cat_a.id,
        "priority": "LOW"
    }
    res = client.post("/api/v1/employee/tickets", json=create_payload, headers=headers_b)
    assert res.status_code == status.HTTP_404_NOT_FOUND

def test_tenant_id_in_request_body_is_ignored_and_server_authoritative(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    cat_a = seed_data["cat_a"]
    headers_a = auth_headers(emp_a)

    # Malicious attempt to spoof tenant_id in request body
    malicious_payload = {
        "title": "Tenant Spoofing Attempt",
        "description": "Attempting to write into Tenant B",
        "category_id": cat_a.id,
        "priority": "MEDIUM",
        "tenant_id": seed_data["tenant_b"].id # Spoofed
    }
    res = client.post("/api/v1/employee/tickets", json=malicious_payload, headers=headers_a)
    assert res.status_code == status.HTTP_201_CREATED
    data = res.json()
    # The server MUST strictly enforce tenant_a.id from the authenticated token
    assert data["tenant_id"] == seed_data["tenant_a"].id
    assert data["tenant_id"] != seed_data["tenant_b"].id
