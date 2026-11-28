from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.ticket import Ticket
from app.models.category import Category
from app.models.user import User
from app.services.sla_engine import SLAEngine
from app.core.audit import log_audit_event

# Curated knowledge base articles for deterministic symptom matching (No fake AI)
KNOWLEDGE_BASE_ARTICLES: List[Dict[str, Any]] = [
    {
        "id": "KB-NET-001",
        "title": "Resolving Office VPN & Network Pulse Disconnections",
        "category": "Network",
        "keywords": ["vpn", "network", "disconnect", "ping", "pulse", "connection", "wifi", "internet"],
        "solution": "1. Verify network adapter is enabled. 2. Restart NiteOps NetPulse agent. 3. Re-authenticate to corporate gateway via SSO. 4. Flush DNS via 'ipconfig /flushdns'."
    },
    {
        "id": "KB-ACC-002",
        "title": "Corporate Account Lockout & Self-Service Password Reset",
        "category": "Account",
        "keywords": ["password", "locked", "account", "login", "reset", "access", "expired"],
        "solution": "1. Wait 15 minutes for temporary lockout cool-down. 2. Visit self-service portal. 3. Verify MFA code on authenticator app. 4. If issue persists, submit a password unlock ticket."
    },
    {
        "id": "KB-DLP-003",
        "title": "NiteOps DLP Clipboard Guard & USB Storage Policies",
        "category": "Security",
        "keywords": ["dlp", "clipboard", "usb", "blocked", "drive", "copy", "paste", "ultraviewer"],
        "solution": "1. Clipboard copy/paste is restricted during active remote assistance sessions (UltraViewer/AnyDesk). 2. USB drives require IT security exemption approval. 3. Request temporary exemption via your department manager."
    },
    {
        "id": "KB-APP-004",
        "title": "Software Installation & License Expiration Inquiries",
        "category": "Software",
        "keywords": ["install", "license", "expired", "software", "update", "activation", "application"],
        "solution": "1. Check License Studio for active enterprise seat. 2. Verify Windows 10/11 compatibility in documentation. 3. Request IT deployment via Service Desk catalog."
    },
    {
        "id": "KB-PRN-005",
        "title": "Office Network Printer & Queue Troubleshooting",
        "category": "Hardware",
        "keywords": ["printer", "print", "spooler", "paper", "queue", "scanner", "hardware"],
        "solution": "1. Verify printer IP address on subnet 10.252.1.x. 2. Restart Windows Print Spooler service. 3. Remove pending queued jobs."
    }
]

class ChatbotService:
    @staticmethod
    def get_suggestions(query_text: str, category: Optional[str] = None) -> List[Dict[str, Any]]:
        """
        Deterministic, rule-based knowledge suggestions matching query keywords.
        Explicitly non-AI, reliable, and testable.
        """
        query_words = set(query_text.lower().replace(",", " ").replace(".", " ").split())
        matched = []

        for article in KNOWLEDGE_BASE_ARTICLES:
            score = 0
            for kw in article["keywords"]:
                if kw in query_words or any(kw in word for word in query_words):
                    score += 1
            if category and article["category"].lower() == category.lower():
                score += 2

            if score > 0:
                matched.append({
                    "article_id": article["id"],
                    "title": article["title"],
                    "category": article["category"],
                    "solution": article["solution"],
                    "relevance_score": score
                })

        matched.sort(key=lambda x: x["relevance_score"], reverse=True)
        return matched[:3]

    @classmethod
    def create_ticket_from_chatbot(
        cls,
        db: Session,
        requester: User,
        title: str,
        description: str,
        symptoms: List[str],
        category_name: Optional[str] = None,
        priority: str = "MEDIUM"
    ) -> Ticket:
        # Resolve category
        category = None
        if category_name:
            category = db.query(Category).filter(
                Category.tenant_id == requester.tenant_id,
                Category.name.ilike(f"%{category_name}%"),
                Category.is_active == True
            ).first()

        if not category:
            category = db.query(Category).filter(
                Category.tenant_id == requester.tenant_id,
                Category.is_active == True
            ).first()

        # If no category exists in tenant, create default IT Support category
        if not category:
            category = Category(
                tenant_id=requester.tenant_id,
                name="General IT Support",
                description="Default IT Support Category",
                default_priority="MEDIUM"
            )
            db.add(category)
            db.commit()
            db.refresh(category)

        now = datetime.now(timezone.utc)
        count = db.query(Ticket).filter(Ticket.tenant_id == requester.tenant_id).count() + 1
        ticket_number = f"TICK-{now.strftime('%Y%m')}-{count:04d}"

        formatted_desc = f"{description}\n\n[Chatbot Collected Symptoms]: {', '.join(symptoms)}" if symptoms else description

        ticket = Ticket(
            tenant_id=requester.tenant_id,
            ticket_number=ticket_number,
            title=title,
            description=formatted_desc,
            status="OPEN",
            priority=priority,
            category_id=category.id,
            department_id=requester.department_id,
            requester_id=requester.id
        )
        db.add(ticket)
        db.commit()
        db.refresh(ticket)

        # Apply server-authoritative SLA
        SLAEngine.apply_sla_to_ticket(db, ticket, now)
        db.commit()
        db.refresh(ticket)

        log_audit_event(
            db=db,
            tenant_id=requester.tenant_id,
            actor_id=requester.id,
            actor_role=requester.role,
            action="CHATBOT_TICKET_CREATED",
            entity_type="Ticket",
            entity_id=ticket.id,
            details={"ticket_number": ticket_number, "priority": priority}
        )

        return ticket
