from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from app.database import get_db
from app.core.dependencies import get_current_user, get_current_tenant_id
from app.models.user import User
from app.models.ticket import Ticket
from app.models.attachment import Attachment
from app.services.attachment_service import AttachmentService
from app.core.permissions import Role

router = APIRouter(tags=["Secure Attachments"])

@router.post("/tickets/{ticket_id}/attachments")
async def upload_attachment(
    ticket_id: str,
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    # Authorization: Employees can only upload to their own tickets
    if current_user.role == Role.EMPLOYEE and ticket.requester_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to upload to this ticket.")

    client_ip = request.client.host if request.client else None
    attachment = await AttachmentService.process_and_save_upload(
        db=db,
        ticket=ticket,
        uploader=current_user,
        file=file,
        ip_address=client_ip
    )

    return {
        "id": attachment.id,
        "filename": attachment.filename,
        "file_size": attachment.file_size,
        "content_type": attachment.content_type,
        "checksum_sha256": attachment.checksum_sha256,
        "created_at": attachment.created_at.isoformat()
    }

@router.get("/attachments/{attachment_id}")
def download_attachment(
    attachment_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    client_ip = request.client.host if request.client else None
    attachment, path = AttachmentService.get_attachment_for_download(
        db=db,
        attachment_id=attachment_id,
        user=current_user,
        ip_address=client_ip
    )

    return FileResponse(
        path=path,
        media_type=attachment.content_type,
        filename=attachment.filename
    )

@router.get("/tickets/{ticket_id}/attachments")
def list_ticket_attachments(
    ticket_id: str,
    current_user: User = Depends(get_current_user),
    tenant_id: str = Depends(get_current_tenant_id),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(
        Ticket.id == ticket_id,
        Ticket.tenant_id == tenant_id
    ).first()

    if not ticket:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")

    if current_user.role == Role.EMPLOYEE and ticket.requester_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    attachments = db.query(Attachment).filter(
        Attachment.ticket_id == ticket_id,
        Attachment.tenant_id == tenant_id
    ).all()

    return [
        {
            "id": a.id,
            "filename": a.filename,
            "file_size": a.file_size,
            "content_type": a.content_type,
            "checksum_sha256": a.checksum_sha256,
            "created_at": a.created_at.isoformat()
        }
        for a in attachments
    ]
