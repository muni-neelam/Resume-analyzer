from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    HRFlowable,
    KeepTogether,
)


class ResumePDFService:

    def apply_saved_improvements(
        self,
        resume_data: dict,
        improvements: list[dict]
    ) -> dict:
        """
        Apply a saved improvement only when its original content
        exactly matches the corresponding extracted resume content.
        """
        data = dict(resume_data)

        personal = dict(data.get("personal_information") or {})
        data["personal_information"] = personal

        for improvement in reversed(improvements):
            section = improvement.get("section")
            original = (improvement.get("original_content") or "").strip()
            improved = (improvement.get("improved_content") or "").strip()

            if not original or not improved:
                continue

            if section == "professional_summary":
                current = (data.get("professional_summary") or "").strip()

                if current == original:
                    data["professional_summary"] = improved

            elif section == "experience":
                for experience in data.get("experience", []):
                    descriptions = experience.get("description") or []

                    if isinstance(descriptions, str):
                        descriptions = [descriptions]

                    current = "\n".join(descriptions).strip()

                    if current == original:
                        experience["description"] = [improved]
                        break

            elif section == "projects":
                for project in data.get("projects", []):
                    current = (project.get("description") or "").strip()

                    if current == original:
                        project["description"] = improved
                        break

        return data

    def generate_pdf(
        self,
        resume_data: dict,
        template: str = "modern"
    ) -> BytesIO:

        if template not in {"modern", "classic"}:
            raise ValueError("Unsupported resume template")

        buffer = BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=18 * mm,
            leftMargin=18 * mm,
            topMargin=18 * mm,
            bottomMargin=18 * mm,
            title="Professional Resume",
            author="Resume Analyzer",
        )

        styles = getSampleStyleSheet()

        modern = template == "modern"

        heading_color = (
            colors.HexColor("#2563EB")
            if modern
            else colors.HexColor("#222222")
        )

        name_style = ParagraphStyle(
            "CandidateName",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=23 if modern else 21,
            leading=28,
            alignment=TA_CENTER if modern else TA_LEFT,
            textColor=heading_color,
            spaceAfter=5,
        )

        contact_style = ParagraphStyle(
            "Contact",
            parent=styles["Normal"],
            fontSize=9,
            leading=14,
            alignment=TA_CENTER if modern else TA_LEFT,
            textColor=colors.HexColor("#555555"),
        )

        section_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=16,
            textColor=heading_color,
            spaceBefore=12,
            spaceAfter=5,
        )

        body_style = ParagraphStyle(
            "ResumeBody",
            parent=styles["BodyText"],
            fontSize=9.5,
            leading=14,
            spaceAfter=4,
        )

        bullet_style = ParagraphStyle(
            "ResumeBullet",
            parent=body_style,
            leftIndent=12,
            firstLineIndent=-8,
            bulletIndent=0,
            spaceAfter=3,
        )

        subheading_style = ParagraphStyle(
            "Subheading",
            parent=body_style,
            fontName="Helvetica-Bold",
            fontSize=10,
            spaceBefore=4,
            spaceAfter=2,
        )

        story = []

        personal = resume_data.get("personal_information") or {}

        name = personal.get("name") or "Candidate Name"

        story.append(Paragraph(escape(str(name)), name_style))

        contact_fields = [
            personal.get("email"),
            personal.get("phone"),
            personal.get("location"),
            personal.get("linkedin"),
            personal.get("github"),
            personal.get("portfolio"),
        ]

        contact = " | ".join(
            escape(str(value))
            for value in contact_fields
            if value
        )

        if contact:
            story.append(Paragraph(contact, contact_style))

        story.append(Spacer(1, 8))

        if modern:
            story.append(
                HRFlowable(
                    width="100%",
                    thickness=1.2,
                    color=heading_color,
                    spaceAfter=5
                )
            )

        def add_section(title: str):
            story.append(Paragraph(escape(title.upper()), section_style))

            if modern:
                story.append(
                    HRFlowable(
                        width="100%",
                        thickness=0.5,
                        color=colors.HexColor("#D1D5DB"),
                        spaceAfter=6
                    )
                )

        def add_bullet(text: str):
            if text:
                story.append(
                    Paragraph(
                        "&#8226; " + escape(str(text)),
                        bullet_style
                    )
                )

        # Professional summary
        summary = resume_data.get("professional_summary")

        if summary:
            add_section("Professional Summary")
            story.append(Paragraph(escape(str(summary)), body_style))

        # Skills
        skills = resume_data.get("skills") or []

        if skills:
            add_section("Technical Skills")
            story.append(
                Paragraph(
                    escape(" • ".join(str(skill) for skill in skills)),
                    body_style
                )
            )

        # Work experience
        experiences = resume_data.get("experience") or []

        if experiences:
            add_section("Work Experience")

            for item in experiences:
                company = item.get("company") or ""
                role = item.get("role") or ""

                heading = " - ".join(
                    escape(str(value))
                    for value in [role, company]
                    if value
                )

                dates = " - ".join(
                    escape(str(value))
                    for value in [
                        item.get("start_date"),
                        item.get("end_date")
                    ]
                    if value
                )

                block = []

                if heading:
                    block.append(
                        Paragraph(heading, subheading_style)
                    )

                if dates:
                    block.append(
                        Paragraph(dates, body_style)
                    )

                descriptions = item.get("description") or []

                if isinstance(descriptions, str):
                    descriptions = [descriptions]

                for description in descriptions:
                    if description:
                        block.append(
                            Paragraph(
                                "&#8226; " + escape(str(description)),
                                bullet_style
                            )
                        )

                technologies = item.get("technologies") or []

                if technologies:
                    block.append(
                        Paragraph(
                            "<b>Technologies:</b> "
                            + escape(", ".join(map(str, technologies))),
                            body_style
                        )
                    )

                story.append(KeepTogether(block))
                story.append(Spacer(1, 5))

        # Projects
        projects = resume_data.get("projects") or []

        if projects:
            add_section("Projects")

            for project in projects:
                block = []

                if project.get("name"):
                    block.append(
                        Paragraph(
                            escape(str(project["name"])),
                            subheading_style
                        )
                    )

                if project.get("description"):
                    block.append(
                        Paragraph(
                            escape(str(project["description"])),
                            body_style
                        )
                    )

                technologies = project.get("technologies") or []

                if technologies:
                    block.append(
                        Paragraph(
                            "<b>Technologies:</b> "
                            + escape(", ".join(map(str, technologies))),
                            body_style
                        )
                    )

                story.append(KeepTogether(block))
                story.append(Spacer(1, 4))

        # Education
        education = resume_data.get("education") or []

        if education:
            add_section("Education")

            for item in education:
                degree = " - ".join(
                    escape(str(value))
                    for value in [
                        item.get("degree"),
                        item.get("specialization")
                    ]
                    if value
                )

                if degree:
                    story.append(
                        Paragraph(degree, subheading_style)
                    )

                if item.get("institution"):
                    story.append(
                        Paragraph(
                            escape(str(item["institution"])),
                            body_style
                        )
                    )

                years = " - ".join(
                    escape(str(value))
                    for value in [
                        item.get("start_year"),
                        item.get("end_year")
                    ]
                    if value
                )

                if years:
                    story.append(
                        Paragraph(years, body_style)
                    )

        # Certifications
        certifications = resume_data.get("certifications") or []

        if certifications:
            add_section("Certifications")

            for item in certifications:
                if isinstance(item, str):
                    add_bullet(item)
                    continue

                certification_name = item.get("name") or ""

                details = " - ".join(
                    str(value)
                    for value in [
                        item.get("issuer"),
                        item.get("year")
                    ]
                    if value
                )

                text = " - ".join(
                    value for value in [
                        certification_name,
                        details
                    ] if value
                )

                add_bullet(text)

        # Languages
        languages = resume_data.get("languages") or []

        if languages:
            add_section("Languages")
            story.append(
                Paragraph(
                    escape(", ".join(map(str, languages))),
                    body_style
                )
            )

        document.build(story)

        buffer.seek(0)

        return buffer


resume_pdf_service = ResumePDFService()
