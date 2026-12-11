from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.database.mongodb import MongoDB
from app.routes.health import router as health_router
from app.routes.resume import router as resume_router
from app.routes.analysis import router as analysis_router
from app.routes.quality import router as quality_router
from app.routes.job_match import router as job_match_router
from app.routes.resume_improvement import (
    router as resume_improvement_router
)
from app.routes.resume_pdf import router as resume_pdf_router

@asynccontextmanager
async def lifespan(app: FastAPI):

    # Application startup
    await MongoDB.connect()

    yield

    # Application shutdown
    await MongoDB.close()

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered Resume Analyzer",
    version="1.0.0",
    lifespan=lifespan
)

allowed_origins = list(
    dict.fromkeys([
        settings.FRONTEND_URL.rstrip("/"),
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ])
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=(
        r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"
        if settings.DEBUG
        else None
    ),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error. Please try again."}
    )

app.include_router(health_router)
app.include_router(resume_router)
app.include_router(analysis_router)
app.include_router(quality_router)
app.include_router(job_match_router)
app.include_router(resume_improvement_router)
app.include_router(resume_pdf_router)

@app.get("/")
async def root():

    return {
        "message": "Welcome to Resume Analyzer API",
        "version": "1.0.0"
    }