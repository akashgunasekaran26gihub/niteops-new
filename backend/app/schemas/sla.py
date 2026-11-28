from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class SLAPolicyCreate(BaseModel):
    name: str
    priority: str = Field(..., pattern="^(LOW|MEDIUM|HIGH|URGENT|CRITICAL)$")
    response_time_minutes: int = Field(..., gt=0)
    resolution_time_minutes: int = Field(..., gt=0)
    business_hours_start: int = Field(9, ge=0, le=23)
    business_hours_end: int = Field(18, ge=0, le=23)
    timezone: str = "UTC"
    is_active: bool = True

class SLAPolicyResponse(BaseModel):
    id: str
    tenant_id: str
    name: str
    priority: str
    response_time_minutes: int
    resolution_time_minutes: int
    business_hours_start: int
    business_hours_end: int
    timezone: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
