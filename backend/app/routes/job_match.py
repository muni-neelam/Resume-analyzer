from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.database.mongodb import get_database
from app.services.job_match_service import job_match_service

router = APIRouter(prefix="/api/job-match", tags=["Job Matching"])

class JobMatchRequest(BaseModel):
    job_description: str = Field(
        min_length=50,
        max_length=15000
    )


@router.post("/{resume_id}")
async def match_resume_with_job(
    resume_id: str,
    request: JobMatchRequest
):
    if not ObjectId.is_valid(resume_id):
        raise HTTPException(400, "Invalid resume ID")

    db = get_database()

    resume = await db.resumes.find_one({
        "_id": ObjectId(resume_id)
    })

    if not resume:
        raise HTTPException(404, "Resume not found")

    resume_information = resume.get("structured_data")

    if not resume_information:
        raise HTTPException(
            400,
            "Please analyze the resume before job matching"
        )

    try:
        report = await job_match_service.analyze_job_match(
            resume_information,
            request.job_description
        )

        report_data = report.model_dump()

        match_record = {
            "job_description": request.job_description,
            "report": report_data,
            "created_at": datetime.now(timezone.utc)
        }

        await db.resumes.update_one(
            {"_id": ObjectId(resume_id)},
            {
                "$push": {
                    "job_matches": match_record
                }
            }
        )

        return {
            "success": True,
            "message": "Job matching completed successfully",
            "data": {
                "resume_id": resume_id,
                "job_match": report_data
            }
        }

    except Exception as exc:
        # Log technical details securely on the server.
        raise HTTPException(
            status_code=502,
            detail="Job matching failed. Please try again."
        ) from exc
