from enum import Enum
from typing import Set

class Role(str, Enum):
    EMPLOYEE = "employee"
    TECHNICIAN = "technician"
    SERVICEDESK_ADMIN = "servicedesk_admin"
    SUPERADMIN = "superadmin"

# Role hierarchy: SUPERADMIN > SERVICEDESK_ADMIN > TECHNICIAN > EMPLOYEE
ROLE_HIERARCHY = {
    Role.SUPERADMIN: {Role.SUPERADMIN, Role.SERVICEDESK_ADMIN, Role.TECHNICIAN, Role.EMPLOYEE},
    Role.SERVICEDESK_ADMIN: {Role.SERVICEDESK_ADMIN, Role.TECHNICIAN, Role.EMPLOYEE},
    Role.TECHNICIAN: {Role.TECHNICIAN, Role.EMPLOYEE},
    Role.EMPLOYEE: {Role.EMPLOYEE}
}

def has_role(user_role: str, required_role: Role) -> bool:
    try:
        ur = Role(user_role)
        return required_role in ROLE_HIERARCHY.get(ur, set())
    except ValueError:
        return False
