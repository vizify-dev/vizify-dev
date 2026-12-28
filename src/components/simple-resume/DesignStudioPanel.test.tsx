// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE } from "@/lib/resume/form";
import { RESUME_THEME_DEFS } from "@/lib/resume/resume";
import DesignStudioPanel from "./DesignStudioPanel";

describe("Design Studio", () => {
  const themes = RESUME_THEME_DEFS.filter(({ ats }) => !ats).map(({ id, name, hint }) => ({
    id,
    name,
    hint,
  }));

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
    expect(screen.getByText("Plain")).toHaveAttribute("title", "Plain");
    expect(screen.getByText("Modern")).toHaveAttribute("title", "Modern");
    expect(screen.getByRole("combobox", { name: "Font family" })).toHaveValue("Plus Jakarta Sans");
    expect(screen.getAllByRole("option", { name: /pt ·/ })).toHaveLength(3);
    expect(
      screen.getByRole("button", { name: "Set accent color to Obsidian Slate" }),
    ).toHaveAttribute("aria-pressed", "false");

    const marginTheme = screen.getByRole("button", { name: "Select Margin resume theme" });
    expect(marginTheme).toHaveClass("cursor-pointer");
    fireEvent.click(marginTheme);
    expect(onThemeChange).toHaveBeenCalledWith("resume-margin");
    expect(onStyleChange).toHaveBeenCalledWith({
      ...DEFAULT_RESUME_STYLE,
      typography: "custom",
    });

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

  it("clears advanced custom CSS when replacing it with a built-in theme", () => {
    const onThemeChange = vi.fn();
    const onStyleChange = vi.fn();
    const customStyle = {
      ...DEFAULT_RESUME_STYLE,
      typography: "custom" as const,
      customCss: ".resume .r-body { display: none; }",
    };

    render(
      <DesignStudioPanel
        style={customStyle}
        onStyleChange={onStyleChange}
        themeId="resume-plain"
        onThemeChange={onThemeChange}
        onResetStyle={vi.fn()}
        customCss
        themes={themes}
      />,
    );

    const themeButton = screen.getByRole("button", { name: "Select Boardroom resume theme" });
    expect(themeButton).not.toHaveAttribute("aria-disabled", "true");
    expect(themeButton).toHaveClass("cursor-pointer");
    expect(themeButton).toHaveAttribute("title", "Selecting a theme replaces the custom styles.");

    fireEvent.click(themeButton);
    expect(onThemeChange).toHaveBeenCalledWith("resume-boardroom");
    expect(onStyleChange).toHaveBeenCalledWith({
      ...customStyle,
      customCss: "",
    });
  });

  it("offers Minimal, Editorial, and Modern style presets alongside layout themes", () => {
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

    expect(screen.getByRole("button", { name: "Select Plain resume theme" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Select Minimal resume style" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.getByRole("button", { name: "Select Modern resume style" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Select Plain resume theme" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    const editorialStyle = screen.getByRole("button", { name: "Select Editorial resume style" });
    expect(editorialStyle).toHaveClass("cursor-pointer");
    fireEvent.click(editorialStyle);
    expect(onThemeChange).not.toHaveBeenCalled();
    expect(onStyleChange).toHaveBeenCalledWith({
      ...DEFAULT_RESUME_STYLE,
      typography: "editorial-pair",
      headingFont: "Fraunces",
      bodyFont: "Source Sans 3",
    });
  });

  it("keeps the selected ATS template when applying a resume style", () => {
    const onThemeChange = vi.fn();
    const onStyleChange = vi.fn();
    const atsThemes = RESUME_THEME_DEFS.filter(({ ats }) => ats).map(
      ({ id, name, hint, category, ats }) => ({ id, name, hint, category, ats }),
    );
    const selectedTemplate = atsThemes[0];
    if (!selectedTemplate) throw new Error("Expected an ATS resume template.");

    render(
      <DesignStudioPanel
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        themeId={selectedTemplate.id}
        onThemeChange={onThemeChange}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={[...themes, ...atsThemes]}
      />,
    );

    const templateButton = screen.getByRole("button", {
      name: `${selectedTemplate.name} ATS-friendly`,
    });
    expect(templateButton).toHaveAttribute("aria-pressed", "true");
    expect(templateButton).toHaveAttribute("title", selectedTemplate.name);

    fireEvent.click(screen.getByRole("button", { name: "Select Editorial resume style" }));

    expect(onThemeChange).not.toHaveBeenCalled();
    expect(templateButton).toHaveAttribute("aria-pressed", "true");
    expect(onStyleChange).toHaveBeenCalledWith({
      ...DEFAULT_RESUME_STYLE,
      typography: "editorial-pair",
      headingFont: "Fraunces",
      bodyFont: "Source Sans 3",
    });
  });
});
