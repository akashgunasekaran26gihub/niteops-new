from typing import Optional, List
from fastapi import Depends, HTTPException, status, Request
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.security import decode_access_token
from app.core.permissions import Role, has_role
from app.models.user import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception

    user_id: Optional[str] = payload.get("sub")
    tenant_id: Optional[str] = payload.get("tenant_id")
    if user_id is None or tenant_id is None:
        raise credentials_exception

    user = db.query(User).filter(User.id == user_id, User.tenant_id == tenant_id).first()
    if user is None:
        raise credentials_exception
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user account"
        )
    return user

def get_current_tenant_id(
    current_user: User = Depends(get_current_user)
) -> str:
    # Security Rule: NEVER trust tenant_id from query/body/headers.
    # Tenant context MUST come strictly from authenticated server-side identity.
    return current_user.tenant_id

def require_roles(*allowed_roles: Role):
    def role_checker(current_user: User = Depends(get_current_user)) -> User:
        user_role_str = current_user.role
        for allowed in allowed_roles:
            if has_role(user_role_str, allowed):
                return current_user
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Operation not permitted for role '{current_user.role}'. Required: {[r.value for r in allowed_roles]}"
        )
    return role_checker
