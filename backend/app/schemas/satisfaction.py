from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class SatisfactionSubmit(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    feedback: Optional[str] = None

class SatisfactionResponse(BaseModel):
    id: str
    tenant_id: str
    ticket_id: str
    requester_id: str
    rating: int
    feedback: Optional[str] = None
    submitted_at: datetime

    class Config:
        from_attributes = True
