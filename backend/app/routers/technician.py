from typing import Optional, List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database import get_db
from app.core.dependencies import get_current_user, get_current_tenant_id, require_roles
from app.core.permissions import Role
from app.models.user import User
from app.models.ticket import Ticket
from app.models.comment import Comment
from app.models.assignment import Assignment
from app.models.appointment import Appointment
from app.models.technician_group import TechnicianGroup
from app.schemas.ticket import TicketStatusUpdate, TicketPriorityUpdate, TicketResponse, TicketDetail
from app.schemas.comment import CommentCreate, CommentResponse
from app.schemas.assignment import AssignmentCreate, AssignmentResponse
from app.schemas.appointment import AppointmentStatusUpdate, AppointmentResponse
from app.schemas.common import PaginatedResponse, MessageResponse
from app.services.lifecycle_service import LifecycleService
from app.services.sla_engine import SLAEngine
from app.core.audit import log_audit_event

router = APIRouter(prefix="/technician", tags=["Technician IT Service Desk"])

# Enforce technician/admin role server-side
technician_guard = require_roles(Role.TECHNICIAN, Role.SERVICEDESK_ADMIN, Role.SUPERADMIN)

@router.get("/tickets/assigned", response_model=PaginatedResponse[TicketResponse])
def get_assigned_tickets(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    query = db.query(Ticket).filter(
        Ticket.tenant_id == tenant_id,
        Ticket.assigned_technician_id == current_user.id,
        Ticket.status.notin_(["RESOLVED", "CLOSED"])
    )
    total = query.count()
    items = query.order_by(Ticket.priority.desc(), Ticket.created_at.asc()).offset((page - 1) * page_size).limit(page_size).all()
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, (total + page_size - 1) // page_size)
    )

@router.get("/tickets/unassigned", response_model=PaginatedResponse[TicketResponse])
def get_unassigned_tickets(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    query = db.query(Ticket).filter(
        Ticket.tenant_id == tenant_id,
        Ticket.assigned_technician_id == None,
        Ticket.status.notin_(["RESOLVED", "CLOSED"])
    )
    total = query.count()
    items = query.order_by(Ticket.priority.desc(), Ticket.created_at.asc()).offset((page - 1) * page_size).limit(page_size).all()
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, (total + page_size - 1) // page_size)
    )

@router.get("/tickets", response_model=PaginatedResponse[TicketResponse])
def get_all_tenant_tickets(
    status_filter: Optional[str] = Query(None, alias="status"),
    priority_filter: Optional[str] = Query(None, alias="priority"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    query = db.query(Ticket).filter(Ticket.tenant_id == tenant_id)
    if status_filter:
        query = query.filter(Ticket.status == status_filter.upper())
    if priority_filter:
        query = query.filter(Ticket.priority == priority_filter.upper())

    total = query.count()
    items = query.order_by(Ticket.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, (total + page_size - 1) // page_size)
    )

@router.get("/tickets/{ticket_id}", response_model=TicketDetail)
def get_ticket_detail(
    ticket_id: str,
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.tenant_id == tenant_id).first()
    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    detail = TicketDetail.model_validate(ticket)
    if ticket.requester:
        detail.requester_name = ticket.requester.full_name
        detail.requester_email = ticket.requester.email
    if ticket.assigned_technician:
        detail.technician_name = ticket.assigned_technician.full_name
    if ticket.category:
        detail.category_name = ticket.category.name
    if ticket.department:
        detail.department_name = ticket.department.name
    return detail

@router.post("/tickets/{ticket_id}/assign", response_model=AssignmentResponse)
def assign_ticket(
    ticket_id: str,
    assign_in: AssignmentCreate,
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.tenant_id == tenant_id).first()
    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    target_tech_id = assign_in.new_technician_id or current_user.id
    target_tech = db.query(User).filter(User.id == target_tech_id, User.tenant_id == tenant_id).first()
    if not target_tech:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target technician not found in tenant.")

    target_group_id = assign_in.new_group_id
    if target_group_id:
        group = db.query(TechnicianGroup).filter(TechnicianGroup.id == target_group_id, TechnicianGroup.tenant_id == tenant_id).first()
        if not group:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Target technician group not found.")

    prev_tech_id = ticket.assigned_technician_id
    prev_group_id = ticket.assigned_group_id

    ticket.assigned_technician_id = target_tech.id
    if target_group_id:
        ticket.assigned_group_id = target_group_id

    # Automatically advance to ASSIGNED if currently OPEN
    if ticket.status == "OPEN":
        LifecycleService.transition_ticket(db, ticket, "ASSIGNED", current_user, reason="Assigned to technician")

    assignment = Assignment(
        tenant_id=tenant_id,
        ticket_id=ticket.id,
        assigned_by_id=current_user.id,
        previous_technician_id=prev_tech_id,
        new_technician_id=target_tech.id,
        previous_group_id=prev_group_id,
        new_group_id=target_group_id,
        reason=assign_in.reason or "Manual assignment"
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)

    log_audit_event(
        db=db,
        tenant_id=tenant_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="TICKET_ASSIGNED",
        entity_type="Assignment",
        entity_id=assignment.id,
        details={"ticket_id": ticket.id, "technician_id": target_tech.id}
    )

    return assignment

@router.post("/tickets/{ticket_id}/status", response_model=TicketResponse)
def update_ticket_status(
    ticket_id: str,
    status_in: TicketStatusUpdate,
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.tenant_id == tenant_id).first()
    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    return LifecycleService.transition_ticket(
        db=db,
        ticket=ticket,
        new_status=status_in.status,
        actor=current_user,
        resolution_notes=status_in.resolution_notes,
        reason=status_in.reason
    )

@router.post("/tickets/{ticket_id}/resolve", response_model=TicketResponse)
def resolve_ticket(
    ticket_id: str,
    status_in: TicketStatusUpdate,
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.tenant_id == tenant_id).first()
    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    if not status_in.resolution_notes:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Resolution notes are required.")

    return LifecycleService.transition_ticket(
        db=db,
        ticket=ticket,
        new_status="RESOLVED",
        actor=current_user,
        resolution_notes=status_in.resolution_notes,
        reason=status_in.reason
    )

@router.post("/tickets/{ticket_id}/priority", response_model=TicketResponse)
def update_priority(
    ticket_id: str,
    priority_in: TicketPriorityUpdate,
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.tenant_id == tenant_id).first()
    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    old_priority = ticket.priority
    ticket.priority = priority_in.priority
    # Re-evaluate server-authoritative SLA with new priority
    SLAEngine.apply_sla_to_ticket(db, ticket)
    db.commit()
    db.refresh(ticket)

    log_audit_event(
        db=db,
        tenant_id=tenant_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="TICKET_PRIORITY_CHANGED",
        entity_type="Ticket",
        entity_id=ticket.id,
        details={"old_priority": old_priority, "new_priority": ticket.priority, "reason": priority_in.reason}
    )

    return ticket

@router.post("/tickets/{ticket_id}/comments", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def add_technician_comment(
    ticket_id: str,
    comment_in: CommentCreate,
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.tenant_id == tenant_id).first()
    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    comment = Comment(
        tenant_id=tenant_id,
        ticket_id=ticket.id,
        author_id=current_user.id,
        content=comment_in.content,
        is_internal=comment_in.is_internal
    )
    db.add(comment)

    # First technician response sets first_responded_at
    if ticket.first_responded_at is None and not comment_in.is_internal:
        ticket.first_responded_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(comment)

    res = CommentResponse.model_validate(comment)
    res.author_name = current_user.full_name
    return res

@router.post("/tickets/{ticket_id}/escalate", response_model=TicketResponse)
def escalate_ticket(
    ticket_id: str,
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id, Ticket.tenant_id == tenant_id).first()
    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    old_priority = ticket.priority
    if ticket.priority == "LOW":
        ticket.priority = "MEDIUM"
    elif ticket.priority == "MEDIUM":
        ticket.priority = "HIGH"
    elif ticket.priority in {"HIGH", "URGENT"}:
        ticket.priority = "CRITICAL"

    SLAEngine.apply_sla_to_ticket(db, ticket)
    db.commit()
    db.refresh(ticket)

    log_audit_event(
        db=db,
        tenant_id=tenant_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="TICKET_ESCALATED",
        entity_type="Ticket",
        entity_id=ticket.id,
        details={"old_priority": old_priority, "escalated_priority": ticket.priority}
    )

    return ticket

@router.get("/workload")
def get_technician_workload(
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    """Returns workload statistics across technicians in this tenant."""
    results = db.query(
        User.id,
        User.full_name,
        func.count(Ticket.id).label("active_tickets")
    ).outerjoin(
        Ticket,
        (Ticket.assigned_technician_id == User.id) & 
        (Ticket.status.notin_(["RESOLVED", "CLOSED"]))
    ).filter(
        User.tenant_id == tenant_id,
        User.role.in_([Role.TECHNICIAN, Role.SERVICEDESK_ADMIN])
    ).group_by(User.id, User.full_name).all()

    return [
        {
            "technician_id": r[0],
            "full_name": r[1],
            "active_tickets": r[2]
        }
        for r in results
    ]

@router.patch("/appointments/{appointment_id}", response_model=AppointmentResponse)
def update_appointment(
    appointment_id: str,
    status_in: AppointmentStatusUpdate,
    current_user: User = Depends(technician_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    appointment = db.query(Appointment).filter(
        Appointment.id == appointment_id,
        Appointment.tenant_id == tenant_id
    ).first()

    if not appointment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")

    appointment.status = status_in.status
    if status_in.technician_id:
        appointment.technician_id = status_in.technician_id
    else:
        appointment.technician_id = current_user.id

    if status_in.notes:
        appointment.notes = f"{appointment.notes or ''}\n[Technician Note]: {status_in.notes}".strip()

    db.commit()
    db.refresh(appointment)

    log_audit_event(
        db=db,
        tenant_id=tenant_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="APPOINTMENT_UPDATED",
        entity_type="Appointment",
        entity_id=appointment.id,
        details={"status": status_in.status}
    )

    return appointment
