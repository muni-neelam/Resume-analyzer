
from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException

from app.database.mongodb import get_database
from app.schemas.resume_improvement import ImprovementRequest
from app.services.resume_improvement_service import (
    resume_improvement_service
)

router = APIRouter(
    prefix="/api/resume-improvement",
    tags=["Resume Improvement"]
)


@router.post("/{resume_id}")
async def improve_resume_content(
    resume_id: str,
    request: ImprovementRequest
):
    if not ObjectId.is_valid(resume_id):
        raise HTTPException(400, "Invalid resume ID")

    db = get_database()

    resume = await db.resumes.find_one({
        "_id": ObjectId(resume_id)
    })

    if not resume:
        raise HTTPException(404, "Resume not found")

    if not resume.get("structured_data"):
        raise HTTPException(
            400,
            "Please analyze the resume before improving it"
        )

    try:
        result = await resume_improvement_service.improve_content(
            section=request.section,
            original_content=request.original_content,
            target_role=request.target_role,
            tone=request.tone
        )

        result_data = result.model_dump()

        saved_record = {
            **result_data,
            "created_at": datetime.now(timezone.utc)
        }

        await db.resumes.update_one(
            {"_id": ObjectId(resume_id)},
            {
                "$push": {
                    "improvements": saved_record
                }
            }
        )

        return {
            "success": True,
            "message": "Resume content improved successfully",
            "data": {
                "improvement": result_data
            }
        }

    except Exception as exc:
        # Log technical details securely, without logging resume contents.
        raise HTTPException(
            502,
            "Resume improvement failed. Please try again."
        ) from exc
