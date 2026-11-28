import os
import warnings
from pydantic_settings import BaseSettings
from typing import List

_UNSAFE_DEFAULT_SECRET = "niteops-super-secure-secret-key-change-in-production-2026"

class Settings(BaseSettings):
    PROJECT_NAME: str = "NiteOps Enterprise IT Service Desk"
    API_V1_STR: str = "/api/v1"
    # SECURITY REQUIREMENT: SECRET_KEY MUST be set via SECRET_KEY environment variable in production.
    # The hardcoded fallback is UNSAFE. Set SECRET_KEY in .env or environment.
    SECRET_KEY: str = os.getenv("SECRET_KEY", _UNSAFE_DEFAULT_SECRET)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./service_desk.db")
    
    # Attachments
    STORAGE_DIR: str = os.getenv("STORAGE_DIR", os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "storage", "attachments"))
    MAX_FILE_SIZE_BYTES: int = 10 * 1024 * 1024 # 10MB
    ALLOWED_EXTENSIONS: List[str] = ["pdf", "png", "jpg", "jpeg", "txt", "docx", "xlsx", "csv", "log"]
    ALLOWED_MIME_TYPES: List[str] = [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "text/plain",
        "text/csv",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "application/octet-stream" # checked by content magic bytes
    ]
    
    # SLA Defaults (Minutes)
    BUSINESS_HOURS_START: int = 9 # 9:00 AM
    BUSINESS_HOURS_END: int = 18 # 6:00 PM (18:00)
    DEFAULT_TIMEZONE: str = "UTC"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()

# Warn loudly if running with the default insecure secret key in non-test mode
if settings.SECRET_KEY == _UNSAFE_DEFAULT_SECRET and os.getenv("TESTING") != "1":
    warnings.warn(
        "\n[SECURITY WARNING] NiteOps is using the DEFAULT SECRET_KEY.\n"
        "  This is INSECURE for production use.\n"
        "  Set SECRET_KEY in your .env file or environment variable.\n"
        "  Example: SECRET_KEY=$(python -c \"import secrets; print(secrets.token_hex(32))\")",
        RuntimeWarning,
        stacklevel=2
    )
