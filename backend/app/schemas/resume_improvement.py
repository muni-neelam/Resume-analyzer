from typing import Literal
from pydantic import BaseModel, Field


class ImprovementRequest(BaseModel):
    section: Literal[
        "professional_summary",
        "experience",
        "projects"
    ]

    original_content: str = Field(
        min_length=10,
        max_length=10000
    )

    target_role: str | None = Field(
        default=None,
        max_length=150
    )

    tone: Literal[
        "professional",
        "concise",
        "achievement_oriented"
    ] = "professional"


class ImprovementResult(BaseModel):
    section: str
    original_content: str
    improved_content: str
    changes_made: list[str] = Field(default_factory=list)
    missing_information: list[str] = Field(default_factory=list)
    suggestions: list[str] = Field(default_factory=list)
