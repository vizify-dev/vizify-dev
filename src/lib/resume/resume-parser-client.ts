import {
  resumeDocumentSchema,
  type ParsedResumeUpload,
  type ResumeDocument,
} from "./resume-document";
import { applyPdfJsTextLayout } from "./pdf-text-layout";

export const MAX_RESUME_UPLOAD_BYTES = 5 * 1024 * 1024;
const PARSER_REQUEST_TIMEOUT_MS = 60_000;

export function isResumeDocumentFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    /\.pdf$/i.test(file.name) ||
    /\.docx$/i.test(file.name)
  );
}

export function createResumePreviewFile(sourceFile: File, parsed: ParsedResumeUpload): File {
  if (parsed.document.sourceFormat === "pdf") return sourceFile;
  if (!parsed.previewPdfBase64) {
    throw new Error("The parser did not return a PDF preview for this DOCX file.");
  }

  const binary = atob(parsed.previewPdfBase64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  const filename = sourceFile.name.replace(/\.docx$/i, ".pdf");
  return new File([bytes], filename, { type: "application/pdf" });
}

async function extractEditableText(file: Blob, document: ResumeDocument): Promise<ResumeDocument> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await loadingTask.promise;
    try {
      return await applyPdfJsTextLayout(pdf, document);
    } finally {
      await pdf.destroy();
    }
  } catch (error) {
    await loadingTask.destroy();
    throw error;
  }
}

export async function parseResumeUpload(
  file: File,
  options: { extractEditableText?: boolean } = {},
): Promise<ParsedResumeUpload> {
  if (!isResumeDocumentFile(file)) {
    throw new Error("Choose a PDF or DOCX resume.");
  }
  if (file.size > MAX_RESUME_UPLOAD_BYTES) {
    throw new Error("Choose a resume file that is 5 MB or smaller.");
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_RESUME_PARSER_URL?.trim() ||
    (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");
  if (!baseUrl) {
    throw new Error("The resume parser service is not configured for this deployment.");
  }

  const form = new FormData();
  form.append("file", file);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), PARSER_REQUEST_TIMEOUT_MS);
  let response: Response;
  let payload: unknown;
  try {
    response = await fetch(`${baseUrl.replace(/\/+$/, "")}/parse`, {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
    payload = await response.json().catch(() => null);
  } catch {
    if (controller.signal.aborted) {
      throw new Error("Resume parsing timed out. Try a smaller file or upload it again.");
    }
    throw new Error("Could not reach the resume parser service. Make sure it is running.");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "detail" in payload &&
      typeof payload.detail === "string"
        ? payload.detail
        : "The resume parser could not process this file.";
    throw new Error(message);
  }

  if (typeof payload !== "object" || payload === null || !("document" in payload)) {
    throw new Error("The resume parser returned an invalid document.");
  }
  const parsedDocument = resumeDocumentSchema.safeParse(payload.document);
  if (!parsedDocument.success) {
    throw new Error("The resume parser returned an unsupported document structure.");
  }
  const previewPdfBase64 =
    "previewPdfBase64" in payload &&
    (typeof payload.previewPdfBase64 === "string" || payload.previewPdfBase64 === null)
      ? payload.previewPdfBase64
      : null;

  const parsed = { document: parsedDocument.data, previewPdfBase64 } satisfies ParsedResumeUpload;
  if (options.extractEditableText === false) return parsed;
  const previewFile = createResumePreviewFile(file, parsed);
  const document = await extractEditableText(previewFile, parsed.document);
  return { ...parsed, document };
}

export type ImportedOriginalResumeDocument = {
  sourceFile: File;
  previewFile: File;
  document: ResumeDocument;
};
