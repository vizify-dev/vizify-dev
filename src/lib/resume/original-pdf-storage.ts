import type { ResumeDocument } from "@/lib/resume/resume-document";
import type { ImportedOriginalResumeDocument } from "@/lib/resume/resume-parser-client";

const DATABASE_NAME = "vizify-original-resumes";
const DATABASE_VERSION = 1;
const STORE_NAME = "uploads";
const MARKER_PREFIX = "vizify:original-resume-pdf:";

type OriginalPdfRecord = {
  projectId: string;
  file: Blob;
  filename?: string;
  previewFile?: Blob;
  document?: ResumeDocument;
  sourceDocument?: ResumeDocument;
  textEdits?: Record<string, string>;
  sourceCsv?: string;
};

export type OriginalResumeDocxPreviewExpectation = {
  filename: string;
  sourceCsv?: string;
  document: ResumeDocument | null;
  sourceDocument: ResumeDocument | null;
};

export function canReplaceOriginalResumeDocxPreview(
  record:
    | {
        filename?: string;
        sourceCsv?: string;
        document?: ResumeDocument | null;
        sourceDocument?: ResumeDocument | null;
      }
    | undefined,
  expected: OriginalResumeDocxPreviewExpectation,
): boolean {
  return Boolean(
    record &&
    /\.docx$/i.test(record.filename ?? "") &&
    record.filename === expected.filename &&
    record.sourceCsv === expected.sourceCsv &&
    JSON.stringify(record.document ?? null) === JSON.stringify(expected.document) &&
    JSON.stringify(record.sourceDocument ?? record.document ?? null) ===
      JSON.stringify(expected.sourceDocument),
  );
}

export function isOriginalResumeCsvCurrent(
  sourceCsv: string | undefined,
  currentCsv: string,
): boolean {
  return sourceCsv !== undefined && sourceCsv === currentCsv;
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser cannot store the original PDF locally."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "projectId" });
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open local resume storage."));
    request.onblocked = () =>
      reject(new Error("Local resume storage is busy. Close other Vizify tabs and retry."));
  });
}

export async function saveOriginalResumePdf(projectId: string, file: Blob): Promise<void> {
  await saveOriginalResumeDocument(projectId, file, file, null);
}

export async function saveOriginalResumeDocument(
  projectId: string,
  file: Blob,
  previewFile: Blob,
  document: ResumeDocument | null,
  filename = "resume.pdf",
  sourceCsv?: string,
): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put({
        projectId,
        file,
        filename,
        previewFile,
        ...(document ? { document } : {}),
        ...(document ? { sourceDocument: document } : {}),
        textEdits: {},
        ...(sourceCsv === undefined ? {} : { sourceCsv }),
      } satisfies OriginalPdfRecord);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error("Could not save the original PDF."));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Saving the original PDF was canceled."));
    });
    localStorage.setItem(`${MARKER_PREFIX}${projectId}`, "1");
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("vizify:original-resume-ready", { detail: { projectId, sourceCsv } }),
      );
    }
  } finally {
    database.close();
  }
}

export function saveOriginalResumeDocumentWhenReady(
  projectId: string,
  filename: string,
  sourceCsv: string,
  ready: Promise<ImportedOriginalResumeDocument | null> | undefined,
): void {
  if (!ready) return;
  void ready
    .then((original) => {
      if (!original) return;
      return saveOriginalResumeDocument(
        projectId,
        original.sourceFile,
        original.previewFile,
        original.document,
        filename,
        sourceCsv,
      );
    })
    .catch(() => {});
}

export async function getOriginalResumePdfTextEdits(
  projectId: string,
): Promise<Record<string, string>> {
  const database = await openDatabase();
  try {
    return await new Promise<Record<string, string>>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(projectId);
      request.onsuccess = () => {
        const record = request.result as OriginalPdfRecord | undefined;
        resolve(record?.textEdits ?? {});
      };
      request.onerror = () =>
        reject(request.error ?? new Error("Could not read the original PDF edits."));
    });
  } finally {
    database.close();
  }
}

export async function saveOriginalResumePdfTextEdits(
  projectId: string,
  textEdits: Record<string, string>,
): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(projectId);
      request.onsuccess = () => {
        const record = request.result as OriginalPdfRecord | undefined;
        if (!record) {
          transaction.abort();
          reject(new Error("The original PDF is not saved in this browser."));
          return;
        }
        store.put({ ...record, textEdits });
      };
      request.onerror = () =>
        reject(request.error ?? new Error("Could not save the original PDF edits."));
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error("Could not save the original PDF edits."));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Saving the original PDF edits was canceled."));
    });
  } finally {
    database.close();
  }
}

export async function saveOriginalResumeModel(
  projectId: string,
  document: ResumeDocument,
): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(projectId);
      request.onsuccess = () => {
        const record = request.result as OriginalPdfRecord | undefined;
        if (!record) {
          transaction.abort();
          reject(new Error("The original resume is not saved in this browser."));
          return;
        }
        store.put({ ...record, document });
      };
      request.onerror = () =>
        reject(request.error ?? new Error("Could not read the original resume."));
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error("Could not save the original resume edits."));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Saving the original resume edits was canceled."));
    });
  } finally {
    database.close();
  }
}

export async function replaceOriginalResumeDocxPreview(
  projectId: string,
  expected: OriginalResumeDocxPreviewExpectation,
  previewFile: Blob,
  document: ResumeDocument,
): Promise<boolean> {
  const database = await openDatabase();
  try {
    return await new Promise<boolean>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(projectId);
      let replaced = false;
      request.onsuccess = () => {
        const record = request.result as OriginalPdfRecord | undefined;
        if (!canReplaceOriginalResumeDocxPreview(record, expected)) {
          return;
        }
        store.put({ ...record, previewFile, document, sourceDocument: document });
        replaced = true;
      };
      request.onerror = () =>
        reject(request.error ?? new Error("Could not read the saved DOCX resume."));
      transaction.oncomplete = () => resolve(replaced);
      transaction.onerror = () =>
        reject(transaction.error ?? new Error("Could not update the saved DOCX preview."));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Updating the saved DOCX preview was canceled."));
    });
  } finally {
    database.close();
  }
}

export function hasOriginalResumePdf(projectId: string): boolean {
  try {
    return localStorage.getItem(`${MARKER_PREFIX}${projectId}`) === "1";
  } catch {
    return false;
  }
}

export async function getOriginalResumePdf(projectId: string): Promise<Blob | null> {
  const record = await getOriginalResumeDocument(projectId);
  return record?.previewFile ?? null;
}

export async function getOriginalResumeDocument(projectId: string): Promise<{
  file: Blob;
  filename: string;
  previewFile: Blob;
  document: ResumeDocument | null;
  sourceDocument: ResumeDocument | null;
  sourceCsv?: string;
} | null> {
  const database = await openDatabase();
  try {
    return await new Promise<{
      file: Blob;
      filename: string;
      previewFile: Blob;
      document: ResumeDocument | null;
      sourceDocument: ResumeDocument | null;
      sourceCsv?: string;
    } | null>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(projectId);
      request.onsuccess = () => {
        const record = request.result as OriginalPdfRecord | undefined;
        resolve(
          record
            ? {
                file: record.file,
                filename: record.filename ?? "resume.pdf",
                previewFile: record.previewFile ?? record.file,
                document: record.document ?? null,
                sourceDocument: record.sourceDocument ?? record.document ?? null,
                sourceCsv: record.sourceCsv,
              }
            : null,
        );
      };
      request.onerror = () =>
        reject(request.error ?? new Error("Could not read the original resume."));
    });
  } finally {
    database.close();
  }
}

export async function copyOriginalResumePdf(sourceProjectId: string, targetProjectId: string) {
  if (!hasOriginalResumePdf(sourceProjectId)) return;
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(sourceProjectId);
      request.onsuccess = () => {
        const record = request.result as OriginalPdfRecord | undefined;
        if (!record) {
          transaction.abort();
          reject(new Error("The saved original resume is missing from this browser."));
          return;
        }
        store.put({ ...record, projectId: targetProjectId });
      };
      request.onerror = () =>
        reject(request.error ?? new Error("Could not copy the original resume."));
      transaction.oncomplete = () => resolve();
      transaction.onerror = () =>
        reject(transaction.error ?? new Error("Could not copy the original resume."));
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Copying the original resume was canceled."));
    });
    localStorage.setItem(`${MARKER_PREFIX}${targetProjectId}`, "1");
  } finally {
    database.close();
  }
}
