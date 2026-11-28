"""
Seed service for NiteOps Service Desk.

SECURITY WARNING:
  The passwords below are DEMO/DEVELOPMENT credentials used for initial seeding.
  They are HARDCODED here for development convenience ONLY.
  For production deployment:
    1. Change all passwords immediately after first login.
    2. Use environment variables or a secrets manager for initial credentials.
    3. Remove or disable this seed data before production launch.
    4. Do NOT use these passwords in any production system.

Demo credentials (CHANGE IN PRODUCTION):
  admin@niteops.com   : Admin@NiteOps2026
  tech@niteops.com    : Tech@NiteOps2026
  employee@niteops.com: Emp@NiteOps2026
  alice@acme.com      : Alice@Acme2026
"""
from sqlalchemy.orm import Session
from app.models.tenant import Tenant
from app.models.user import User
from app.models.department import Department
from app.models.category import Category
from app.models.sla_policy import SLAPolicy
from app.models.technician_group import TechnicianGroup
from app.core.security import hash_password

def seed_database(db: Session):
    # Tenant 1: NiteOps Enterprise Corp
    tenant1 = db.query(Tenant).filter(Tenant.slug == "niteops-enterprise").first()
    if not tenant1:
        tenant1 = Tenant(
            id="t-niteops-corp-001",
            name="NiteOps Enterprise Corp",
            slug="niteops-enterprise"
        )
        db.add(tenant1)
        db.commit()
        db.refresh(tenant1)

    # Tenant 2: Secondary Corp (for cross-tenant isolation testing)
    tenant2 = db.query(Tenant).filter(Tenant.slug == "acme-solutions").first()
    if not tenant2:
        tenant2 = Tenant(
            id="t-acme-corp-002",
            name="Acme Solutions Ltd",
            slug="acme-solutions"
        )
        db.add(tenant2)
        db.commit()
        db.refresh(tenant2)

    # Departments
    dept_it = db.query(Department).filter(Department.tenant_id == tenant1.id, Department.code == "IT-OPS").first()
    if not dept_it:
        dept_it = Department(
            id="d-it-ops-001",
            tenant_id=tenant1.id,
            name="IT Operations & Infrastructure",
            code="IT-OPS",
            description="Enterprise IT & Network infrastructure operations"
        )
        db.add(dept_it)

    dept_sec = db.query(Department).filter(Department.tenant_id == tenant1.id, Department.code == "INFOSEC").first()
    if not dept_sec:
        dept_sec = Department(
            id="d-sec-ops-002",
            tenant_id=tenant1.id,
            name="Information Security & DLP",
            code="INFOSEC",
            description="Corporate cybersecurity & data loss prevention"
        )
        db.add(dept_sec)

    # Categories
    default_cats = [
        ("Network & VPN Operations", "Office LAN, Wi-Fi, VPN connectivity", "HIGH"),
        ("Endpoint Security & DLP", "Antivirus, DLP clipboard/USB policies, remote access", "HIGH"),
        ("Hardware & Workstation", "Laptops, monitors, peripheral failures", "MEDIUM"),
        ("Software & Access Request", "Enterprise application install and access permissions", "MEDIUM"),
        ("Critical Outage / Server Incident", "Production server and central gateway disruptions", "CRITICAL"),
    ]
    for name, desc, prio in default_cats:
        c = db.query(Category).filter(Category.tenant_id == tenant1.id, Category.name == name).first()
        if not c:
            db.add(Category(tenant_id=tenant1.id, name=name, description=desc, default_priority=prio))

    # SLA Policies
    default_slas = [
        ("Critical Incidents SLA", "CRITICAL", 15, 120),
        ("Urgent Response SLA", "URGENT", 30, 240),
        ("Standard High SLA", "HIGH", 60, 480),
        ("Medium Operations SLA", "MEDIUM", 240, 1440),
        ("Low Operations SLA", "LOW", 480, 2880)
    ]
    for name, prio, resp, res in default_slas:
        p = db.query(SLAPolicy).filter(SLAPolicy.tenant_id == tenant1.id, SLAPolicy.priority == prio).first()
        if not p:
            db.add(SLAPolicy(
                tenant_id=tenant1.id,
                name=name,
                priority=prio,
                response_time_minutes=resp,
                resolution_time_minutes=res
            ))

    # Users for Tenant 1
    # 1. Admin
    admin1 = db.query(User).filter(User.tenant_id == tenant1.id, User.email == "admin@niteops.com").first()
    if not admin1:
        admin1 = User(
            id="u-admin-001",
            tenant_id=tenant1.id,
            email="admin@niteops.com",
            full_name="NiteOps Service Desk Administrator",
            role="servicedesk_admin",
            password_hash=hash_password("Admin@NiteOps2026")
        )
        db.add(admin1)

    # 2. Technician
    tech1 = db.query(User).filter(User.tenant_id == tenant1.id, User.email == "tech@niteops.com").first()
    if not tech1:
        tech1 = User(
            id="u-tech-001",
            tenant_id=tenant1.id,
            email="tech@niteops.com",
            full_name="Lead IT Technician",
            role="technician",
            password_hash=hash_password("Tech@NiteOps2026")
        )
        db.add(tech1)

    # 3. Employee
    emp1 = db.query(User).filter(User.tenant_id == tenant1.id, User.email == "employee@niteops.com").first()
    if not emp1:
        emp1 = User(
            id="u-emp-001",
            tenant_id=tenant1.id,
            email="employee@niteops.com",
            full_name="Corporate Employee",
            role="employee",
            password_hash=hash_password("Emp@NiteOps2026")
        )
        db.add(emp1)

    # User for Tenant 2 (Isolation verification)
    emp2 = db.query(User).filter(User.tenant_id == tenant2.id, User.email == "alice@acme.com").first()
    if not emp2:
        emp2 = User(
            id="u-emp-002",
            tenant_id=tenant2.id,
            email="alice@acme.com",
            full_name="Alice Acme Employee",
            role="employee",
            password_hash=hash_password("Alice@Acme2026")
        )
        db.add(emp2)

    db.commit()
