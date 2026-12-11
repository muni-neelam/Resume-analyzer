import asyncio

from fastapi import APIRouter, UploadFile, File, HTTPException
from datetime import datetime, timezone
from bson import ObjectId
from io import BytesIO
import zipfile

from app.database.mongodb import get_database
from app.services.resume_parser import (
    extract_pdf_text,
    extract_docx_text,
    ResumeParsingError
)

router = APIRouter(
    prefix="/api/resumes",
    tags=["Resume"]
)

MAX_FILE_SIZE = 5 * 1024 * 1024

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".docx"
}


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...)
):

    filename = file.filename or ""
    extension = "." + filename.rsplit(".", 1)[-1].lower() \
        if "." in filename else ""

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported."
        )

    # Read at most 1 byte above the limit
    file_bytes = await file.read(MAX_FILE_SIZE + 1)

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty."
        )

    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 5 MB."
        )

    # Validate file signature
    if extension == ".pdf":

        if not file_bytes.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=400,
                detail="Invalid PDF file."
            )

        file_type = "PDF"

    else:

        try:
            with zipfile.ZipFile(BytesIO(file_bytes)) as archive:
                if "word/document.xml" not in archive.namelist():
                    raise ValueError("Not a valid DOCX document")

        except Exception:
            raise HTTPException(
                status_code=400,
                detail="Invalid DOCX file."
            )

        file_type = "DOCX"

    # Extract resume text
    try:

        if extension == ".pdf":
            parsed_data = await asyncio.to_thread(
                extract_pdf_text,
                 file_bytes
        )

        else:
            parsed_data = await asyncio.to_thread(
                extract_docx_text,
                file_bytes
            )

    except ResumeParsingError as e:

        raise HTTPException(
            status_code=422,
            detail=str(e)
        )

    extracted_text = parsed_data["text"]

    if not extracted_text.strip():

        raise HTTPException(
            status_code=422,
            detail=(
                "No readable text found. "
                "This may be a scanned document. "
                "OCR support will be added later."
            )
        )

    # Store resume information in MongoDB
    try:
        database = get_database()

        resume_document = {
            "filename": filename,
            "file_type": file_type,
            "file_size": len(file_bytes),
            "page_count": parsed_data["page_count"],
            "extracted_text": extracted_text,
            "character_count": len(extracted_text),
            "created_at": datetime.now(timezone.utc)
        }

        result = await database.resumes.insert_one(
            resume_document
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to save resume to database. Please check MongoDB connection."
        ) from exc

    return {
        "success": True,
        "message": "Resume uploaded and processed successfully",
        "data": {
            "resume_id": str(result.inserted_id),
            "filename": filename,
            "file_type": file_type,
            "file_size": len(file_bytes),
            "page_count": parsed_data["page_count"],
            "character_count": len(extracted_text),
            "extracted_text": extracted_text
        }
    }
