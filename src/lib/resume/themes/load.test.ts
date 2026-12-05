import { describe, expect, it } from "vitest";
import { resolveResumeThemeCss } from "../resume";
import { loadResumeThemes } from "./load";

describe("resume theme registry", () => {
  it("loads only the requested resume themes in dropdown order", () => {
    expect(loadResumeThemes().map(({ id, name, hint }) => [id, name, hint])).toEqual([
      ["resume-pop", "Pop", undefined],
      ["resume-ledger", "Ledger", undefined],
      ["resume-margin", "Margin", undefined],
      ["resume-boardroom", "Boardroom", "ATS-friendly"],
      ["resume-plain", "Plain", "ATS-friendly"],
      ["resume-studio", "Studio", undefined],
    ]);
  });

  it("restores the registered CSS for a saved theme ID", () => {
    const themes = [
      { id: "resume-pop", css: ".resume--pop {}" },
      { id: "resume-plain", css: ".resume--plain {}" },
    ];

    expect(resolveResumeThemeCss(themes, "resume-plain", ".custom {}")).toBe(".resume--plain {}");
    expect(resolveResumeThemeCss(themes, null, ".custom {}")).toBe(".custom {}");
  });
});
