import { toCsv } from "@/lib/csv-serialize";
import {
  createResumePreviewFile,
  isResumeDocumentFile,
  parseResumeUpload,
} from "./resume-parser-client";
import type { ImportedOriginalResumeDocument } from "./resume-parser-client";

export async function importResumeFile(
  file: File,
  options: {
    includeOriginalDocument?: boolean;
    onProgress?: (stage: string) => void;
  } = {},
): Promise<{
  csv: string;
  themeId: "resume-plain" | "resume-ledger";
  originalPdf?: File;
  originalDocument?: ImportedOriginalResumeDocument;
  originalDocumentReady?: Promise<ImportedOriginalResumeDocument | null>;
}> {
  if (isResumeDocumentFile(file)) {
    const { importPdfResumeWithLayout } = await import("@/lib/resume/import-pdf");
    const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (isPdf) {
      options.onProgress?.("Reading PDF text…");
      const imported = await importPdfResumeWithLayout(file);
      if (options.includeOriginalDocument === false) return imported;

      const originalDocumentReady = parseResumeUpload(file, { extractEditableText: false })
        .then((parsed) => ({
          sourceFile: file,
          previewFile: createResumePreviewFile(file, parsed),
          document: parsed.document,
        }))
        .catch(() => null);

      return { ...imported, originalPdf: file, originalDocumentReady };
    }

    options.onProgress?.("Converting DOCX…");
    const parsed = await parseResumeUpload(file, {
      extractEditableText: false,
    });
    const previewFile = createResumePreviewFile(file, parsed);
    options.onProgress?.("Reading resume text…");
    const imported = await importPdfResumeWithLayout(previewFile);
    if (options.includeOriginalDocument === false) return imported;
    return {
      ...imported,
      originalDocument: { sourceFile: file, previewFile, document: parsed.document },
    };
  }
  if (
    file.type === "text/plain" ||
    file.type === "text/markdown" ||
    /\.(txt|md)$/i.test(file.name)
  ) {
    const text = (await file.text()).trim();
    if (!text) throw new Error("The text file is empty.");
    return {
      csv: toCsv([
        ["section", "title", "subtitle", "date", "details"],
        ["About Me", "", "", "", text],
      ]),
      themeId: "resume-plain",
    };
  }
  throw new Error("Choose a PDF, DOCX, TXT, or Markdown resume file.");
}

export async function importResumeFileToCsv(file: File): Promise<string> {
  return (await importResumeFile(file)).csv;
}
