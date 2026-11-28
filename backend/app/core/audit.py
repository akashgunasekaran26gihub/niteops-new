import json
from typing import Optional, Any
from sqlalchemy.orm import Session
from app.models.audit_event import AuditEvent

def log_audit_event(
    db: Session,
    tenant_id: str,
    action: str,
    entity_type: str,
    entity_id: str,
    actor_id: Optional[str] = None,
    actor_role: Optional[str] = None,
    ip_address: Optional[str] = None,
    details: Optional[Any] = None
) -> AuditEvent:
    details_str = None
    if details is not None:
        if isinstance(details, (dict, list)):
            details_str = json.dumps(details, default=str)
        else:
            details_str = str(details)

    event = AuditEvent(
        tenant_id=tenant_id,
        actor_id=actor_id,
        actor_role=actor_role,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        ip_address=ip_address,
        details_json=details_str
    )
    db.add(event)
    db.commit()
    return event
