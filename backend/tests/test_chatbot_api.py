import pytest
from fastapi import status

def test_chatbot_collect_issue(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    headers = auth_headers(emp_a)

    req_payload = {
        "description": "My VPN keeps dropping and I cannot ping the internal database server",
        "os_version": "Windows 11 Pro 23H2",
        "error_code": "NET_CONN_RESET"
    }
    res = client.post("/api/v1/chatbot/collect-issue", json=req_payload, headers=headers)
    assert res.status_code == status.HTTP_200_OK
    data = res.json()
    assert "detected_symptoms" in data
    assert any("Network" in s for s in data["detected_symptoms"])
    assert data["suggested_category"] == "Network Operations"
    assert len(data["troubleshooting_steps"]) > 0

def test_chatbot_get_suggestions_without_fake_ai(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    headers = auth_headers(emp_a)

    res = client.post("/api/v1/chatbot/suggestions", json={
        "query": "vpn disconnect and wifi internet problem"
    }, headers=headers)
    assert res.status_code == status.HTTP_200_OK
    data = res.json()
    assert data["count"] > 0
    assert any("VPN" in a["title"] for a in data["suggestions"])

def test_chatbot_create_ticket_and_check_status(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    headers = auth_headers(emp_a)

    # 1. Create ticket via chatbot
    chat_ticket_payload = {
        "title": "Chatbot Assisted Ticket",
        "description": "User reported Outlook sync failure",
        "symptoms": ["Mailbox out of sync", "Error 0x80040115"],
        "category_name": "Network & Security",
        "priority": "MEDIUM"
    }
    res = client.post("/api/v1/chatbot/create-ticket", json=chat_ticket_payload, headers=headers)
    assert res.status_code == status.HTTP_201_CREATED
    ticket = res.json()
    ticket_num = ticket["ticket_number"]
    ticket_id = ticket["id"]

    # 2. Check ticket status via chatbot
    status_res = client.post("/api/v1/chatbot/ticket-status", json={
        "ticket_number": ticket_num
    }, headers=headers)
    assert status_res.status_code == status.HTTP_200_OK
    status_data = status_res.json()
    assert status_data["ticket_number"] == ticket_num
    assert status_data["status"] == "OPEN"
    assert status_data["response_due_at"] is not None

    # 3. Escalate to human
    esc_res = client.post("/api/v1/chatbot/escalate", json={
        "ticket_id": ticket_id,
        "reason": "Customer needs immediate live assistance"
    }, headers=headers)
    assert esc_res.status_code == status.HTTP_200_OK
    assert esc_res.json()["priority"] == "HIGH"
