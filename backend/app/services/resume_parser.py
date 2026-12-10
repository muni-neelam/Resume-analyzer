import pymupdf

from io import BytesIO
from docx import Document


class ResumeParsingError(Exception):
    pass

# pdf file extraction
def extract_pdf_text(file_bytes: bytes):

    try:
        pdf = pymupdf.open(
            stream=file_bytes,
            filetype="pdf"
        )

        try:
            if pdf.needs_pass:
                raise ResumeParsingError(
                    "Password-protected PDFs are not supported."
                )

            page_count = len(pdf)

            extracted_pages = []

            for page_number, page in enumerate(pdf):

                page_text = page.get_text(
                    "text",
                    sort=True
                )

                if page_text.strip():
                    extracted_pages.append(
                        f"--- Page {page_number + 1} ---\n{page_text}"
                    )

            extracted_text = "\n\n".join(extracted_pages)

            return {
                "text": extracted_text.strip(),
                "page_count": page_count
            }

        finally:
            pdf.close()

    except ResumeParsingError:
        raise

    except Exception as e:
        raise ResumeParsingError(
            f"Unable to process PDF: {str(e)}"
        )

# Docx file extraction
def extract_docx_text(file_bytes: bytes):

    try:
        document = Document(BytesIO(file_bytes))

        extracted_content = []

        # Extract paragraphs
        for paragraph in document.paragraphs:

            text = paragraph.text.strip()

            if text:
                extracted_content.append(text)

        # Extract tables
        for table in document.tables:

            for row in table.rows:

                row_data = [
                    cell.text.strip()
                    for cell in row.cells
                ]

                if any(row_data):
                    extracted_content.append(
                        " | ".join(row_data)
                    )

        extracted_text = "\n".join(extracted_content)

        return {
            "text": extracted_text.strip(),
            "page_count": None
        }

    except Exception as e:

        raise ResumeParsingError(
            f"Unable to process DOCX: {str(e)}"
        )