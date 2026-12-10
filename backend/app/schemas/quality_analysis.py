from typing import Literal
from pydantic import BaseModel, Field


class Recommendation(BaseModel):
    priority: Literal["high", "medium", "low"]
    category: str
    issue: str
    recommendation: str


class AIInsights(BaseModel):
    technical_skills: list[str] = Field(default_factory=list)
    soft_skills: list[str] = Field(default_factory=list)

    strengths: list[str] = Field(default_factory=list)

    improvement_areas: list[str] = Field(default_factory=list)

    missing_sections: list[str] = Field(default_factory=list)

    recommendations: list[Recommendation] = Field(default_factory=list)

    improved_summary: str | None = None