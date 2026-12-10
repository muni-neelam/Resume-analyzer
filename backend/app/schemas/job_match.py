
from pydantic import BaseModel, Field
from typing import Literal


class SkillAnalysis(BaseModel):
    matching_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    additional_skills: list[str] = Field(default_factory=list)


class RequirementAnalysis(BaseModel):
    requirement: str
    candidate_evidence: str | None = None
    status: Literal["met", "partially_met", "not_met"]


class JobMatchInsights(BaseModel):
    overall_assessment: str
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)
    recommendations: list[str] = Field(default_factory=list)
    experience_match: str
    education_match: str
    skill_analysis: SkillAnalysis
    requirement_analysis: list[RequirementAnalysis] = Field(
        default_factory=list
    )


class JobMatchReport(BaseModel):
    match_score: int = Field(ge=0, le=100)
    rating: str
    insights: JobMatchInsights
