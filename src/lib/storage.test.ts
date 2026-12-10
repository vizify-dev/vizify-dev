// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_RESUME_STYLE, type ResumeStyleSettings } from "@/lib/resume/form";
import { persistResumeStyle, restoreResumeStyle } from "./storage";

const customStyle: ResumeStyleSettings = {
  accent: "#b5814a",
  typography: "classic",
  textSize: 14,
  textSizeUnit: "pt",
};

describe("resume style persistence", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("restores the draft appearance if the signed-in project has no saved style yet", () => {
    persistResumeStyle("draft", customStyle);

    expect(restoreResumeStyle("project-1")).toEqual({
      ...DEFAULT_RESUME_STYLE,
      ...customStyle,
      headingFont: "Georgia",
      bodyFont: "Georgia",
    });
  });

  it("prefers the project's saved appearance over the draft appearance", () => {
    persistResumeStyle("draft", customStyle);
    persistResumeStyle("project-1", DEFAULT_RESUME_STYLE);

    expect(restoreResumeStyle("project-1")).toEqual(DEFAULT_RESUME_STYLE);
  });

  it("keeps custom accent colors separate for each resume project", () => {
    persistResumeStyle("project-1", { ...DEFAULT_RESUME_STYLE, accent: "#123456" });
    persistResumeStyle("project-2", { ...DEFAULT_RESUME_STYLE, accent: "#abcdef" });

    expect(restoreResumeStyle("project-1").accent).toBe("#123456");
    expect(restoreResumeStyle("project-2").accent).toBe("#abcdef");
  });
});
