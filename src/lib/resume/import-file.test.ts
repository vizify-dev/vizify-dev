import { describe, expect, it, vi } from "vitest";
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
});
