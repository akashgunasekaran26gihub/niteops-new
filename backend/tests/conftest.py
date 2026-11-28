"""
NiteOps Phase 3 Test Configuration.

DESIGN:
  - Sets TESTING=1 BEFORE any app module imports so:
    a) bcrypt uses 4 rounds (fast) instead of 12
    b) lifespan seeding is skipped (main.py checks TESTING env var)
  - Uses in-memory SQLite with StaticPool for complete isolation between test runs.
  - Provides shared fixtures: db_session, client, seed_data, auth_headers.
  - Each test gets a fresh DB via autouse setup_and_teardown_db fixture.
"""
import os
# MUST be set before any app import — controls bcrypt rounds and lifespan seeding
os.environ["TESTING"] = "1"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models.tenant import Tenant
from app.models.user import User
from app.models.category import Category
from app.models.department import Department
from app.models.sla_policy import SLAPolicy
from app.core.security import hash_password, create_access_token

SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Pre-compute once — TESTING=1 ensures 4 bcrypt rounds (fast)
TEST_PASSWORD_HASH = hash_password("Password123!")


@pytest.fixture(autouse=True)
def setup_and_teardown_db():
    """Create all tables before each test, drop after. Full isolation."""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db_session():
    """Provide a SQLAlchemy session for unit tests that need direct DB access."""
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def client(db_session):
    """
    Provide a FastAPI TestClient with the get_db dependency overridden.
    Uses the in-memory test DB and respects TESTING=1 (no lifespan seeding).
    """
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app, raise_server_exceptions=True) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture
def seed_data(db_session):
    """
    Seed two tenants (A and B) with users, categories, and SLA policies.
    Returns a dict with all seeded objects for use in tests.
    """
    # Tenants
    tenant_a = Tenant(id="t-niteops-test-01", name="NiteOps Corp", slug="niteops-test")
    tenant_b = Tenant(id="t-acme-test-02", name="Acme Corp", slug="acme-test")
    db_session.add_all([tenant_a, tenant_b])
    db_session.commit()

    # Categories (tenant-scoped)
    cat_a = Category(
        id="cat-a-01",
        tenant_id=tenant_a.id,
        name="Network & Security",
        default_priority="HIGH"
    )
    cat_b = Category(
        id="cat-b-02",
        tenant_id=tenant_b.id,
        name="General Hardware",
        default_priority="LOW"
    )
    db_session.add_all([cat_a, cat_b])

    # SLA Policy (tenant A)
    sla_a = SLAPolicy(
        id="sla-a-01",
        tenant_id=tenant_a.id,
        name="Tenant A High SLA",
        priority="HIGH",
        response_time_minutes=60,
        resolution_time_minutes=480
    )
    db_session.add(sla_a)

    # Users — Tenant A
    emp_a = User(
        id="u-emp-a",
        tenant_id=tenant_a.id,
        email="emp@niteops.com",
        full_name="Alice Employee",
        role="employee",
        password_hash=TEST_PASSWORD_HASH
    )
    tech_a = User(
        id="u-tech-a",
        tenant_id=tenant_a.id,
        email="tech@niteops.com",
        full_name="Bob Technician",
        role="technician",
        password_hash=TEST_PASSWORD_HASH
    )
    admin_a = User(
        id="u-admin-a",
        tenant_id=tenant_a.id,
        email="admin@niteops.com",
        full_name="Charlie Admin",
        role="servicedesk_admin",
        password_hash=TEST_PASSWORD_HASH
    )
    inactive_emp_a = User(
        id="u-inactive-a",
        tenant_id=tenant_a.id,
        email="inactive@niteops.com",
        full_name="Inactive User",
        role="employee",
        password_hash=TEST_PASSWORD_HASH,
        is_active=False
    )

    # Users — Tenant B
    emp_b = User(
        id="u-emp-b",
        tenant_id=tenant_b.id,
        email="emp@acme.com",
        full_name="Eve Employee B",
        role="employee",
        password_hash=TEST_PASSWORD_HASH
    )
    tech_b = User(
        id="u-tech-b",
        tenant_id=tenant_b.id,
        email="tech@acme.com",
        full_name="Frank Tech B",
        role="technician",
        password_hash=TEST_PASSWORD_HASH
    )

    db_session.add_all([emp_a, tech_a, admin_a, inactive_emp_a, emp_b, tech_b])
    db_session.commit()

    return {
        "tenant_a": tenant_a,
        "tenant_b": tenant_b,
        "emp_a": emp_a,
        "tech_a": tech_a,
        "admin_a": admin_a,
        "inactive_emp_a": inactive_emp_a,
        "emp_b": emp_b,
        "tech_b": tech_b,
        "cat_a": cat_a,
        "cat_b": cat_b,
        "sla_a": sla_a
    }


@pytest.fixture
def auth_headers(seed_data):
    """Return a callable that creates Bearer token headers for a given user object."""
    def _get_headers(user):
        token = create_access_token({
            "sub": user.id,
            "tenant_id": user.tenant_id,
            "role": user.role,
            "email": user.email
        })
        return {"Authorization": f"Bearer {token}"}
    return _get_headers
