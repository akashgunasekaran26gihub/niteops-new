from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.dependencies import get_current_user, get_current_tenant_id
from app.models.user import User
from app.models.ticket import Ticket
from app.schemas.chatbot import (
    IssueCollectRequest,
    IssueCollectResponse,
    SuggestionRequest,
    SuggestionResponse,
    ChatbotTicketCreate,
    ChatbotStatusCheckRequest,
    ChatbotStatusCheckResponse,
    EscalationRequest
)
from app.schemas.ticket import TicketResponse
from app.services.chatbot_service import ChatbotService
from app.services.sla_engine import SLAEngine
from app.core.audit import log_audit_event

router = APIRouter(prefix="/chatbot", tags=["Chatbot Support API"])

@router.post("/collect-issue", response_model=IssueCollectResponse)
def collect_issue(
    req: IssueCollectRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Analyzes symptoms, OS, and error codes using deterministic rule-based matching.
    Explicitly does NOT claim artificial intelligence or black-box diagnosis.
    """
    desc_lower = req.description.lower()
    symptoms = []
    category = "General IT"
    priority = "MEDIUM"
    troubleshooting = []

    if any(k in desc_lower for k in ["vpn", "network", "wifi", "connect", "internet", "dns"]):
        symptoms.append("Network/VPN Connectivity Disruption")
        category = "Network Operations"
        troubleshooting = [
            "Verify active LAN or WiFi connection",
            "Verify proxy and DNS settings",
            "Ensure corporate VPN profile is updated"
        ]
    elif any(k in desc_lower for k in ["password", "login", "locked", "access", "auth", "mfa"]):
        symptoms.append("Authentication/Access Failure")
        category = "Identity & Access"
        priority = "HIGH"
        troubleshooting = [
            "Wait 15 minutes for lockout cool-down",
            "Check authenticator app clock synchronization",
            "Verify company domain prefix"
        ]
    elif any(k in desc_lower for k in ["dlp", "clipboard", "usb", "blocked", "ultraviewer"]):
        symptoms.append("Security Policy Enforcement Event")
        category = "Endpoint Security"
        troubleshooting = [
            "Clipboard protection is active during remote sessions",
            "Request USB mass storage exemption from Security Admin"
        ]
    elif any(k in desc_lower for k in ["blue screen", "bsod", "crash", "freeze", "hardware", "disk"]):
        symptoms.append("Hardware/System Instability")
        category = "Hardware"
        priority = "URGENT"
        troubleshooting = [
            "Save open work immediately",
            "Run Windows Memory Diagnostic",
            "Check disk SMART status"
        ]
    else:
        symptoms.append("General Software/Operational Query")
        troubleshooting = ["Review Service Desk knowledge base articles"]

    if req.error_code:
        symptoms.append(f"Reported Error Code: {req.error_code}")

    return IssueCollectResponse(
        detected_symptoms=symptoms,
        suggested_category=category,
        suggested_priority=priority,
        troubleshooting_steps=troubleshooting
    )

@router.post("/suggestions", response_model=SuggestionResponse)
def get_suggestions(
    req: SuggestionRequest,
    current_user: User = Depends(get_current_user)
):
    articles = ChatbotService.get_suggestions(req.query, req.category)
    return SuggestionResponse(
        suggestions=articles,
        count=len(articles)
    )

@router.post("/create-ticket", response_model=TicketResponse, status_code=status.HTTP_201_CREATED)
def create_ticket_from_chatbot(
    req: ChatbotTicketCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ticket = ChatbotService.create_ticket_from_chatbot(
        db=db,
        requester=current_user,
        title=req.title,
        description=req.description,
        symptoms=req.symptoms,
        category_name=req.category_name,
        priority=req.priority or "MEDIUM"
    )
    return ticket

@router.post("/ticket-status", response_model=ChatbotStatusCheckResponse)
def check_ticket_status(
    req: ChatbotStatusCheckRequest,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.ticket_number == req.ticket_number,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Ticket '{req.ticket_number}' not found in your organization."
        )

    # Authorization: Employees can only query their own tickets
    if current_user.role == "employee" and ticket.requester_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to query status for this ticket."
        )

    return ChatbotStatusCheckResponse(
        ticket_number=ticket.ticket_number,
        title=ticket.title,
        status=ticket.status,
        priority=ticket.priority,
        assigned_technician=ticket.assigned_technician.full_name if ticket.assigned_technician else "Unassigned",
        response_due_at=ticket.response_due_at.isoformat() if ticket.response_due_at else None,
        resolution_due_at=ticket.resolution_due_at.isoformat() if ticket.resolution_due_at else None,
        is_response_breached=ticket.is_response_breached,
        is_resolution_breached=ticket.is_resolution_breached,
        created_at=ticket.created_at.isoformat()
    )

@router.post("/escalate", response_model=TicketResponse)
def escalate_to_human(
    req: EscalationRequest,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == req.ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    if current_user.role == "employee" and ticket.requester_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    old_priority = ticket.priority
    if ticket.priority in {"LOW", "MEDIUM"}:
        ticket.priority = "HIGH"
    elif ticket.priority == "HIGH":
        ticket.priority = "URGENT"

    # Re-apply SLA with escalated priority
    SLAEngine.apply_sla_to_ticket(db, ticket)
    db.commit()
    db.refresh(ticket)

    log_audit_event(
        db=db,
        tenant_id=tenant_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="CHATBOT_HUMAN_ESCALATION",
        entity_type="Ticket",
        entity_id=ticket.id,
        details={"reason": req.reason, "old_priority": old_priority, "new_priority": ticket.priority}
    )

    return ticket
