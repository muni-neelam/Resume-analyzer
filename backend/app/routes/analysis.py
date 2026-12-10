from bson import ObjectId
from fastapi import APIRouter, HTTPException

from app.database.mongodb import get_database
from app.services.groq_service import groq_service


router = APIRouter(
    prefix="/api/analysis",
    tags=["Resume Analysis"]
)


@router.post("/{resume_id}/extract")
async def extract_resume_information(resume_id: str):

    # Validate MongoDB ID

    if not ObjectId.is_valid(resume_id):

        raise HTTPException(
            status_code=400,
            detail="Invalid resume ID"
        )

    database = get_database()

    # Fetch resume

    resume = await database.resumes.find_one({
        "_id": ObjectId(resume_id)
    })

    if not resume:

        raise HTTPException(
            status_code=404,
            detail="Resume not found"
        )

    resume_text = resume.get("extracted_text", "")

    if not resume_text.strip():

        raise HTTPException(
            status_code=422,
            detail="Resume text is empty"
        )

    # Limit the initial AI input
    # We will add smarter chunking later.

    MAX_CHARS = 25000

    was_truncated = len(resume_text) > MAX_CHARS

    resume_text = resume_text[:MAX_CHARS]

    try:

        # Call Groq

        structured_data = (
            await groq_service.extract_resume_information(
                resume_text
            )
        )

        # Convert Pydantic model to dictionary

        structured_dict = structured_data.model_dump()

        # Update MongoDB

        await database.resumes.update_one(
            {
                "_id": ObjectId(resume_id)
            },
            {
                "$set": {
                    "structured_data": structured_dict,
                    "ai_provider": "groq",
                    "ai_model": groq_service.model,
                    "analysis_status": "completed",
                    "analysis_truncated": was_truncated
                }
            }
        )

        return {
            "success": True,
            "message": "Resume information extracted successfully",
            "data": {
                "resume_id": resume_id,
                "ai_provider": "groq",
                "ai_model": groq_service.model,
                "analysis_truncated": was_truncated,
                "resume_information": structured_dict
            }
        }

    except Exception as e:

        await database.resumes.update_one(
            {"_id": ObjectId(resume_id)},
            {
                "$set": {
                    "analysis_status": "failed"
                }
            }
        )

        raise HTTPException(
            status_code=502,
            detail=f"AI extraction failed: {str(e)}"
        )
