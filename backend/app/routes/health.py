from fastapi import APIRouter, HTTPException

from app.database.mongodb import get_database
from app.services.groq_service import groq_service

router = APIRouter(
    prefix="/api/health",
    tags=["Health"]
)

@router.get("/")
async def health_check():

    return {
        "status": "success",
        "message": "Resume Analyzer API is running"
    }

@router.get("/db")
async def database_check():

    try:

        database = get_database()

        await database.command("ping")

        return {
            "status": "success",
            "database": "MongoDB connected"
        }

    except Exception as e:

        raise HTTPException(
            status_code=503,
            detail=f"MongoDB connection failed: {str(e)}"
        )

@router.get("/ai")
async def ai_check():

    try:

        response = await groq_service.client.chat.completions.create(

            model=groq_service.model,

            messages=[
                {
                    "role": "user",
                    "content": "Reply with exactly: Groq connection successful"
                }
            ],

            max_completion_tokens=100
        )

        return {
            "status": "success",
            "provider": "groq",
            "model": groq_service.model,
            "response": response.choices[0].message.content
        }

    except Exception as e:

        raise HTTPException(
            status_code=502,
            detail=f"Groq API failed: {str(e)}"
        )