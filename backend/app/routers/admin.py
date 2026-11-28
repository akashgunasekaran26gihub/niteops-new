from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.dependencies import get_current_user, get_current_tenant_id, require_roles
from app.core.permissions import Role
from app.models.user import User
from app.models.category import Category
from app.models.department import Department
from app.models.technician_group import TechnicianGroup
from app.models.sla_policy import SLAPolicy
from app.models.audit_event import AuditEvent
from app.schemas.sla import SLAPolicyCreate, SLAPolicyResponse
from app.schemas.common import MessageResponse, PaginatedResponse
from app.services.sla_engine import SLAEngine

router = APIRouter(prefix="/admin", tags=["Service Desk Administration"])

admin_guard = require_roles(Role.SERVICEDESK_ADMIN, Role.SUPERADMIN)

# Categories
@router.get("/categories")
def list_categories(
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    return db.query(Category).filter(Category.tenant_id == tenant_id).all()

@router.post("/categories")
def create_category(
    name: str,
    description: Optional[str] = None,
    default_priority: str = "MEDIUM",
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    cat = Category(
        tenant_id=tenant_id,
        name=name,
        description=description,
        default_priority=default_priority
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat

# Departments
@router.get("/departments")
def list_departments(
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    return db.query(Department).filter(Department.tenant_id == tenant_id).all()

@router.post("/departments")
def create_department(
    name: str,
    code: str,
    description: Optional[str] = None,
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    dept = Department(
        tenant_id=tenant_id,
        name=name,
        code=code,
        description=description
    )
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return dept

# Technician Groups
@router.get("/technician-groups")
def list_technician_groups(
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    groups = db.query(TechnicianGroup).filter(TechnicianGroup.tenant_id == tenant_id).all()
    return [
        {
            "id": g.id,
            "name": g.name,
            "description": g.description,
            "lead_name": g.lead.full_name if g.lead else None,
            "member_count": len(g.members)
        }
        for g in groups
    ]

# SLA Policies
@router.get("/sla-policies", response_model=List[SLAPolicyResponse])
def list_sla_policies(
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    return db.query(SLAPolicy).filter(SLAPolicy.tenant_id == tenant_id).all()

@router.post("/sla-policies", response_model=SLAPolicyResponse, status_code=status.HTTP_201_CREATED)
def create_sla_policy(
    policy_in: SLAPolicyCreate,
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    policy = SLAPolicy(
        tenant_id=tenant_id,
        name=policy_in.name,
        priority=policy_in.priority,
        response_time_minutes=policy_in.response_time_minutes,
        resolution_time_minutes=policy_in.resolution_time_minutes,
        business_hours_start=policy_in.business_hours_start,
        business_hours_end=policy_in.business_hours_end,
        timezone=policy_in.timezone,
        is_active=policy_in.is_active
    )
    db.add(policy)
    db.commit()
    db.refresh(policy)
    return policy

@router.post("/sla-check")
def trigger_sla_check(
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    breaches = SLAEngine.check_and_escalate_breaches(db, tenant_id)
    return {
        "status": "success",
        "breaches_detected": len(breaches),
        "details": breaches
    }

# Audit Events
@router.get("/audit-events")
def list_audit_events(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    action: Optional[str] = None,
    current_user: User = Depends(admin_guard),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    query = db.query(AuditEvent).filter(AuditEvent.tenant_id == tenant_id)
    if action:
        query = query.filter(AuditEvent.action.ilike(f"%{action}%"))

    total = query.count()
    events = query.order_by(AuditEvent.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()

    return {
        "items": [
            {
                "id": e.id,
                "actor_id": e.actor_id,
                "actor_role": e.actor_role,
                "action": e.action,
                "entity_type": e.entity_type,
                "entity_id": e.entity_id,
                "ip_address": e.ip_address,
                "details": e.details_json,
                "created_at": e.created_at.isoformat()
            }
            for e in events
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size)
    }
