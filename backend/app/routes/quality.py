from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException

from app.database.mongodb import get_database
from app.services.quality_analysis_service import (
    quality_analysis_service
)

router = APIRouter(
    prefix="/api/quality",
    tags=["Resume Quality Analysis"]
)


@router.post("/{resume_id}")
async def analyze_resume_quality(resume_id: str):

    if not ObjectId.is_valid(resume_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid resume ID"
        )

    database = get_database()

    resume = await database.resumes.find_one({
        "_id": ObjectId(resume_id)
    })

    if not resume:
        raise HTTPException(
            status_code=404,
            detail="Resume not found"
        )

    structured_data = resume.get("structured_data")

    if not structured_data:
        raise HTTPException(
            status_code=409,
            detail="Please extract resume information first."
        )

    try:
        quality_report = (
            await quality_analysis_service.analyze_resume(
                structured_data
            )
        )

        quality_report["analyzed_at"] = datetime.now(
            timezone.utc
        ).isoformat()

        await database.resumes.update_one(
            {"_id": ObjectId(resume_id)},
            {
                "$set": {
                    "quality_analysis": quality_report,
                    "quality_status": "completed"
                }
            }
        )

        return {
            "success": True,
            "message": "Resume quality analysis completed",
            "data": {
                "resume_id": resume_id,
                "quality_report": quality_report
            }
        }

    except Exception:
        await database.resumes.update_one(
            {"_id": ObjectId(resume_id)},
            {
                "$set": {
                    "quality_status": "failed"
                }
            }
        )

        raise HTTPException(
            status_code=502,
            detail="Resume quality analysis failed. Please try again."
        )