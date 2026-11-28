from typing import Optional, List
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.dependencies import get_current_user, get_current_tenant_id
from app.core.permissions import Role
from app.models.user import User
from app.models.ticket import Ticket
from app.models.comment import Comment
from app.models.appointment import Appointment
from app.models.satisfaction import Satisfaction
from app.models.ticket_history import TicketHistory
from app.models.category import Category
from app.schemas.ticket import TicketCreate, TicketResponse, TicketDetail
from app.schemas.comment import CommentCreate, CommentResponse
from app.schemas.appointment import AppointmentRequest, AppointmentResponse
from app.schemas.satisfaction import SatisfactionSubmit, SatisfactionResponse
from app.schemas.common import PaginatedResponse
from app.services.sla_engine import SLAEngine
from app.core.audit import log_audit_event

router = APIRouter(prefix="/employee", tags=["Employee IT Service Desk"])

@router.post("/tickets", response_model=TicketResponse, status_code=status.HTTP_201_CREATED)
def create_ticket(
    ticket_in: TicketCreate,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    # Verify Category exists in user's tenant
    category = db.query(Category).filter(
        Category.id == ticket_in.category_id,
        Category.tenant_id == tenant_id,
        Category.is_active == True
    ).first()
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Specified category not found in tenant."
        )

    now = datetime.now(timezone.utc)
    count = db.query(Ticket).filter(Ticket.tenant_id == tenant_id).count() + 1
    ticket_number = f"TICK-{now.strftime('%Y%m')}-{count:04d}"

    ticket = Ticket(
        tenant_id=tenant_id,
        ticket_number=ticket_number,
        title=ticket_in.title,
        description=ticket_in.description,
        status="OPEN",
        priority=ticket_in.priority or category.default_priority,
        category_id=category.id,
        department_id=ticket_in.department_id or current_user.department_id,
        requester_id=current_user.id
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    # Server-authoritative SLA Calculation
    SLAEngine.apply_sla_to_ticket(db, ticket, now)
    db.commit()
    db.refresh(ticket)

    log_audit_event(
        db=db,
        tenant_id=tenant_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="TICKET_CREATED",
        entity_type="Ticket",
        entity_id=ticket.id,
        details={"ticket_number": ticket_number, "title": ticket.title}
    )

    return ticket

@router.get("/tickets", response_model=PaginatedResponse[TicketResponse])
def list_own_tickets(
    status_filter: Optional[str] = Query(None, alias="status"),
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    # Strict tenant and requester authorization
    query = db.query(Ticket).filter(
        Ticket.tenant_id == tenant_id,
        Ticket.requester_id == current_user.id
    )

    if status_filter:
        query = query.filter(Ticket.status == status_filter.upper())

    total = query.count()
    total_pages = max(1, (total + page_size - 1) // page_size)
    items = query.order_by(Ticket.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

@router.get("/tickets/{ticket_id}", response_model=TicketDetail)
def get_own_ticket(
    ticket_id: str,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ticket not found."
        )

    # Server authorization check
    if current_user.role == Role.EMPLOYEE and ticket.requester_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view this ticket."
        )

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

@router.post("/tickets/{ticket_id}/comments", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def add_comment(
    ticket_id: str,
    comment_in: CommentCreate,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ticket not found."
        )

    if current_user.role == Role.EMPLOYEE and ticket.requester_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to comment on this ticket."
        )

    # Employees can NEVER post internal notes
    is_internal = False if current_user.role == Role.EMPLOYEE else comment_in.is_internal

    comment = Comment(
        tenant_id=tenant_id,
        ticket_id=ticket.id,
        author_id=current_user.id,
        content=comment_in.content,
        is_internal=is_internal
    )
    db.add(comment)

    # If ticket was PENDING_USER and employee responds, advance to IN_PROGRESS
    if ticket.status == "PENDING_USER" and current_user.id == ticket.requester_id:
        ticket.status = "IN_PROGRESS"
        ticket.updated_at = datetime.now(timezone.utc)
        history = TicketHistory(
            tenant_id=tenant_id,
            ticket_id=ticket.id,
            actor_id=current_user.id,
            field_changed="status",
            old_value="PENDING_USER",
            new_value="IN_PROGRESS",
            timestamp=ticket.updated_at
        )
        db.add(history)

    db.commit()
    db.refresh(comment)

    res = CommentResponse.model_validate(comment)
    res.author_name = current_user.full_name
    return res

@router.get("/tickets/{ticket_id}/comments", response_model=List[CommentResponse])
def list_comments(
    ticket_id: str,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    if current_user.role == Role.EMPLOYEE and ticket.requester_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    query = db.query(Comment).filter(
        Comment.ticket_id == ticket_id,
        Comment.tenant_id == tenant_id
    )

    # Employees never see internal notes
    if current_user.role == Role.EMPLOYEE:
        query = query.filter(Comment.is_internal == False)

    comments = query.order_by(Comment.created_at.asc()).all()
    results = []
    for c in comments:
        item = CommentResponse.model_validate(c)
        item.author_name = c.author.full_name if c.author else "Unknown"
        results.append(item)
    return results

@router.post("/tickets/{ticket_id}/appointments", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def request_appointment(
    ticket_id: str,
    req_in: AppointmentRequest,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    if current_user.role == Role.EMPLOYEE and ticket.requester_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    if req_in.scheduled_end <= req_in.scheduled_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointment end time must be after start time."
        )

    appointment = Appointment(
        tenant_id=tenant_id,
        ticket_id=ticket.id,
        requester_id=current_user.id,
        technician_id=ticket.assigned_technician_id,
        scheduled_start=req_in.scheduled_start,
        scheduled_end=req_in.scheduled_end,
        status="REQUESTED",
        notes=req_in.notes
    )
    db.add(appointment)
    db.commit()
    db.refresh(appointment)

    log_audit_event(
        db=db,
        tenant_id=tenant_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="APPOINTMENT_REQUESTED",
        entity_type="Appointment",
        entity_id=appointment.id,
        details={"ticket_id": ticket.id, "scheduled_start": req_in.scheduled_start.isoformat()}
    )

    return appointment

@router.get("/tickets/{ticket_id}/history")
def get_ticket_history(
    ticket_id: str,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    if current_user.role == Role.EMPLOYEE and ticket.requester_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    history = db.query(TicketHistory).filter(
        TicketHistory.ticket_id == ticket_id,
        TicketHistory.tenant_id == tenant_id
    ).order_by(TicketHistory.timestamp.asc()).all()

    return [
        {
            "id": h.id,
            "field_changed": h.field_changed,
            "old_value": h.old_value,
            "new_value": h.new_value,
            "actor_name": h.actor.full_name if h.actor else "System",
            "timestamp": h.timestamp.isoformat()
        }
        for h in history
    ]

@router.post("/tickets/{ticket_id}/satisfaction", response_model=SatisfactionResponse, status_code=status.HTTP_201_CREATED)
def submit_satisfaction(
    ticket_id: str,
    sat_in: SatisfactionSubmit,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    if ticket.requester_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only ticket requester can rate satisfaction.")

    if ticket.status not in ["RESOLVED", "CLOSED"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Satisfaction rating can only be submitted for RESOLVED or CLOSED tickets."
        )

    existing = db.query(Satisfaction).filter(
        Satisfaction.ticket_id == ticket_id,
        Satisfaction.tenant_id == tenant_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Satisfaction rating already submitted for this ticket."
        )

    satisfaction = Satisfaction(
        tenant_id=tenant_id,
        ticket_id=ticket.id,
        requester_id=current_user.id,
        rating=sat_in.rating,
        feedback=sat_in.feedback
    )
    db.add(satisfaction)
    db.commit()
    db.refresh(satisfaction)

    log_audit_event(
        db=db,
        tenant_id=tenant_id,
        actor_id=current_user.id,
        actor_role=current_user.role,
        action="SATISFACTION_SUBMITTED",
        entity_type="Satisfaction",
        entity_id=satisfaction.id,
        details={"rating": sat_in.rating}
    )

    return satisfaction
