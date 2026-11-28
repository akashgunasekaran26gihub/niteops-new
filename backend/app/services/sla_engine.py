from datetime import datetime, date, time, timedelta, timezone
from typing import Optional, Set, Tuple
from sqlalchemy.orm import Session
from app.models.sla_policy import SLAPolicy
from app.models.ticket import Ticket
from app.core.audit import log_audit_event

DEFAULT_HOLIDAYS_2026: Set[date] = {
    date(2026, 1, 1),   # New Year's Day
    date(2026, 1, 26),  # Republic Day / Regional
    date(2026, 5, 1),   # Labor Day
    date(2026, 8, 15),  # Independence Day
    date(2026, 10, 2),  # Gandhi Jayanti
    date(2026, 12, 25), # Christmas Day
}

DEFAULT_SLA_MINUTES = {
    "CRITICAL": {"response": 15, "resolution": 120},   # 15m response, 2h resolution
    "URGENT":   {"response": 30, "resolution": 240},   # 30m response, 4h resolution
    "HIGH":     {"response": 60, "resolution": 480},   # 1h response, 8h resolution
    "MEDIUM":   {"response": 240, "resolution": 1440}, # 4h response, 24h resolution
    "LOW":      {"response": 480, "resolution": 2880}, # 8h response, 48h resolution
}

def to_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)

class SLAEngine:
    @staticmethod
    def is_business_day(current_date: date, holidays: Optional[Set[date]] = None) -> bool:
        if holidays is None:
            holidays = DEFAULT_HOLIDAYS_2026
        # Monday is 0, Sunday is 6
        if current_date.weekday() >= 5:
            return False
        if current_date in holidays:
            return False
        return True

    @classmethod
    def calculate_due_date(
        cls,
        start_dt: datetime,
        duration_minutes: int,
        business_start_hour: int = 9,
        business_end_hour: int = 18,
        holidays: Optional[Set[date]] = None
    ) -> datetime:
        """
        Server-authoritative calculation of SLA due date based on real business hours,
        weekends, and statutory holidays. Never faked.
        """
        if holidays is None:
            holidays = DEFAULT_HOLIDAYS_2026

        # Normalize to UTC or timezone-aware
        if start_dt.tzinfo is None:
            curr = start_dt.replace(tzinfo=timezone.utc)
        else:
            curr = start_dt

        # Advance to business hours if needed
        while True:
            curr_date = curr.date()
            if not cls.is_business_day(curr_date, holidays):
                # Move to next calendar day at business start
                next_day = curr_date + timedelta(days=1)
                curr = datetime(next_day.year, next_day.month, next_day.day, business_start_hour, 0, 0, tzinfo=curr.tzinfo)
                continue

            if curr.hour < business_start_hour:
                curr = datetime(curr_date.year, curr_date.month, curr_date.day, business_start_hour, 0, 0, tzinfo=curr.tzinfo)
                break
            elif curr.hour >= business_end_hour:
                next_day = curr_date + timedelta(days=1)
                curr = datetime(next_day.year, next_day.month, next_day.day, business_start_hour, 0, 0, tzinfo=curr.tzinfo)
                continue
            else:
                break

        remaining = duration_minutes

        while remaining > 0:
            curr_date = curr.date()
            if not cls.is_business_day(curr_date, holidays):
                next_day = curr_date + timedelta(days=1)
                curr = datetime(next_day.year, next_day.month, next_day.day, business_start_hour, 0, 0, tzinfo=curr.tzinfo)
                continue

            day_end = datetime(curr_date.year, curr_date.month, curr_date.day, business_end_hour, 0, 0, tzinfo=curr.tzinfo)
            available_minutes_today = int((day_end - curr).total_seconds() // 60)

            if remaining <= available_minutes_today:
                curr = curr + timedelta(minutes=remaining)
                remaining = 0
            else:
                remaining -= available_minutes_today
                next_day = curr_date + timedelta(days=1)
                curr = datetime(next_day.year, next_day.month, next_day.day, business_start_hour, 0, 0, tzinfo=curr.tzinfo)

        return curr

    @classmethod
    def apply_sla_to_ticket(
        cls,
        db: Session,
        ticket: Ticket,
        start_time: Optional[datetime] = None
    ) -> Tuple[datetime, datetime]:
        """Calculates and sets response_due_at and resolution_due_at for a ticket."""
        if start_time is None:
            start_time = datetime.now(timezone.utc)

        # Check if tenant has a specific SLA policy
        policy = None
        if ticket.sla_policy_id:
            policy = db.query(SLAPolicy).filter(
                SLAPolicy.id == ticket.sla_policy_id,
                SLAPolicy.tenant_id == ticket.tenant_id,
                SLAPolicy.is_active == True
            ).first()

        if not policy:
            policy = db.query(SLAPolicy).filter(
                SLAPolicy.tenant_id == ticket.tenant_id,
                SLAPolicy.priority == ticket.priority,
                SLAPolicy.is_active == True
            ).first()

        if policy:
            resp_min = policy.response_time_minutes
            resolv_min = policy.resolution_time_minutes
            b_start = policy.business_hours_start
            b_end = policy.business_hours_end
            ticket.sla_policy_id = policy.id
        else:
            default_sla = DEFAULT_SLA_MINUTES.get(ticket.priority, DEFAULT_SLA_MINUTES["MEDIUM"])
            resp_min = default_sla["response"]
            resolv_min = default_sla["resolution"]
            b_start = 9
            b_end = 18

        ticket.response_due_at = cls.calculate_due_date(start_time, resp_min, b_start, b_end)
        ticket.resolution_due_at = cls.calculate_due_date(start_time, resolv_min, b_start, b_end)
        return ticket.response_due_at, ticket.resolution_due_at

    @classmethod
    def check_and_escalate_breaches(
        cls,
        db: Session,
        tenant_id: str,
        now: Optional[datetime] = None
    ) -> list:
        """
        Identifies SLA breaches, updates breach flags, and triggers automatic escalation.
        """
        if now is None:
            now = datetime.now(timezone.utc)

        active_tickets = db.query(Ticket).filter(
            Ticket.tenant_id == tenant_id,
            Ticket.status.notin_(["RESOLVED", "CLOSED"])
        ).all()

        breached_events = []

        now_utc = to_utc(now)
        for ticket in active_tickets:
            resp_due = to_utc(ticket.response_due_at)
            # Check response SLA breach
            if not ticket.is_response_breached and ticket.first_responded_at is None:
                if resp_due and now_utc > resp_due:
                    ticket.is_response_breached = True
                    event_data = {
                        "ticket_id": ticket.id,
                        "ticket_number": ticket.ticket_number,
                        "type": "RESPONSE_SLA_BREACH",
                        "due_at": ticket.response_due_at.isoformat(),
                        "breached_at": now.isoformat()
                    }
                    breached_events.append(event_data)
                    log_audit_event(
                        db=db,
                        tenant_id=tenant_id,
                        action="SLA_RESPONSE_BREACH",
                        entity_type="Ticket",
                        entity_id=ticket.id,
                        details=event_data
                    )

            resolv_due = to_utc(ticket.resolution_due_at)
            # Check resolution SLA breach
            if not ticket.is_resolution_breached and ticket.resolved_at is None:
                if resolv_due and now_utc > resolv_due:
                    ticket.is_resolution_breached = True
                    # Auto-escalation: escalate priority if possible
                    old_priority = ticket.priority
                    if ticket.priority == "LOW":
                        ticket.priority = "MEDIUM"
                    elif ticket.priority == "MEDIUM":
                        ticket.priority = "HIGH"
                    elif ticket.priority == "HIGH":
                        ticket.priority = "URGENT"

                    event_data = {
                        "ticket_id": ticket.id,
                        "ticket_number": ticket.ticket_number,
                        "type": "RESOLUTION_SLA_BREACH",
                        "old_priority": old_priority,
                        "escalated_priority": ticket.priority,
                        "due_at": ticket.resolution_due_at.isoformat(),
                        "breached_at": now.isoformat()
                    }
                    breached_events.append(event_data)
                    log_audit_event(
                        db=db,
                        tenant_id=tenant_id,
                        action="SLA_RESOLUTION_BREACH_ESCALATED",
                        entity_type="Ticket",
                        entity_id=ticket.id,
                        details=event_data
                    )

        if breached_events:
            db.commit()

        return breached_events
