// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE } from "@/lib/resume/form";
import DesignStudioPanel from "./DesignStudioPanel";

describe("Design Studio", () => {
  it("updates the selected style preset, typography, and paper stock", () => {
    const onThemeChange = vi.fn();
    const onStyleChange = vi.fn();

    render(
      <DesignStudioPanel
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        themeId="resume-plain"
        onThemeChange={onThemeChange}
        onResetStyle={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Alex Morgan Editorial" }));
    expect(onThemeChange).toHaveBeenCalledWith("resume-margin");

    fireEvent.change(screen.getByRole("combobox", { name: "Font family" }), {
      target: { value: "Source Serif 4" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      typography: "custom",
      headingFont: "Source Serif 4",
      bodyFont: "Source Serif 4",
    });

    fireEvent.click(screen.getByRole("button", { name: "Laid Linen" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      paperStock: "linen",
    });
  });
});
