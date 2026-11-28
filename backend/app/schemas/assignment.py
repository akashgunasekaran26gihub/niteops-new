from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class AssignmentCreate(BaseModel):
    new_technician_id: Optional[str] = None
    new_group_id: Optional[str] = None
    reason: Optional[str] = None

class AssignmentResponse(BaseModel):
    id: str
    tenant_id: str
    ticket_id: str
    assigned_by_id: str
    previous_technician_id: Optional[str] = None
    new_technician_id: Optional[str] = None
    previous_group_id: Optional[str] = None
    new_group_id: Optional[str] = None
    reason: Optional[str] = None
    assigned_at: datetime

    class Config:
        from_attributes = True
