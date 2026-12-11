import { describe, expect, it } from "vitest";
import { loadResumeThemes } from "./themes/load";

describe("Margin and Plain resume themes", () => {
  it("registers and loads both stylesheets", () => {
    const themes = loadResumeThemes();
    const margin = themes.find((item) => item.id === "resume-margin");
    const plain = themes.find((item) => item.id === "resume-plain");

    expect(
      themes.every(({ css }) => css.includes("@page") && css.includes("html.is-printing .resume")),
    ).toBe(true);
    expect(margin?.name).toBe("Margin");
    expect(margin?.css).toContain(".r-head:has(.r-photo)");
    expect(plain?.name).toBe("Plain");
    expect(plain?.css).toContain(".resume .r-head");
    expect(plain?.css).toContain("color: #000");
    expect(plain?.css).toContain("@page");
    expect(plain?.css).toContain("html.is-printing .resume");
    expect(plain?.css).toContain("height: auto");
    expect(plain?.css).toContain("overflow: visible");
    expect(plain?.css).not.toContain("height: 297mm");
  });

  it("stacks each reference entry instead of squeezing its text into side columns", () => {
    const margin = loadResumeThemes().find((item) => item.id === "resume-margin");

    expect(margin?.css).toContain(".r-sec[data-s=references] .r-entry");
    expect(margin?.css).toContain(".r-sec[data-s=references] .r-bullets");
    expect(margin?.css).toContain("grid-template-columns: minmax(0, 1fr)");
    expect(margin?.css).toContain("grid-column: 1;\n  grid-row: auto;");
  });
});
