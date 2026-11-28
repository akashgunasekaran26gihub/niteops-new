import io
import pytest
from fastapi import status

def test_valid_attachment_upload_and_download(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    cat_a = seed_data["cat_a"]
    headers_a = auth_headers(emp_a)

    # Create ticket
    t_res = client.post("/api/v1/employee/tickets", json={
        "title": "Attachment test ticket",
        "description": "Attaching diagnostic crash dump",
        "category_id": cat_a.id
    }, headers=headers_a)
    ticket_id = t_res.json()["id"]

    # 1. Valid PDF file with magic bytes
    pdf_content = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF"
    files = {"file": ("crash_report.pdf", pdf_content, "application/pdf")}
    up_res = client.post(f"/api/v1/tickets/{ticket_id}/attachments", files=files, headers=headers_a)
    assert up_res.status_code == status.HTTP_200_OK
    att_data = up_res.json()
    assert att_data["filename"] == "crash_report.pdf"
    assert "checksum_sha256" in att_data

    # 2. Download authorized attachment
    att_id = att_data["id"]
    dl_res = client.get(f"/api/v1/attachments/{att_id}", headers=headers_a)
    assert dl_res.status_code == status.HTTP_200_OK
    assert dl_res.content == pdf_content

def test_unsupported_attachment_extension_rejected(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    cat_a = seed_data["cat_a"]
    headers_a = auth_headers(emp_a)

    t_res = client.post("/api/v1/employee/tickets", json={
        "title": "Security test ticket",
        "description": "Testing rejection of executable scripts",
        "category_id": cat_a.id
    }, headers=headers_a)
    ticket_id = t_res.json()["id"]

    # Dangerous executable extension .exe -> 415 Unsupported Media Type
    files = {"file": ("malware.exe", b"MZ\x90\x00\x03\x00\x00\x00", "application/x-msdownload")}
    res = client.post(f"/api/v1/tickets/{ticket_id}/attachments", files=files, headers=headers_a)
    assert res.status_code == status.HTTP_415_UNSUPPORTED_MEDIA_TYPE

def test_spoofed_attachment_magic_bytes_rejected(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    cat_a = seed_data["cat_a"]
    headers_a = auth_headers(emp_a)

    t_res = client.post("/api/v1/employee/tickets", json={
        "title": "Spoofing test ticket",
        "description": "Testing rejection of disguised files",
        "category_id": cat_a.id
    }, headers=headers_a)
    ticket_id = t_res.json()["id"]

    # File named disguised.png but containing non-png garbage
    fake_png = b"THIS IS NOT A REAL PNG IMAGE HEADER"
    files = {"file": ("disguised.png", fake_png, "image/png")}
    res = client.post(f"/api/v1/tickets/{ticket_id}/attachments", files=files, headers=headers_a)
    assert res.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

def test_cross_tenant_attachment_access_rejected(client, seed_data, auth_headers):
    emp_a = seed_data["emp_a"]
    emp_b = seed_data["emp_b"]
    cat_a = seed_data["cat_a"]
    headers_a = auth_headers(emp_a)
    headers_b = auth_headers(emp_b)

    # Tenant A creates ticket and uploads file
    t_res = client.post("/api/v1/employee/tickets", json={
        "title": "Confidential Tenant A Contract",
        "description": "Contains proprietary SLA terms",
        "category_id": cat_a.id
    }, headers=headers_a)
    ticket_id = t_res.json()["id"]

    pdf_content = b"%PDF-1.4\nConfidential Data\n%%EOF"
    files = {"file": ("contract.pdf", pdf_content, "application/pdf")}
    up_res = client.post(f"/api/v1/tickets/{ticket_id}/attachments", files=files, headers=headers_a)
    att_id = up_res.json()["id"]

    # Tenant B attempts to download Tenant A's attachment -> REJECTED (404/403)
    dl_res_b = client.get(f"/api/v1/attachments/{att_id}", headers=headers_b)
    assert dl_res_b.status_code in (status.HTTP_404_NOT_FOUND, status.HTTP_403_FORBIDDEN)
