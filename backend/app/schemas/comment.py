from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class CommentCreate(BaseModel):
    content: str = Field(..., min_length=1)
    is_internal: bool = False

class CommentResponse(BaseModel):
    id: str
    tenant_id: str
    ticket_id: str
    author_id: str
    author_name: Optional[str] = None
    content: str
    is_internal: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
