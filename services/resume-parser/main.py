import base64
import hashlib
import io
import os
import shutil
import statistics
import subprocess
import tempfile
import zipfile
from pathlib import Path
from typing import Any

import fitz
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

MAX_UPLOAD_BYTES = 5 * 1024 * 1024
MAX_PREVIEW_PDF_BYTES = 20 * 1024 * 1024
MAX_DOCX_UNPACKED_BYTES = 50 * 1024 * 1024
MAX_IMAGE_RESOURCE_BYTES = 20 * 1024 * 1024
MAX_ELEMENTS = 20_000
MAX_PAGES = 20
ALLOWED_FORMATS = {"pdf", "docx"}


class DocumentParseError(Exception):
    def __init__(self, message: str, status_code: int = 422):
        super().__init__(message)
        self.status_code = status_code


def _bounds(rect: fitz.Rect | tuple[float, float, float, float]) -> dict[str, float]:
    value = fitz.Rect(rect)
    return {
        "x": float(value.x0),
        "y": float(value.y0),
        "width": float(value.width),
        "height": float(value.height),
    }


def _hex_color(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, int):
        red, green, blue = (value >> 16) & 255, (value >> 8) & 255, value & 255
    else:
        components = list(value)
        if len(components) < 3:
            return None
        red, green, blue = (round(float(channel) * 255) for channel in components[:3])
    return f"#{red:02X}{green:02X}{blue:02X}"


def _span_run(span: dict[str, Any]) -> dict[str, Any]:
    font = str(span.get("font", "sans-serif"))
    flags = int(span.get("flags", 0))
    return {
        "text": str(span.get("text", "")),
        "bounds": _bounds(span["bbox"]),
        "fontFamily": font,
        "fontSize": float(span.get("size", 0)),
        "fontWeight": 700 if "bold" in font.lower() or flags & 16 else 400,
        "italic": "italic" in font.lower() or bool(flags & 2),
        "color": _hex_color(span.get("color")) or "#000000",
    }


def _text_block(block: dict[str, Any], element_id: str, page_width: float) -> dict[str, Any] | None:
    lines = block.get("lines", [])
    spans = [span for line in lines for span in line.get("spans", []) if span.get("text", "").strip()]
    if not spans:
        return None

    runs = [_span_run(span) for span in spans]
    line_rects = [fitz.Rect(line["bbox"]) for line in lines if line.get("spans")]
    x0 = min(rect.x0 for rect in line_rects)
    x1 = max(rect.x1 for rect in line_rects)
    y0 = min(rect.y0 for rect in line_rects)
    y1 = max(rect.y1 for rect in line_rects)
    center_offset = abs(((x0 + x1) / 2) - (page_width / 2))
    alignment = "center" if center_offset < page_width * 0.08 else "left"
    if alignment == "left" and x1 > page_width * 0.8 and x0 > page_width * 0.4:
        alignment = "right"

    line_positions = sorted(
        {round(float(line["bbox"][1]), 2) for line in lines if line.get("spans")}
    )
    gaps = [right - left for left, right in zip(line_positions, line_positions[1:]) if right > left]
    line_spacing = float(statistics.median(gaps)) if gaps else float(spans[0].get("size", 0))
    font = str(spans[0].get("font", "sans-serif"))
    flags = int(spans[0].get("flags", 0))

    return {
        "type": "text",
        "id": element_id,
        "bounds": _bounds((x0, y0, x1, y1)),
        "text": "\n".join(
            "".join(str(span.get("text", "")) for span in line.get("spans", []))
            for line in lines
        ).strip(),
        "fontFamily": font,
        "fontSize": float(spans[0].get("size", 0)),
        "fontWeight": 700 if "bold" in font.lower() or flags & 16 else 400,
        "color": _hex_color(spans[0].get("color")) or "#000000",
        "alignment": alignment,
        "lineSpacing": line_spacing,
        "runs": runs,
    }


def _drawing_path(items: list[tuple[Any, ...]]) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for item in items:
        operation = item[0]
        if operation == "l":
            points = [{"x": float(point.x), "y": float(point.y)} for point in item[1:3]]
            command = "line"
        elif operation == "re":
            rect = fitz.Rect(item[1])
            points = [
                {"x": float(rect.x0), "y": float(rect.y0)},
                {"x": float(rect.x1), "y": float(rect.y1)},
            ]
            command = "rect"
        elif operation == "qu":
            quad = item[1]
            points = [
                {"x": float(point.x), "y": float(point.y)}
                for point in (quad.ul, quad.ur, quad.lr, quad.ll)
            ]
            command = "quad"
        elif operation == "c":
            points = [{"x": float(point.x), "y": float(point.y)} for point in item[1:5]]
            command = "curve"
        else:
            continue
        result.append({"command": command, "points": points})
    return result


def _parse_pdf(pdf_bytes: bytes, source_format: str) -> dict[str, Any]:
    try:
        document = fitz.open(stream=pdf_bytes, filetype="pdf")
    except (fitz.FileDataError, fitz.EmptyFileError, ValueError) as error:
        raise DocumentParseError("This file is not a valid PDF.") from error

    with document:
        if document.needs_pass:
            raise DocumentParseError("Password-protected PDFs are not supported.")
        if document.page_count == 0:
            raise DocumentParseError("This document has no pages.")
        if document.page_count > MAX_PAGES:
            raise DocumentParseError(f"Choose a resume with {MAX_PAGES} pages or fewer.")
        pages: list[dict[str, Any]] = []
        resources: dict[str, str] = {}
        resource_bytes = 0
        element_count = 0
        found_text = False

        for page_number, page in enumerate(document, start=1):
            page_dict = page.get_text("dict")
            elements: list[dict[str, Any]] = []
            for block_index, block in enumerate(page_dict.get("blocks", [])):
                block_id = f"p{page_number}-b{block_index}"
                if block.get("type") == 0:
                    text = _text_block(block, block_id, float(page.rect.width))
                    if text:
                        found_text = True
                        elements.append(text)
                elif block.get("type") == 1:
                    image_bytes = block.get("image", b"")
                    if not image_bytes:
                        continue
                    resource_id = hashlib.sha256(image_bytes).hexdigest()
                    extension = str(block.get("ext", "png")).lower()
                    if resource_id not in resources:
                        resource_bytes += len(image_bytes)
                        if resource_bytes > MAX_IMAGE_RESOURCE_BYTES:
                            raise DocumentParseError(
                                "The extracted images are too large to preview safely.",
                                status_code=413,
                            )
                        resources[resource_id] = (
                            f"data:image/{extension};base64,"
                            f"{base64.b64encode(image_bytes).decode('ascii')}"
                        )
                    elements.append(
                        {
                            "type": "image",
                            "id": block_id,
                            "bounds": _bounds(block["bbox"]),
                            "resourceId": resource_id,
                            "alt": "",
                        }
                    )

            for drawing_index, drawing in enumerate(page.get_drawings()):
                path = _drawing_path(drawing.get("items", []))
                if path:
                    elements.append(
                        {
                            "type": "shape",
                            "id": f"p{page_number}-s{drawing_index}",
                            "bounds": _bounds(drawing["rect"]),
                            "path": path,
                            "fill": _hex_color(drawing.get("fill")),
                            "stroke": _hex_color(drawing.get("color")),
                            "strokeWidth": float(drawing.get("width") or 0),
                        }
                    )

            for link_index, link in enumerate(page.get_links()):
                target = str(link.get("uri") or "")
                if not target and link.get("page") is not None:
                    target = f"page:{int(link['page']) + 1}"
                if target:
                    elements.append(
                        {
                            "type": "link",
                            "id": f"p{page_number}-l{link_index}",
                            "bounds": _bounds(link["from"]),
                            "target": target,
                        }
                    )

            pages.append(
                {
                    "pageNumber": page_number,
                    "width": float(page.rect.width),
                    "height": float(page.rect.height),
                    "elements": elements,
                }
            )
            element_count += len(elements)
            if element_count > MAX_ELEMENTS:
                raise DocumentParseError("This resume has too many page elements to parse.")

        if not found_text:
            raise DocumentParseError(
                "This resume contains no selectable text. Scanned PDFs are not supported yet."
            )
        return {
            "version": 1,
            "sourceFormat": source_format,
            "pages": pages,
            "resources": resources,
        }


def _convert_docx_to_pdf(content: bytes) -> bytes:
    office_binary = os.environ.get("LIBREOFFICE_BIN", "soffice")
    if not shutil.which(office_binary):
        raise DocumentParseError(
            "DOCX conversion is unavailable. Run the resume parser with its Docker image.",
            status_code=503,
        )

    with tempfile.TemporaryDirectory(prefix="vizify-resume-") as directory:
        source_path = Path(directory) / "resume.docx"
        source_path.write_bytes(content)
        try:
            completed = subprocess.run(
                [
                    office_binary,
                    f"-env:UserInstallation={(Path(directory) / 'lo-profile').as_uri()}",
                    "--headless",
                    "--convert-to",
                    "pdf",
                    "--outdir",
                    directory,
                    str(source_path),
                ],
                capture_output=True,
                check=False,
                timeout=45,
            )
        except subprocess.TimeoutExpired as error:
            raise DocumentParseError("DOCX conversion timed out.", status_code=503) from error
        if completed.returncode != 0:
            raise DocumentParseError("LibreOffice could not convert this DOCX file.")
        pdf_path = Path(directory) / "resume.pdf"
        if not pdf_path.is_file():
            raise DocumentParseError("LibreOffice did not produce a PDF preview.")
        return pdf_path.read_bytes()


def parse_upload(filename: str, content: bytes, content_type: str = "") -> dict[str, Any]:
    if len(content) > MAX_UPLOAD_BYTES:
        raise DocumentParseError("Choose a resume file that is 5 MB or smaller.", status_code=413)
    safe_name = filename.replace("\\", "/").rsplit("/", 1)[-1]
    source_format = Path(safe_name).suffix.lower().lstrip(".")
    if source_format not in ALLOWED_FORMATS:
        source_format = {
            "application/pdf": "pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
        }.get(content_type, "")
    if source_format not in ALLOWED_FORMATS:
        raise DocumentParseError("Choose a PDF or DOCX resume.", status_code=415)

    if source_format == "pdf":
        if b"%PDF-" not in content[:1024]:
            raise DocumentParseError("This file is not a valid PDF.", status_code=415)
        preview_pdf = content
    else:
        try:
            with zipfile.ZipFile(io.BytesIO(content)) as archive:
                names = archive.namelist()
                if "[Content_Types].xml" not in names or "word/document.xml" not in names:
                    raise DocumentParseError("This file is not a valid DOCX document.", status_code=415)
                if sum(info.file_size for info in archive.infolist()) > MAX_DOCX_UNPACKED_BYTES:
                    raise DocumentParseError(
                        "The DOCX expands beyond the supported size limit.", status_code=413
                    )
        except (zipfile.BadZipFile, OSError) as error:
            raise DocumentParseError("This file is not a valid DOCX document.", status_code=415) from error
        preview_pdf = _convert_docx_to_pdf(content)
        if len(preview_pdf) > MAX_PREVIEW_PDF_BYTES:
            raise DocumentParseError("The converted PDF preview is too large.", status_code=413)

    model = _parse_pdf(preview_pdf, source_format)
    return {
        "document": model,
        "previewPdfBase64": (
            base64.b64encode(preview_pdf).decode("ascii") if source_format == "docx" else None
        ),
    }


app = FastAPI(title="Vizify Resume Parser", version="1.0.0")
origins = [
    origin.strip()
    for origin in os.environ.get(
        "ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000"
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["GET", "POST"],
    allow_headers=["content-type"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/parse")
async def parse_resume(file: UploadFile = File(...)) -> dict[str, Any]:
    content = await file.read(MAX_UPLOAD_BYTES + 1)
    try:
        return await run_in_threadpool(
            parse_upload, file.filename or "", content, file.content_type or ""
        )
    except DocumentParseError as error:
        raise HTTPException(status_code=error.status_code, detail=str(error)) from error
