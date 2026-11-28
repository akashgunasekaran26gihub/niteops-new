from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.security import verify_password, create_access_token
from app.core.dependencies import get_current_user
from app.models.tenant import Tenant
from app.models.user import User
from app.schemas.auth import LoginRequest, TokenResponse, UserResponse
from app.core.audit import log_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/login", response_model=TokenResponse)
def login(request: LoginRequest, db: Session = Depends(get_db)):
    # 1. Resolve tenant
    tenant = db.query(Tenant).filter(Tenant.slug == request.tenant_slug, Tenant.is_active == True).first()
    if not tenant:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid tenant or inactive organization"
        )

    # 2. Authenticate user within tenant
    user = db.query(User).filter(
        User.tenant_id == tenant.id,
        User.email == request.email,
        User.is_active == True
    ).first()

    if not user or not verify_password(request.password, user.password_hash):
        # AUDIT: Log failed login attempt for security monitoring
        log_audit_event(
            db=db,
            tenant_id=tenant.id,
            actor_id=None,
            actor_role=None,
            action="USER_LOGIN_FAILED",
            entity_type="User",
            entity_id=request.email,
            details={
                "email": request.email,
                "tenant_slug": request.tenant_slug,
                "reason": "Invalid credentials"
            }
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    # 3. Create server-authoritative JWT token
    access_token = create_access_token(
        data={
            "sub": user.id,
            "tenant_id": user.tenant_id,
            "role": user.role,
            "email": user.email
        }
    )

    log_audit_event(
        db=db,
        tenant_id=tenant.id,
        actor_id=user.id,
        actor_role=user.role,
        action="USER_LOGIN_SUCCESS",
        entity_type="User",
        entity_id=user.id
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user_id=user.id,
        tenant_id=user.tenant_id,
        role=user.role,
        full_name=user.full_name,
        email=user.email
    )

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
