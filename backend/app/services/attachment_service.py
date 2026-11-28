import os
import uuid
import hashlib
from typing import Tuple
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from app.config import settings
from app.models.attachment import Attachment
from app.models.ticket import Ticket
from app.models.user import User
from app.core.audit import log_audit_event
from app.core.permissions import Role, has_role

MAGIC_SIGNATURES = {
    "pdf": [b"%PDF"],
    "png": [b"\x89PNG\r\n\x1a\n", b"\x89PNG"],
    "jpg": [b"\xff\xd8\xff"],
    "jpeg": [b"\xff\xd8\xff"],
    "docx": [b"PK\x03\x04"],
    "xlsx": [b"PK\x03\x04"],
}

class AttachmentService:
    @staticmethod
    def validate_content(file_bytes: bytes, extension: str) -> bool:
        ext = extension.lower()
        if ext in MAGIC_SIGNATURES:
            signatures = MAGIC_SIGNATURES[ext]
            return any(file_bytes.startswith(sig) for sig in signatures)
        
        # Text based formats: txt, log, csv
        if ext in {"txt", "log", "csv"}:
            if b"\x00" in file_bytes[:1024]: # Null byte indicates binary disguised as text
                return False
            try:
                file_bytes[:4096].decode("utf-8")
                return True
            except UnicodeDecodeError:
                return False

        return False

    @classmethod
    async def process_and_save_upload(
        cls,
        db: Session,
        ticket: Ticket,
        uploader: User,
        file: UploadFile,
        ip_address: str = None
    ) -> Attachment:
        # Validate ticket tenant isolation
        if ticket.tenant_id != uploader.tenant_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cross-tenant attachment upload is strictly forbidden."
            )

        # Validate filename and extension
        original_filename = os.path.basename(file.filename or "attachment")
        ext = original_filename.rsplit(".", 1)[-1].lower() if "." in original_filename else ""

        if ext not in settings.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
                detail=f"Unsupported file extension '.{ext}'. Allowed: {settings.ALLOWED_EXTENSIONS}"
            )

        # Read file into memory and validate size
        contents = await file.read()
        file_size = len(contents)

        if file_size == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File content cannot be empty."
            )

        if file_size > settings.MAX_FILE_SIZE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File exceeds maximum allowed size of {settings.MAX_FILE_SIZE_BYTES // (1024 * 1024)}MB."
            )

        # Validate magic bytes / content
        if not cls.validate_content(contents, ext):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"File content does not match expected format for '.{ext}'."
            )

        # Calculate SHA256 checksum
        checksum = hashlib.sha256(contents).hexdigest()

        # Secure isolated path
        safe_stored_filename = f"{uuid.uuid4().hex}_{original_filename}"
        tenant_storage_dir = os.path.join(settings.STORAGE_DIR, ticket.tenant_id, ticket.id)
        os.makedirs(tenant_storage_dir, exist_ok=True)
        full_storage_path = os.path.join(tenant_storage_dir, safe_stored_filename)

        with open(full_storage_path, "wb") as f:
            f.write(contents)

        attachment = Attachment(
            tenant_id=ticket.tenant_id,
            ticket_id=ticket.id,
            uploader_id=uploader.id,
            filename=original_filename,
            stored_filename=safe_stored_filename,
            file_size=file_size,
            content_type=file.content_type or f"application/{ext}",
            checksum_sha256=checksum,
            storage_path=full_storage_path
        )
        db.add(attachment)
        db.commit()
        db.refresh(attachment)

        log_audit_event(
            db=db,
            tenant_id=ticket.tenant_id,
            actor_id=uploader.id,
            actor_role=uploader.role,
            action="ATTACHMENT_UPLOADED",
            entity_type="Attachment",
            entity_id=attachment.id,
            ip_address=ip_address,
            details={
                "ticket_id": ticket.id,
                "filename": original_filename,
                "file_size": file_size,
                "checksum": checksum
            }
        )

        return attachment

    @classmethod
    def get_attachment_for_download(
        cls,
        db: Session,
        attachment_id: str,
        user: User,
        ip_address: str = None
    ) -> Tuple[Attachment, str]:
        # Server-authoritative query strictly filtered by user's tenant_id
        attachment = db.query(Attachment).filter(
            Attachment.id == attachment_id,
            Attachment.tenant_id == user.tenant_id
        ).first()

        if not attachment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Attachment not found or access denied."
            )

        ticket = db.query(Ticket).filter(
            Ticket.id == attachment.ticket_id,
            Ticket.tenant_id == user.tenant_id
        ).first()

        if not ticket:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Associated ticket not found."
            )

        # Authorization check: employee can only access their own tickets
        if user.role == Role.EMPLOYEE and ticket.requester_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to access attachments on this ticket."
            )

        if not os.path.exists(attachment.storage_path):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Attachment file missing from storage."
            )

        log_audit_event(
            db=db,
            tenant_id=user.tenant_id,
            actor_id=user.id,
            actor_role=user.role,
            action="ATTACHMENT_DOWNLOADED",
            entity_type="Attachment",
            entity_id=attachment.id,
            ip_address=ip_address,
            details={"filename": attachment.filename}
        )

        return attachment, attachment.storage_path
