import { describe, expect, it } from "vitest";
import {
  canReplaceOriginalResumeDocxPreview,
  isOriginalResumeCsvCurrent,
} from "./original-pdf-storage";
import type { ResumeDocument } from "./resume-document";

describe("late original resume layouts", () => {
  it("does not show a layout over resume edits made while the layout was loading", () => {
    const importedCsv = "section,title\nName,Sam Lee";
    const editedCsv = "section,title\nName,Sam Lee\nAbout Me,,Updated summary";

    expect(isOriginalResumeCsvCurrent(importedCsv, editedCsv)).toBe(false);
    expect(isOriginalResumeCsvCurrent(importedCsv, importedCsv)).toBe(true);
  });

  it("refreshes only the unchanged saved DOCX preview", () => {
    const expected = {
      filename: "resume.docx",
      sourceCsv: "section,title\nName,Sam Lee",
      document: null,
      sourceDocument: null,
    };

    expect(canReplaceOriginalResumeDocxPreview(expected, expected)).toBe(true);
    expect(
      canReplaceOriginalResumeDocxPreview(
        { ...expected, document: { version: 1 } as ResumeDocument },
        expected,
      ),
    ).toBe(false);
    expect(
      canReplaceOriginalResumeDocxPreview({ ...expected, filename: "resume.pdf" }, expected),
    ).toBe(false);
  });
});
