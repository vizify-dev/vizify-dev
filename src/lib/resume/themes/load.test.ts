import { describe, expect, it } from "vitest";
import { resolveResumeThemeCss } from "../resume";
import { loadResumeThemes } from "./load";

describe("resume theme registry", () => {
  it("loads only the requested resume themes in dropdown order", () => {
    expect(loadResumeThemes().map(({ id, name, hint }) => [id, name, hint])).toEqual([
      ["resume-ledger", "Ledger", undefined],
      ["resume-margin", "Margin", undefined],
      ["resume-boardroom", "Boardroom", "ATS-friendly"],
      ["resume-plain", "Plain", "ATS-friendly"],
    ]);
  });

  it("restores registered CSS and replaces retired themes with Plain", () => {
    const themes = [
      { id: "resume-ledger", css: ".resume--ledger {}" },
      { id: "resume-plain", css: ".resume--plain {}" },
    ];

    expect(resolveResumeThemeCss(themes, "resume-plain", ".custom {}")).toBe(".resume--plain {}");
    expect(resolveResumeThemeCss(themes, "resume-studio", ".legacy-studio {}")).toBe(
      ".resume--plain {}",
    );
    expect(resolveResumeThemeCss(themes, "resume-pop", ".legacy-pop {}")).toBe(".resume--plain {}");
    expect(resolveResumeThemeCss(themes, null, ".custom {}")).toBe(".custom {}");
  });

  it("wraps long contact details in every resume theme", () => {
    for (const theme of loadResumeThemes()) {
      const contactLayout = theme.css.slice(theme.css.indexOf(".resume .r-head .r-contact {"));

      expect(contactLayout).toContain("justify-content: space-evenly !important");
      expect(contactLayout).toContain("flex-wrap: wrap !important");
      expect(contactLayout).toContain("gap: 8px 16px !important");
      expect(contactLayout).toContain("overflow-wrap: anywhere !important");
      expect(contactLayout).toContain("content: none !important");
    }
  });

  it("keeps separators in Ledger and distributes Boardroom contacts across the row", () => {
    const themes = loadResumeThemes();
    const ledger = themes.find(({ id }) => id === "resume-ledger");
    const boardroom = themes.find(({ id }) => id === "resume-boardroom");

    expect(ledger?.css).toContain("justify-content: space-between !important");
    expect(ledger?.css).toContain("gap: 8px 16px !important");
    expect(boardroom?.css).toContain("justify-content: space-between !important");
  });
});
