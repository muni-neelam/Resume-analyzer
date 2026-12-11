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
    Table,
    TableStyle,
)

TEMPLATE_THEMES = {
    "modern": {
        "primary": "#2563EB",
        "secondary": "#1E40AF",
        "muted": "#555555",
        "divider": "#D1D5DB",
        "font": "Helvetica",
        "bold_font": "Helvetica-Bold",
        "center_header": True,
        "header_bg": None,
        "header_text": "#2563EB",
        "header_subtext": "#555555",
        "show_rules": True,
        "right_align_dates": False,
    },
    "classic": {
        "primary": "#222222",
        "secondary": "#111111",
        "muted": "#555555",
        "divider": "#9CA3AF",
        "font": "Helvetica",
        "bold_font": "Helvetica-Bold",
        "center_header": False,
        "header_bg": None,
        "header_text": "#222222",
        "header_subtext": "#555555",
        "show_rules": False,
        "right_align_dates": False,
    },
    "executive": {
        "primary": "#0F172A",
        "secondary": "#B45309",
        "muted": "#475569",
        "divider": "#D97706",
        "font": "Helvetica",
        "bold_font": "Helvetica-Bold",
        "center_header": False,
        "header_bg": "#0F172A",
        "header_text": "#FFFFFF",
        "header_subtext": "#CBD5E1",
        "show_rules": True,
        "right_align_dates": True,
    },
    "minimalist": {
        "primary": "#0F766E",
        "secondary": "#1E293B",
        "muted": "#64748B",
        "divider": "#CCFBF1",
        "font": "Times-Roman",
        "bold_font": "Times-Bold",
        "center_header": False,
        "header_bg": None,
        "header_text": "#0F172A",
        "header_subtext": "#64748B",
        "show_rules": True,
        "right_align_dates": True,
    },
    "creative": {
        "primary": "#4F46E5",
        "secondary": "#4338CA",
        "muted": "#475569",
        "divider": "#C7D2FE",
        "font": "Helvetica",
        "bold_font": "Helvetica-Bold",
        "center_header": False,
        "header_bg": "#EEF2FF",
        "header_text": "#312E81",
        "header_subtext": "#4338CA",
        "show_rules": True,
        "right_align_dates": True,
    },
}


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

        if template not in TEMPLATE_THEMES:
            raise ValueError("Unsupported resume template")

        theme = TEMPLATE_THEMES[template]

        buffer = BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=18 * mm,
            leftMargin=18 * mm,
            topMargin=16 * mm,
            bottomMargin=16 * mm,
            title="Professional Resume",
            author="Resume Analyzer",
        )

        styles = getSampleStyleSheet()

        heading_color = colors.HexColor(theme["primary"])
        accent_color = colors.HexColor(theme["secondary"])
        muted_color = colors.HexColor(theme["muted"])
        divider_color = colors.HexColor(theme["divider"])
        base_font = theme["font"]
        bold_font = theme["bold_font"]
        header_align = TA_CENTER if theme["center_header"] else TA_LEFT

        name_style = ParagraphStyle(
            "CandidateName",
            parent=styles["Title"],
            fontName=bold_font,
            fontSize=23 if template in {"modern", "executive"} else 21,
            leading=28,
            alignment=header_align,
            textColor=colors.HexColor(theme["header_text"]),
            spaceAfter=4,
        )

        contact_style = ParagraphStyle(
            "Contact",
            parent=styles["Normal"],
            fontName=base_font,
            fontSize=9,
            leading=14,
            alignment=header_align,
            textColor=colors.HexColor(theme["header_subtext"]),
        )

        section_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Heading2"],
            fontName=bold_font,
            fontSize=11.5,
            leading=16,
            textColor=heading_color,
            spaceBefore=12,
            spaceAfter=4,
        )

        body_style = ParagraphStyle(
            "ResumeBody",
            parent=styles["BodyText"],
            fontName=base_font,
            fontSize=9.5,
            leading=14,
            textColor=colors.HexColor("#1F2937"),
            spaceAfter=4,
        )

        muted_body_style = ParagraphStyle(
            "MutedBody",
            parent=body_style,
            fontSize=9,
            textColor=muted_color,
        )

        date_right_style = ParagraphStyle(
            "DateRight",
            parent=muted_body_style,
            alignment=2,  # TA_RIGHT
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
            fontName=bold_font,
            fontSize=10,
            textColor=colors.HexColor("#111827"),
            spaceBefore=4,
            spaceAfter=2,
        )

        story = []

        personal = resume_data.get("personal_information") or {}

        name = personal.get("name") or "Candidate Name"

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

        if theme["header_bg"]:
            header_rows = [[Paragraph(escape(str(name)), name_style)]]
            if contact:
                header_rows.append([Paragraph(contact, contact_style)])

            header_table = Table(
                header_rows,
                colWidths=[document.width],
            )
            header_styles = [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor(theme["header_bg"])),
                ("LEFTPADDING", (0, 0), (-1, -1), 14),
                ("RIGHTPADDING", (0, 0), (-1, -1), 14),
                ("TOPPADDING", (0, 0), (-1, 0), 14),
                ("BOTTOMPADDING", (0, -1), (-1, -1), 12),
            ]
            if template == "executive":
                header_styles.append(("LINEBELOW", (0, -1), (-1, -1), 2.5, accent_color))
            elif template == "creative":
                header_styles.append(("LINEBEFORE", (0, 0), (0, -1), 4, heading_color))

            header_table.setStyle(TableStyle(header_styles))
            story.append(header_table)
            story.append(Spacer(1, 10))
        else:
            story.append(Paragraph(escape(str(name)), name_style))
            if contact:
                story.append(Paragraph(contact, contact_style))
            story.append(Spacer(1, 8))
            if theme["show_rules"]:
                story.append(
                    HRFlowable(
                        width="100%",
                        thickness=1.5 if template == "minimalist" else 1.2,
                        color=heading_color,
                        spaceAfter=5
                    )
                )

        def add_section(title: str):
            story.append(Paragraph(escape(title.upper()), section_style))

            if theme["show_rules"]:
                story.append(
                    HRFlowable(
                        width="100%",
                        thickness=0.8 if template == "executive" else 0.6,
                        color=divider_color,
                        spaceAfter=6
                    )
                )

        def add_heading_with_dates(heading_text: str, dates_text: str, target: list):
            if theme["right_align_dates"] and heading_text and dates_text:
                row_table = Table(
                    [[
                        Paragraph(heading_text, subheading_style),
                        Paragraph(dates_text, date_right_style),
                    ]],
                    colWidths=[document.width * 0.72, document.width * 0.28],
                )
                row_table.setStyle(
                    TableStyle([
                        ("LEFTPADDING", (0, 0), (-1, -1), 0),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                        ("TOPPADDING", (0, 0), (-1, -1), 2),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ])
                )
                target.append(row_table)
            else:
                if heading_text:
                    target.append(Paragraph(heading_text, subheading_style))
                if dates_text:
                    target.append(Paragraph(dates_text, muted_body_style))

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

                add_heading_with_dates(heading, dates, block)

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

                years = " - ".join(
                    escape(str(value))
                    for value in [
                        item.get("start_year"),
                        item.get("end_year")
                    ]
                    if value
                )

                edu_block = []
                add_heading_with_dates(degree, years, edu_block)
                for el in edu_block:
                    story.append(el)

                if item.get("institution"):
                    story.append(
                        Paragraph(
                            escape(str(item["institution"])),
                            muted_body_style
                        )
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
