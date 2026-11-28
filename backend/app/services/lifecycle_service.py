from datetime import datetime, timezone
from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.ticket import Ticket
from app.models.ticket_history import TicketHistory
from app.models.user import User
from app.core.audit import log_audit_event
from app.core.permissions import Role, has_role

class TicketStatus:
    OPEN = "OPEN"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    PENDING_USER = "PENDING_USER"
    PENDING_APPROVAL = "PENDING_APPROVAL"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"

# Server-authoritative state transition matrix:
# Open -> Assigned -> In Progress -> Pending User -> Pending Approval -> Resolved -> Closed
VALID_TRANSITIONS = {
    TicketStatus.OPEN: {TicketStatus.ASSIGNED, TicketStatus.IN_PROGRESS, TicketStatus.CLOSED},
    TicketStatus.ASSIGNED: {TicketStatus.IN_PROGRESS, TicketStatus.OPEN, TicketStatus.CLOSED},
    TicketStatus.IN_PROGRESS: {
        TicketStatus.PENDING_USER,
        TicketStatus.PENDING_APPROVAL,
        TicketStatus.RESOLVED,
        TicketStatus.ASSIGNED
    },
    TicketStatus.PENDING_USER: {TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED, TicketStatus.CLOSED},
    TicketStatus.PENDING_APPROVAL: {TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED, TicketStatus.CLOSED},
    TicketStatus.RESOLVED: {TicketStatus.CLOSED, TicketStatus.IN_PROGRESS}, # Reopen allowed if problem persists
    TicketStatus.CLOSED: set() # Terminal state: reopens require explicit admin action
}

class LifecycleService:
    @staticmethod
    def transition_ticket(
        db: Session,
        ticket: Ticket,
        new_status: str,
        actor: User,
        resolution_notes: Optional[str] = None,
        reason: Optional[str] = None
    ) -> Ticket:
        """
        Server-authoritative ticket lifecycle transition engine.
        Validates transition, enforces permissions, records history and audit events.
        """
        current_status = ticket.status.upper()
        target_status = new_status.upper()

        if current_status == target_status:
            return ticket

        # Check state machine transition validity
        allowed_next = VALID_TRANSITIONS.get(current_status, set())

        # Allow Admins to reopen closed tickets if necessary
        is_admin = has_role(actor.role, Role.SERVICEDESK_ADMIN)
        if current_status == TicketStatus.CLOSED and target_status in {TicketStatus.OPEN, TicketStatus.IN_PROGRESS}:
            if not is_admin:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Closed tickets can only be reopened by a Service Desk Administrator."
                )
        elif target_status not in allowed_next:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Invalid state transition from '{current_status}' to '{target_status}'. Allowed transitions: {sorted(list(allowed_next))}"
            )

        # Enforce role-based transition restrictions
        # Employees can only close their own resolved tickets or transition from PENDING_USER -> IN_PROGRESS by responding
        if actor.role == Role.EMPLOYEE:
            if ticket.requester_id != actor.id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Employees cannot transition tickets belonging to other users."
                )
            if target_status == TicketStatus.CLOSED and current_status == TicketStatus.RESOLVED:
                pass # Authorized
            elif target_status == TicketStatus.IN_PROGRESS and current_status == TicketStatus.PENDING_USER:
                pass # Authorized (user providing info)
            else:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Employees are not authorized to transition ticket to '{target_status}'."
                )

        now = datetime.now(timezone.utc)

        # Validate resolution requirement
        if target_status == TicketStatus.RESOLVED:
            if not resolution_notes and not ticket.resolution_notes:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Resolution notes are mandatory when marking a ticket as RESOLVED."
                )
            ticket.resolution_notes = resolution_notes or ticket.resolution_notes
            ticket.resolved_at = now

        if target_status == TicketStatus.CLOSED:
            ticket.closed_at = now

        # Update first_responded_at if moving out of OPEN/ASSIGNED for the first time
        if ticket.first_responded_at is None and target_status in {TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED}:
            ticket.first_responded_at = now

        # Record ticket history
        history = TicketHistory(
            tenant_id=ticket.tenant_id,
            ticket_id=ticket.id,
            actor_id=actor.id,
            field_changed="status",
            old_value=current_status,
            new_value=target_status,
            timestamp=now
        )
        db.add(history)

        # Update status
        ticket.status = target_status
        ticket.updated_at = now

        # Record Audit Event
        log_audit_event(
            db=db,
            tenant_id=ticket.tenant_id,
            actor_id=actor.id,
            actor_role=actor.role,
            action="TICKET_STATUS_TRANSITION",
            entity_type="Ticket",
            entity_id=ticket.id,
            details={
                "from_status": current_status,
                "to_status": target_status,
                "reason": reason,
                "resolution_notes": resolution_notes
            }
        )

        db.commit()
        db.refresh(ticket)
        return ticket
