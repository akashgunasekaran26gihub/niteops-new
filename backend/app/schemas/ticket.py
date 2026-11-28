from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class TicketCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=5)
    category_id: str
    priority: Optional[str] = Field("MEDIUM", pattern="^(LOW|MEDIUM|HIGH|URGENT|CRITICAL)$")
    department_id: Optional[str] = None

class TicketStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(OPEN|ASSIGNED|IN_PROGRESS|PENDING_USER|PENDING_APPROVAL|RESOLVED|CLOSED)$")
    resolution_notes: Optional[str] = None
    reason: Optional[str] = None

class TicketPriorityUpdate(BaseModel):
    priority: str = Field(..., pattern="^(LOW|MEDIUM|HIGH|URGENT|CRITICAL)$")
    reason: Optional[str] = None

class TicketResponse(BaseModel):
    id: str
    tenant_id: str
    ticket_number: str
    title: str
    description: str
    status: str
    priority: str
    category_id: str
    department_id: Optional[str] = None
    requester_id: str
    assigned_technician_id: Optional[str] = None
    assigned_group_id: Optional[str] = None
    sla_policy_id: Optional[str] = None
    response_due_at: Optional[datetime] = None
    resolution_due_at: Optional[datetime] = None
    first_responded_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    is_response_breached: bool
    is_resolution_breached: bool
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class TicketDetail(TicketResponse):
    requester_name: Optional[str] = None
    requester_email: Optional[str] = None
    technician_name: Optional[str] = None
    category_name: Optional[str] = None
    department_name: Optional[str] = None
