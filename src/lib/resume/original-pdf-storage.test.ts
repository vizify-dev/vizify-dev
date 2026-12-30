import { describe, expect, it } from "vitest";
import { isOriginalResumeCsvCurrent } from "./original-pdf-storage";

describe("late original resume layouts", () => {
  it("does not show a layout over resume edits made while the layout was loading", () => {
    const importedCsv = "section,title\nName,Sam Lee";
    const editedCsv = "section,title\nName,Sam Lee\nAbout Me,,Updated summary";

    expect(isOriginalResumeCsvCurrent(importedCsv, editedCsv)).toBe(false);
    expect(isOriginalResumeCsvCurrent(importedCsv, importedCsv)).toBe(true);
  });
});
