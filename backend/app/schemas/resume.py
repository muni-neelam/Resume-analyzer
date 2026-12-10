
from typing import Optional, Any

from pydantic import BaseModel, Field, field_validator, model_validator


def normalize_string_list(value: Any) -> list[str]:
    """
    Accept either a string or a list of strings.
    Always return a list of strings.
    """
    if value is None:
        return []

    if isinstance(value, str):
        value = [value]

    if isinstance(value, list):
        return [
            str(item).strip()
            for item in value
            if item is not None and str(item).strip()
        ]

    return [str(value).strip()] if str(value).strip() else []


class PersonalInformation(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None
    portfolio: Optional[str] = None


class WorkExperience(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None

    description: list[str] = Field(default_factory=list)
    technologies: list[str] = Field(default_factory=list)

    @field_validator("description", "technologies", mode="before")
    @classmethod
    def normalize_list_fields(cls, value):
        return normalize_string_list(value)


class Education(BaseModel):
    institution: Optional[str] = None
    degree: Optional[str] = None
    specialization: Optional[str] = None
    start_year: Optional[str] = None
    end_year: Optional[str] = None


class Project(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    technologies: list[str] = Field(default_factory=list)

    @field_validator("description", mode="before")
    @classmethod
    def normalize_description(cls, value):
        if value is None:
            return None

        if isinstance(value, list):
            return "\n".join(
                str(item).strip()
                for item in value
                if item is not None and str(item).strip()
            )

        if isinstance(value, str):
            return value.strip()

        return str(value)

    @field_validator("technologies", mode="before")
    @classmethod
    def normalize_technologies(cls, value):
        return normalize_string_list(value)


class Certification(BaseModel):
    name: Optional[str] = None
    issuer: Optional[str] = None
    year: Optional[str] = None

    @model_validator(mode="before")
    @classmethod
    def normalize_certification(cls, value):
        # Groq may return:
        # "Python Certification"
        #
        # Instead of:
        # {"name": "Python Certification"}

        if isinstance(value, str):
            return {
                "name": value,
                "issuer": None,
                "year": None
            }

        return value


class ResumeInformation(BaseModel):
    personal_information: PersonalInformation = Field(
        default_factory=PersonalInformation
    )

    professional_summary: Optional[str] = None

    skills: list[str] = Field(default_factory=list)

    experience: list[WorkExperience] = Field(default_factory=list)

    education: list[Education] = Field(default_factory=list)

    projects: list[Project] = Field(default_factory=list)

    certifications: list[Certification] = Field(default_factory=list)

    languages: list[str] = Field(default_factory=list)

    @field_validator("skills", "languages", mode="before")
    @classmethod
    def normalize_skills_and_languages(cls, value):
        return normalize_string_list(value)
