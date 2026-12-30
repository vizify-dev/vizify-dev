import { afterEach, describe, expect, it, vi } from "vitest";
import { importResumeFile } from "./import-file";

vi.mock("@/lib/resume/import-pdf", () => ({
  importPdfResumeWithLayout: vi.fn(async () => ({
    csv: "section,title,subtitle,date,details\nName,Sam Lee,,,",
    themeId: "resume-plain",
  })),
}));

describe("importResumeFile", () => {
  it("imports a Tailor PDF directly without waiting for the parser service", async () => {
    const file = new File(["pdf bytes"], "resume.pdf", { type: "application/pdf" });

    await expect(importResumeFile(file, { includeOriginalDocument: false })).resolves.toEqual({
      csv: "section,title,subtitle,date,details\nName,Sam Lee,,,",
      themeId: "resume-plain",
    });
  });

  it("opens a PDF from local text when the parser is down", async () => {
    vi.stubEnv("NEXT_PUBLIC_RESUME_PARSER_URL", "https://parser.example");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const file = new File(["pdf bytes"], "resume.pdf", { type: "application/pdf" });

    const imported = await importResumeFile(file);

    expect(imported.csv).toContain("Name,Sam Lee");
    expect(imported.originalPdf).toBe(file);
    await expect(imported.originalDocumentReady).resolves.toBeNull();
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
