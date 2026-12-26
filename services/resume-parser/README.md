# Resume parser service

The service converts DOCX uploads to PDF with LibreOffice and extracts versioned, positioned
elements with PyMuPDF. The Next.js app renders the returned PDF preview directly, so the original
page layout is not reflowed into a Vizify theme.

## Run locally

From the repository root:

```bash
docker build -t vizify-resume-parser services/resume-parser
docker run --rm -p 8000:8000 -e ALLOWED_ORIGINS=http://localhost:3000 vizify-resume-parser
```

The development app uses `http://localhost:8000` unless
`NEXT_PUBLIC_RESUME_PARSER_URL` is configured. For a deployed app, set that variable to the
HTTPS URL of a deployed parser service and set `ALLOWED_ORIGINS` on the service to the app origin.

`POST /parse` accepts one PDF or DOCX file up to 5 MiB and returns a version-1 document model.
DOCX responses also include a base64-encoded PDF conversion for preview. The browser uses PDF.js
to extract exact text and renders the original PDF page without modifying its appearance. Scanned
PDFs are reported as unsupported; the service does not store uploads or perform OCR.

Do not expose the service publicly without HTTPS, request rate limits, and an origin allowlist.
