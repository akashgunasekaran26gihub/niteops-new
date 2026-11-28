# NiteOps Enterprise IT Service Desk — API Specification (Phase 3)

**Version:** 3.0.0  
**Base URL:** `/api/v1`  
**Security Boundary:** Server-Authoritative Multi-Tenant Architecture  
**Interactive Docs:** Swagger UI at `/docs` | ReDoc at `/redoc`

---

## 1. Authentication & Security Architecture

### Authentication Mechanism
All protected endpoints require an HTTP `Authorization` header containing a JSON Web Token (JWT):
```http
Authorization: Bearer <access_token>
```

### Server-Authoritative Tenant Isolation Rule
The client **must never** supply `tenant_id` via request body, path parameter, or query strings.
The backend extracts `tenant_id` exclusively from the cryptographically verified JWT payload (`current_user.tenant_id`). Every database operation is strictly scoped to `tenant_id`. Any cross-tenant attempt returns `404 Not Found` or `403 Forbidden`.

### Role-Based Access Control (RBAC)
- `employee`: End-user submitting incidents, querying own tickets, adding public comments, uploading attachments, rating satisfaction.
- `technician`: IT technician claiming/assigning tickets, advancing lifecycle status, setting priorities, adding internal notes & public comments, managing appointments, viewing workload.
- `servicedesk_admin`: IT Service Desk Administrator managing categories, departments, technician groups, SLA policies, and viewing audit logs.
- `superadmin`: Global administrative operator.

---

## 2. API Endpoints Reference

### A. Authentication

#### 1. Login
* **Method:** `POST`
* **Path:** `/api/v1/auth/login`
* **Auth Required:** None (Public)
* **Request Schema:**
  ```json
  {
    "email": "employee@niteops.com",
    "password": "Emp@NiteOps2026",
    "tenant_slug": "niteops-enterprise"
  }
  ```
* **Response Schema (200 OK):**
  ```json
  {
    "access_token": "eyJhbGciOi...",
    "token_type": "bearer",
    "user_id": "u-emp-001",
    "tenant_id": "t-niteops-corp-001",
    "role": "employee",
    "full_name": "Corporate Employee",
    "email": "employee@niteops.com"
  }
  ```
* **Errors:** `401 Unauthorized` (Invalid tenant or credentials).

#### 2. Get Current User Profile
* **Method:** `GET`
* **Path:** `/api/v1/auth/me`
* **Auth Required:** Bearer Token (Any Role)
* **Response Schema (200 OK):**
  ```json
  {
    "id": "u-emp-001",
    "tenant_id": "t-niteops-corp-001",
    "email": "employee@niteops.com",
    "full_name": "Corporate Employee",
    "role": "employee",
    "department_id": "d-it-ops-001",
    "is_active": true,
    "created_at": "2026-11-28T12:00:00Z"
  }
  ```

---

### B. Employee IT Service Desk APIs

#### 1. Create Ticket
* **Method:** `POST`
* **Path:** `/api/v1/employee/tickets`
* **Auth Required:** Bearer Token (`employee`, `technician`, `servicedesk_admin`)
* **Request Schema:**
  ```json
  {
    "title": "VPN disconnections during video conference",
    "description": "Network adapter resets every 10 minutes",
    "category_id": "cat-a-01",
    "priority": "HIGH",
    "department_id": null
  }
  ```
* **Response Schema (201 Created):**
  ```json
  {
    "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    "tenant_id": "t-niteops-corp-001",
    "ticket_number": "TICK-202611-0001",
    "title": "VPN disconnections during video conference",
    "description": "Network adapter resets every 10 minutes",
    "status": "OPEN",
    "priority": "HIGH",
    "category_id": "cat-a-01",
    "department_id": "d-it-ops-001",
    "requester_id": "u-emp-001",
    "assigned_technician_id": null,
    "assigned_group_id": null,
    "sla_policy_id": "sla-a-01",
    "response_due_at": "2026-11-28T13:00:00Z",
    "resolution_due_at": "2026-11-29T10:00:00Z",
    "first_responded_at": null,
    "resolved_at": null,
    "closed_at": null,
    "is_response_breached": false,
    "is_resolution_breached": false,
    "resolution_notes": null,
    "created_at": "2026-11-28T12:00:00Z",
    "updated_at": "2026-11-28T12:00:00Z"
  }
  ```

#### 2. List Own Tickets
* **Method:** `GET`
* **Path:** `/api/v1/employee/tickets`
* **Auth Required:** Bearer Token
* **Query Parameters:**
  - `status`: Filter by status (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`)
  - `page`: Page index (default: 1)
  - `page_size`: Items per page (default: 10, max: 100)
* **Response Schema (200 OK):**
  ```json
  {
    "items": [ /* Array of Ticket objects */ ],
    "total": 1,
    "page": 1,
    "page_size": 10,
    "total_pages": 1
  }
  ```

#### 3. View Ticket Detail
* **Method:** `GET`
* **Path:** `/api/v1/employee/tickets/{ticket_id}`
* **Auth Required:** Bearer Token (Must be requester, assigned technician, or admin)
* **Response Schema (200 OK):** TicketDetail object with resolved requester name, technician name, category name, and department name.

#### 4. Add Public Comment
* **Method:** `POST`
* **Path:** `/api/v1/employee/tickets/{ticket_id}/comments`
* **Auth Required:** Bearer Token
* **Request Schema:**
  ```json
  {
    "content": "Updated diagnostic logs attached.",
    "is_internal": false
  }
  ```
* **Behavior:** Note that if an employee comments on a `PENDING_USER` ticket, the backend automatically transitions the ticket back to `IN_PROGRESS`.

#### 5. View Ticket History
* **Method:** `GET`
* **Path:** `/api/v1/employee/tickets/{ticket_id}/history`
* **Auth Required:** Bearer Token
* **Response Schema (200 OK):** Array of field transition records with actor name and timestamp.

#### 6. Submit Satisfaction Rating
* **Method:** `POST`
* **Path:** `/api/v1/employee/tickets/{ticket_id}/satisfaction`
* **Auth Required:** Bearer Token (Requester only)
* **Condition:** Ticket must be in `RESOLVED` or `CLOSED` state.
* **Request Schema:**
  ```json
  {
    "rating": 5,
    "feedback": "Prompt and effective resolution."
  }
  ```

---

### C. Technician IT Service Desk APIs

#### 1. View Unassigned / Assigned Queues
* **Methods:** `GET`
* **Paths:**
  - `/api/v1/technician/tickets/unassigned`
  - `/api/v1/technician/tickets/assigned`
  - `/api/v1/technician/tickets` (all tenant tickets)
* **Auth Required:** `technician`, `servicedesk_admin`

#### 2. Claim / Assign Ticket
* **Method:** `POST`
* **Path:** `/api/v1/technician/tickets/{ticket_id}/assign`
* **Auth Required:** `technician`, `servicedesk_admin`
* **Request Schema:**
  ```json
  {
    "new_technician_id": "u-tech-001",
    "new_group_id": null,
    "reason": "Claiming ticket for investigation"
  }
  ```

#### 3. Transition Status (Server-Authoritative State Machine)
* **Method:** `POST`
* **Path:** `/api/v1/technician/tickets/{ticket_id}/status`
* **Auth Required:** `technician`, `servicedesk_admin`
* **Request Schema:**
  ```json
  {
    "status": "IN_PROGRESS",
    "resolution_notes": null,
    "reason": "Beginning root-cause diagnostics"
  }
  ```
* **Lifecycle Rules:**
  - `OPEN` -> `ASSIGNED`, `IN_PROGRESS`, `CLOSED`
  - `ASSIGNED` -> `IN_PROGRESS`, `OPEN`, `CLOSED`
  - `IN_PROGRESS` -> `PENDING_USER`, `PENDING_APPROVAL`, `RESOLVED`, `ASSIGNED`
  - `PENDING_USER` -> `IN_PROGRESS`, `RESOLVED`, `CLOSED`
  - `PENDING_APPROVAL` -> `IN_PROGRESS`, `RESOLVED`, `CLOSED`
  - `RESOLVED` -> `CLOSED`, `IN_PROGRESS`
  - `CLOSED` is final.
* **Errors:** `422 Unprocessable Entity` on invalid transitions.

#### 4. Resolve Ticket
* **Method:** `POST`
* **Path:** `/api/v1/technician/tickets/{ticket_id}/resolve`
* **Auth Required:** `technician`, `servicedesk_admin`
* **Request Schema:**
  ```json
  {
    "status": "RESOLVED",
    "resolution_notes": "Reconfigured adapter MTU settings and flushed DNS.",
    "reason": "Work verified complete"
  }
  ```

#### 5. Add Internal Technician Note
* **Method:** `POST`
* **Path:** `/api/v1/technician/tickets/{ticket_id}/comments`
* **Auth Required:** `technician`, `servicedesk_admin`
* **Request Schema:**
  ```json
  {
    "content": "Internal note: Check router switch port 14.",
    "is_internal": true
  }
  ```
* **Privacy:** Notes with `is_internal=true` are completely hidden from employees.

#### 6. View Technician Workload
* **Method:** `GET`
* **Path:** `/api/v1/technician/workload`
* **Response Schema (200 OK):**
  ```json
  [
    {
      "technician_id": "u-tech-001",
      "full_name": "Lead IT Technician",
      "active_tickets": 3
    }
  ]
  ```

---

### D. Secure Attachment Handling

#### 1. Upload Attachment
* **Method:** `POST`
* **Path:** `/api/v1/tickets/{ticket_id}/attachments`
* **Content-Type:** `multipart/form-data`
* **Validation Controls:**
  - Allowed extensions: `pdf`, `png`, `jpg`, `jpeg`, `txt`, `docx`, `xlsx`, `csv`, `log`
  - Max file size: `10MB`
  - Content magic-byte verification (rejects disguised executables)
  - Isolated tenant directory storage: `storage/attachments/{tenant_id}/{ticket_id}/`
* **Errors:** `415 Unsupported Media Type`, `413 Request Entity Too Large`, `422 Unprocessable Entity`.

#### 2. Download Attachment
* **Method:** `GET`
* **Path:** `/api/v1/attachments/{attachment_id}`
* **Security Check:** Strictly validates tenant membership and ticket view authorization.

---

### E. Chatbot Support API (Deterministic, Rule-Based)

#### 1. Collect Issue
* **Method:** `POST`
* **Path:** `/api/v1/chatbot/collect-issue`
* **Request Schema:**
  ```json
  {
    "description": "VPN connection drops and NetPulse agent goes yellow",
    "os_version": "Windows 11",
    "error_code": "0x8007274C"
  }
  ```
* **Response Schema (200 OK):**
  ```json
  {
    "detected_symptoms": ["Network/VPN Connectivity Disruption", "Reported Error Code: 0x8007274C"],
    "suggested_category": "Network Operations",
    "suggested_priority": "MEDIUM",
    "troubleshooting_steps": [
      "Verify active LAN or WiFi connection",
      "Verify proxy and DNS settings",
      "Ensure corporate VPN profile is updated"
    ]
  }
  ```

#### 2. Get Suggestions
* **Method:** `POST`
* **Path:** `/api/v1/chatbot/suggestions`
* **Request:** `{"query": "vpn disconnect internet"}`
* **Response:** Returns ranked Knowledge Base articles with step-by-step resolution.

#### 3. Create Ticket from Chatbot
* **Method:** `POST`
* **Path:** `/api/v1/chatbot/create-ticket`
* **Request:** Title, description, collected symptoms, category name.

#### 4. Query Ticket Status
* **Method:** `POST`
* **Path:** `/api/v1/chatbot/ticket-status`
* **Request:** `{"ticket_number": "TICK-202611-0001"}`

#### 5. Escalate to Human
* **Method:** `POST`
* **Path:** `/api/v1/chatbot/escalate`
* **Request:** `{"ticket_id": "...", "reason": "Self-service steps exhausted"}`

---

### F. Service Desk Administration

- `GET /api/v1/admin/categories`, `POST /api/v1/admin/categories`
- `GET /api/v1/admin/departments`, `POST /api/v1/admin/departments`
- `GET /api/v1/admin/technician-groups`
- `GET /api/v1/admin/sla-policies`, `POST /api/v1/admin/sla-policies`
- `POST /api/v1/admin/sla-check` (Triggers breach evaluation & auto-escalations)
- `GET /api/v1/admin/audit-events` (Centralized audit trail)
