from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

class IssueCollectRequest(BaseModel):
    description: str
    os_version: Optional[str] = None
    hostname: Optional[str] = None
    error_code: Optional[str] = None

class IssueCollectResponse(BaseModel):
    detected_symptoms: List[str]
    suggested_category: str
    suggested_priority: str
    troubleshooting_steps: List[str]

class SuggestionRequest(BaseModel):
    query: str
    category: Optional[str] = None

class SuggestionResponse(BaseModel):
    suggestions: List[Dict[str, Any]]
    count: int

class ChatbotTicketCreate(BaseModel):
    title: str
    description: str
    symptoms: List[str] = []
    category_name: Optional[str] = None
    priority: Optional[str] = "MEDIUM"

class ChatbotStatusCheckRequest(BaseModel):
    ticket_number: str

class ChatbotStatusCheckResponse(BaseModel):
    ticket_number: str
    title: str
    status: str
    priority: str
    assigned_technician: Optional[str] = None
    response_due_at: Optional[str] = None
    resolution_due_at: Optional[str] = None
    is_response_breached: bool
    is_resolution_breached: bool
    created_at: str

class EscalationRequest(BaseModel):
    ticket_id: str
    reason: str
