import { describe, expect, it } from "vitest";
import { loadResumeThemes } from "./themes/load";

describe("Margin and Plain resume themes", () => {
  it("registers and loads both stylesheets", () => {
    const themes = loadResumeThemes();
    const margin = themes.find((item) => item.id === "resume-margin");
    const plain = themes.find((item) => item.id === "resume-plain");

    expect(margin?.name).toBe("Margin");
    expect(margin?.css).toContain(".r-head:has(.r-photo)");
    expect(plain?.name).toBe("Plain");
    expect(plain?.css).toContain(".resume .r-head");
  });

  it("stacks each reference entry instead of squeezing its text into side columns", () => {
    const margin = loadResumeThemes().find((item) => item.id === "resume-margin");

    expect(margin?.css).toContain(".r-sec[data-s=references] .r-entry");
    expect(margin?.css).toContain(".r-sec[data-s=references] .r-bullets");
    expect(margin?.css).toContain("grid-template-columns: minmax(0, 1fr)");
    expect(margin?.css).toContain("grid-column: 1;\n  grid-row: auto;");
  });
});
