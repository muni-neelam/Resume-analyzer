import re

def calculate_resume_score(resume: dict) -> dict:
    """
    Calculates a deterministic resume completeness score.

    Maximum score: 100
    """

    personal = resume.get("personal_information") or {}
    summary = resume.get("professional_summary") or ""
    skills = resume.get("skills") or []
    experience = resume.get("experience") or []
    education = resume.get("education") or []
    projects = resume.get("projects") or []
    certifications = resume.get("certifications") or []
    languages = resume.get("languages") or []

    scores = []

    def add_score(name, score, maximum, feedback):
        scores.append({
            "section": name,
            "score": score,
            "max_score": maximum,
            "feedback": feedback
        })

    # 1. Contact information: 10 points
    contact_score = 0

    if personal.get("name"):
        contact_score += 2
    if personal.get("email"):
        contact_score += 3
    if personal.get("phone"):
        contact_score += 3
    if personal.get("location"):
        contact_score += 2

    add_score(
        "Contact Information",
        contact_score,
        10,
        "Ensure your name and professional contact details are present."
        if contact_score < 10
        else "Contact information is complete."
    )

    # 2. Professional summary: 15 points
    summary_score = 0
    summary_words = len(summary.split())

    if summary.strip():
        summary_score += 10

        if 30 <= summary_words <= 100:
            summary_score += 5

    add_score(
        "Professional Summary",
        summary_score,
        15,
        "Add a concise professional summary of approximately 30–100 words."
        if summary_score < 15
        else "Professional summary is present and has a suitable length."
    )

    # 3. Skills: 15 points
    skill_count = len(set(skills))
    skills_score = 0

    if skill_count >= 5:
        skills_score += 8
    elif skill_count > 0:
        skills_score += 4

    if skill_count >= 10:
        skills_score += 4

    if skill_count >= 15:
        skills_score += 3

    add_score(
        "Skills",
        skills_score,
        15,
        "Include relevant technical and professional skills."
        if skills_score < 15
        else "Good number of skills listed."
    )

    # 4. Work experience: 25 points
    experience_score = 0

    if experience:
        experience_score += 10

        descriptions = [
            description
            for item in experience
            for description in item.get("description", [])
        ]

        technologies = [
            tech
            for item in experience
            for tech in item.get("technologies", [])
        ]

        if descriptions:
            experience_score += 5

        if technologies:
            experience_score += 5

        # Check for measurable achievements.
        impact_pattern = re.compile(
            r"\d+%|\d+\s*(users|customers|projects|hours|days|years)",
            re.IGNORECASE
        )

        if any(impact_pattern.search(text) for text in descriptions):
            experience_score += 5

    add_score(
        "Work Experience",
        experience_score,
        25,
        "Add detailed responsibilities, technologies and measurable achievements."
        if experience_score < 25
        else "Work experience contains useful details."
    )

    # 5. Education: 10 points
    education_score = 0

    if education:
        if any(item.get("degree") for item in education):
            education_score += 5

        if any(item.get("institution") for item in education):
            education_score += 5

    add_score(
        "Education",
        education_score,
        10,
        "Include your degree and institution."
        if education_score < 10
        else "Education information is complete."
    )

    # 6. Projects: 10 points
    projects_score = 0

    if projects:
        projects_score += 5

        if any(item.get("description") for item in projects):
            projects_score += 3

        if any(item.get("technologies") for item in projects):
            projects_score += 2

    add_score(
        "Projects",
        projects_score,
        10,
        "Add projects with descriptions and technologies."
        if projects_score < 10
        else "Projects are documented with useful details."
    )

    # 7. Certifications: 5 points
    certifications_score = 5 if certifications else 0

    add_score(
        "Certifications",
        certifications_score,
        5,
        "Consider adding relevant certifications if you have them."
        if not certifications
        else "Certifications are listed."
    )

    # 8. Languages: 5 points
    languages_score = 5 if languages else 0

    add_score(
        "Languages",
        languages_score,
        5,
        "Add languages if they are relevant to your profile."
        if not languages
        else "Languages are listed."
    )

    overall_score = sum(item["score"] for item in scores)

    if overall_score >= 85:
        rating = "Excellent"
    elif overall_score >= 70:
        rating = "Good"
    elif overall_score >= 50:
        rating = "Needs Improvement"
    else:
        rating = "Poor"

    return {
        "overall_score": overall_score,
        "rating": rating,
        "score_breakdown": scores
    }