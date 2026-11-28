from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class AppointmentRequest(BaseModel):
    scheduled_start: datetime
    scheduled_end: datetime
    notes: Optional[str] = None

class AppointmentStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(CONFIRMED|COMPLETED|CANCELLED)$")
    technician_id: Optional[str] = None
    notes: Optional[str] = None

class AppointmentResponse(BaseModel):
    id: str
    tenant_id: str
    ticket_id: str
    requester_id: str
    technician_id: Optional[str] = None
    scheduled_start: datetime
    scheduled_end: datetime
    status: str
    notes: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
