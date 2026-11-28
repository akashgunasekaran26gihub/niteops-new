import pytest
from datetime import datetime, date, timezone, timedelta
from app.services.sla_engine import SLAEngine, DEFAULT_HOLIDAYS_2026
from app.models.ticket import Ticket

def test_sla_business_hours_same_day():
    # Wednesday at 10:00 AM UTC (regular business day)
    start_dt = datetime(2026, 6, 10, 10, 0, 0, tzinfo=timezone.utc)
    # Add 120 minutes (2 hours) -> same day at 12:00 PM UTC
    due_dt = SLAEngine.calculate_due_date(start_dt, 120, business_start_hour=9, business_end_hour=18)
    assert due_dt == datetime(2026, 6, 10, 12, 0, 0, tzinfo=timezone.utc)

def test_sla_business_hours_rolls_over_night():
    # Wednesday at 5:00 PM (17:00) UTC (1 hour before end of business day at 18:00)
    start_dt = datetime(2026, 6, 10, 17, 0, 0, tzinfo=timezone.utc)
    # Add 120 minutes (2 hours): 1 hour used today, 1 hour carried to next business day (Thursday 9:00 -> 10:00 AM)
    due_dt = SLAEngine.calculate_due_date(start_dt, 120, business_start_hour=9, business_end_hour=18)
    assert due_dt == datetime(2026, 6, 11, 10, 0, 0, tzinfo=timezone.utc)

def test_sla_business_hours_rolls_over_weekend():
    # Friday at 5:00 PM (17:00) UTC
    start_dt = datetime(2026, 6, 12, 17, 0, 0, tzinfo=timezone.utc)
    # Add 120 minutes: 1 hour consumed Friday, Saturday & Sunday skipped, 1 hour consumed Monday at 10:00 AM
    due_dt = SLAEngine.calculate_due_date(start_dt, 120, business_start_hour=9, business_end_hour=18)
    assert due_dt.date() == date(2026, 6, 15) # Monday
    assert due_dt.hour == 10
    assert due_dt.minute == 0

def test_sla_business_hours_skips_holidays():
    # Thursday Dec 24, 2026 at 5:00 PM (17:00) UTC
    start_dt = datetime(2026, 12, 24, 17, 0, 0, tzinfo=timezone.utc)
    # Friday Dec 25 is Christmas (Statutory Holiday).
    # Saturday Dec 26 and Sunday Dec 27 are weekends.
    # Next business day is Monday Dec 28 at 10:00 AM!
    due_dt = SLAEngine.calculate_due_date(start_dt, 120, business_start_hour=9, business_end_hour=18)
    assert due_dt.date() == date(2026, 12, 28) # Monday
    assert due_dt.hour == 10

def test_sla_breach_detection_and_escalation(db_session, seed_data):
    tenant_a = seed_data["tenant_a"]
    emp_a = seed_data["emp_a"]
    cat_a = seed_data["cat_a"]

    # Create ticket with past due dates to simulate breach
    past_due = datetime.now(timezone.utc) - timedelta(hours=2)
    ticket = Ticket(
        tenant_id=tenant_a.id,
        ticket_number="TICK-TEST-SLA",
        title="Breached Incident",
        description="Ticket exceeding SLA thresholds",
        status="OPEN",
        priority="LOW",
        category_id=cat_a.id,
        requester_id=emp_a.id,
        response_due_at=past_due,
        resolution_due_at=past_due,
        is_response_breached=False,
        is_resolution_breached=False
    )
    db_session.add(ticket)
    db_session.commit()
    db_session.refresh(ticket)

    # Run breach check
    now = datetime.now(timezone.utc)
    breaches = SLAEngine.check_and_escalate_breaches(db_session, tenant_a.id, now)

    db_session.refresh(ticket)
    assert ticket.is_response_breached == True
    assert ticket.is_resolution_breached == True
    # Priority should be auto-escalated from LOW -> MEDIUM
    assert ticket.priority == "MEDIUM"
    assert len(breaches) >= 1
