import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Text, Index
from sqlalchemy.orm import relationship
from app.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Ticket(Base):
    __tablename__ = "tickets"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String(36), ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False, index=True)
    ticket_number = Column(String(50), nullable=False, index=True)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    status = Column(String(30), default="OPEN", nullable=False, index=True) 
    # OPEN -> ASSIGNED -> IN_PROGRESS -> PENDING_USER -> PENDING_APPROVAL -> RESOLVED -> CLOSED
    priority = Column(String(20), default="MEDIUM", nullable=False, index=True)
    # LOW, MEDIUM, HIGH, URGENT, CRITICAL
    category_id = Column(String(36), ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False)
    department_id = Column(String(36), ForeignKey("departments.id", ondelete="SET NULL"), nullable=True)
    requester_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    assigned_technician_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    assigned_group_id = Column(String(36), ForeignKey("technician_groups.id", ondelete="SET NULL"), nullable=True)
    sla_policy_id = Column(String(36), ForeignKey("sla_policies.id", ondelete="SET NULL"), nullable=True)

    response_due_at = Column(DateTime(timezone=True), nullable=True)
    resolution_due_at = Column(DateTime(timezone=True), nullable=True)
    first_responded_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    closed_at = Column(DateTime(timezone=True), nullable=True)
    is_response_breached = Column(Boolean, default=False, nullable=False)
    is_resolution_breached = Column(Boolean, default=False, nullable=False)
    resolution_notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    tenant = relationship("Tenant", back_populates="tickets")
    requester = relationship("User", foreign_keys=[requester_id])
    assigned_technician = relationship("User", foreign_keys=[assigned_technician_id])
    assigned_group = relationship("TechnicianGroup", foreign_keys=[assigned_group_id])
    category = relationship("Category", foreign_keys=[category_id])
    department = relationship("Department", foreign_keys=[department_id])
    sla_policy = relationship("SLAPolicy", foreign_keys=[sla_policy_id])

    comments = relationship("Comment", back_populates="ticket", cascade="all, delete-orphan", order_by="Comment.created_at")
    attachments = relationship("Attachment", back_populates="ticket", cascade="all, delete-orphan")
    history = relationship("TicketHistory", back_populates="ticket", cascade="all, delete-orphan", order_by="TicketHistory.timestamp")
    appointments = relationship("Appointment", back_populates="ticket", cascade="all, delete-orphan")
    assignments = relationship("Assignment", back_populates="ticket", cascade="all, delete-orphan", order_by="Assignment.assigned_at")
    satisfaction = relationship("Satisfaction", back_populates="ticket", uselist=False, cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_tickets_tenant_status", "tenant_id", "status"),
        Index("ix_tickets_tenant_requester", "tenant_id", "requester_id"),
        Index("ix_tickets_tenant_technician", "tenant_id", "assigned_technician_id"),
    )
