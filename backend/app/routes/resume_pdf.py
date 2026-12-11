from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from typing import Literal

from app.database.mongodb import get_database
from app.services.resume_pdf_service import resume_pdf_service


router = APIRouter(
    prefix="/api/resume-pdf",
    tags=["Resume PDF"]
)


class PDFGenerationRequest(BaseModel):
    template: Literal[
        "modern",
        "classic",
        "executive",
        "minimalist",
        "creative",
    ] = "modern"


@router.post("/{resume_id}")
async def generate_resume_pdf(
    resume_id: str,
    request: PDFGenerationRequest
):
    if not ObjectId.is_valid(resume_id):
        raise HTTPException(400, "Invalid resume ID")

    db = get_database()

    resume = await db.resumes.find_one({
        "_id": ObjectId(resume_id)
    })

    if not resume:
        raise HTTPException(404, "Resume not found")

    structured_data = resume.get("structured_data")

    if not structured_data:
        raise HTTPException(
            400,
            "Please extract resume information before generating PDF"
        )

    try:
        improvements = resume.get("improvements", [])

        final_resume_data = (
            resume_pdf_service.apply_saved_improvements(
                structured_data,
                improvements
            )
        )

        pdf_buffer = resume_pdf_service.generate_pdf(
            resume_data=final_resume_data,
            template=request.template
        )

        generated_at = datetime.now(timezone.utc)

        # Save generation metadata, not the PDF binary.
        await db.resumes.update_one(
            {"_id": ObjectId(resume_id)},
            {
                "$push": {
                    "generated_pdfs": {
                        "template": request.template,
                        "generated_at": generated_at
                    }
                }
            }
        )

        return StreamingResponse(
            pdf_buffer,
            media_type="application/pdf",
            headers={
                "Content-Disposition": (
                    'attachment; filename="professional_resume.pdf"'
                )
            }
        )

    except Exception as exc:
        # Keep resume content and sensitive details out of logs.
        raise HTTPException(
            500,
            "Unable to generate resume PDF"
        ) from exc
