// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE } from "@/lib/resume/form";
import { RESUME_THEME_DEFS } from "@/lib/resume/resume";
import DesignStudioPanel from "./DesignStudioPanel";

describe("Design Studio", () => {
  const themes = RESUME_THEME_DEFS.map(({ id, name, hint }) => ({ id, name, hint }));

  it("shows themes and updates font family, body size, weight, and paper stock", () => {
    const onThemeChange = vi.fn();
    const onStyleChange = vi.fn();

    render(
      <DesignStudioPanel
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        themeId="resume-plain"
        onThemeChange={onThemeChange}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={themes}
      />,
    );

    for (const { name } of themes) {
      expect(
        screen.getByRole("button", { name: `Select ${name} resume theme` }),
      ).toBeInTheDocument();
    }
    expect(screen.getByRole("combobox", { name: "Font family" })).toHaveValue("Plus Jakarta Sans");
    expect(screen.getAllByRole("option", { name: /pt ·/ })).toHaveLength(3);
    expect(
      screen.getByRole("button", { name: "Set accent color to Obsidian Slate" }),
    ).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("button", { name: "Select Margin resume theme" }));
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

    fireEvent.change(screen.getByRole("combobox", { name: "Body size" }), {
      target: { value: "10" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      textSize: 10,
    });

    fireEvent.click(screen.getByRole("button", { name: "Bold" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      fontWeight: "bold",
    });

    fireEvent.click(screen.getByRole("button", { name: "Set accent color to Archival Cobalt" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      accent: "#2b5b9e",
    });

    fireEvent.change(screen.getByLabelText("Custom"), { target: { value: "#2563eb" } });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      accent: "#2563eb",
    });

    expect(screen.getByRole("button", { name: "Archival Cotton" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Laid Linen" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      paperStock: "linen",
    });
  });

  it("keeps theme selection unavailable while custom CSS is active", () => {
    const onThemeChange = vi.fn();

    render(
      <DesignStudioPanel
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        themeId="resume-plain"
        onThemeChange={onThemeChange}
        onResetStyle={vi.fn()}
        customCss
        themes={themes}
      />,
    );

    const themeButton = screen.getByRole("button", { name: "Select Boardroom resume theme" });
    expect(themeButton).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(themeButton);
    expect(onThemeChange).not.toHaveBeenCalled();
  });
});
