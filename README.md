# Resume Analyzer

An AI-powered full-stack web application for parsing, analyzing, improving, job-matching, and exporting professional resumes.

## Features

- **Resume Upload & Text Extraction**: Upload `.pdf` or `.docx` resumes with live upload progress, search, copy, and `.txt` export.
- **AI Profile Extraction**: Extracts structured personal information, summary, skills, work experience, education, projects, certifications, and languages using Groq AI.
- **Resume Quality Assessment**: Evaluates resume completeness and provides an overall score with personalized improvement recommendations.
- **Job Description Matching**: Dedicated screen to compare a resume against a target job description for match score, matching/missing skills, strengths, and recommendations.
- **AI Resume Improvement**: Section-by-section rewriting (`Professional Summary`, `Work Experience`, `Projects`) with customizable tone (`professional`, `concise`, `achievement_oriented`), target role alignment, and bullet-point output.
- **PDF Resume Generator**: Generates formatted PDF resumes (`Modern` and `Classic` templates) with saved AI improvements applied, live in-browser preview, and one-click download.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Axios, Lucide Icons
- **Backend**: FastAPI, MongoDB (`pymongo`), Pydantic Settings, PyMuPDF, python-docx, Groq SDK

## Project Structure

```text
Resume-analyzer/
├── backend/
│   ├── app/
│   │   ├── core/          # App configuration & settings
│   │   ├── database/      # MongoDB connection
│   │   ├── routes/        # API endpoints (resume, analysis, quality, job_match, resume_improvement, resume_pdf)
│   │   ├── schemas/       # Pydantic request/response models
│   │   ├── services/      # Parsing, AI analysis, scoring, improvement & PDF generation
│   │   └── main.py        # FastAPI entrypoint
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/    # QualityReport, JobMatcher, ResumeImprovement, ResumePDFGenerator
    │   ├── pages/         # Dashboard, JobMatchPage
    │   ├── services/      # Axios API clients
    │   └── types/         # TypeScript interfaces
    └── package.json
```

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- MongoDB instance (local or Atlas)
- Groq API key

### 1. Backend Setup

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create a `backend/.env` file with your configuration:

```env
MONGODB_URL=mongodb://localhost:27017
DATABASE_NAME=resume_analyzer
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
FRONTEND_URL=http://localhost:5173
```

Start the FastAPI server:

```powershell
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
