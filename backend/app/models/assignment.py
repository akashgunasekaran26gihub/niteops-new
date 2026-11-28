import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base

def utc_now():
    return datetime.now(timezone.utc)

class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    tenant_id = Column(String(36), ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False, index=True)
    ticket_id = Column(String(36), ForeignKey("tickets.id", ondelete="CASCADE"), nullable=False, index=True)
    assigned_by_id = Column(String(36), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False)
    previous_technician_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    new_technician_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    previous_group_id = Column(String(36), ForeignKey("technician_groups.id", ondelete="SET NULL"), nullable=True)
    new_group_id = Column(String(36), ForeignKey("technician_groups.id", ondelete="SET NULL"), nullable=True)
    reason = Column(Text, nullable=True)
    assigned_at = Column(DateTime(timezone=True), default=utc_now, nullable=False)

    ticket = relationship("Ticket", back_populates="assignments")
    assigned_by = relationship("User", foreign_keys=[assigned_by_id])
    previous_technician = relationship("User", foreign_keys=[previous_technician_id])
    new_technician = relationship("User", foreign_keys=[new_technician_id])
    previous_group = relationship("TechnicianGroup", foreign_keys=[previous_group_id])
    new_group = relationship("TechnicianGroup", foreign_keys=[new_group_id])
