// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE } from "@/lib/resume/form";
import { RESUME_THEME_DEFS } from "@/lib/resume/resume";
import StyleSection from "./StyleSection";

describe("Simple resume style section", () => {
  it("shows all registered resume themes and lets the user choose one", async () => {
    const onThemeChange = vi.fn();
    const themes = RESUME_THEME_DEFS.map(({ id, name, hint }) => ({ id, name, hint }));

    render(
      <StyleSection
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        themeId="resume-plain"
        onThemeChange={onThemeChange}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={themes}
      />,
    );

    for (const { name } of themes) {
      expect(screen.getByRole("button", { name: new RegExp(`^${name}`) })).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: /^Studio/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Boardroom/ }));
    expect(onThemeChange).toHaveBeenCalledWith("resume-boardroom");
  });

  it("shows the selected accent name and supports palette and custom HEX colors", async () => {
    const onStyleChange = vi.fn();

    render(
      <StyleSection
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        themeId="resume-plain"
        onThemeChange={vi.fn()}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={[]}
      />,
    );

    expect(screen.getByText("Obsidian Slate")).toBeInTheDocument();
    for (const name of [
      "Forest Ink",
      "Pine Moss",
      "Archival Cobalt",
      "Sienna Clay",
      "Plum Mulberry",
    ]) {
      expect(screen.getByRole("button", { name: `Set accent color ${name}` })).toBeInTheDocument();
    }

    await userEvent.click(screen.getByRole("button", { name: "Set accent color Archival Cobalt" }));
    expect(onStyleChange).toHaveBeenCalledWith({
      ...DEFAULT_RESUME_STYLE,
      accent: "#2b5b9e",
    });

    const colorPicker = screen.getByLabelText("Choose custom accent color");
    fireEvent.change(colorPicker, { target: { value: "#123456" } });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      accent: "#123456",
    });
  });

  it("supports font pairings and individual font choices", () => {
    const onStyleChange = vi.fn();

    render(
      <StyleSection
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        themeId="resume-plain"
        onThemeChange={vi.fn()}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={[]}
      />,
    );

    expect(
      screen.getByRole("option", { name: /Modern Sans — Plus Jakarta Sans \+ Plus Jakarta Sans/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: /Editorial — Fraunces \+ Source Sans 3/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: /Academic — Source Serif 4 \+ Source Sans 3/ }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Font pairing" }), {
      target: { value: "editorial-pair" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      typography: "editorial-pair",
      headingFont: "Fraunces",
      bodyFont: "Source Sans 3",
    });

    fireEvent.change(screen.getByRole("combobox", { name: "Font pairing" }), {
      target: { value: "academic" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      typography: "academic",
      headingFont: "Source Serif 4",
      bodyFont: "Source Sans 3",
    });

    fireEvent.change(screen.getByRole("combobox", { name: "Body font" }), {
      target: { value: "IBM Plex Sans" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      typography: "custom",
      bodyFont: "IBM Plex Sans",
    });
  });

  it("applies page and column settings from the layout panel", () => {
    const onStyleChange = vi.fn();

    render(
      <StyleSection
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        themeId="resume-plain"
        onThemeChange={vi.fn()}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={[]}
        mode="layout"
      />,
    );

    fireEvent.change(screen.getByRole("combobox", { name: "Paper size" }), {
      target: { value: "Letter" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      paperSize: "Letter",
    });

    fireEvent.click(screen.getByRole("button", { name: "Two columns Room for a skills sidebar" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      columns: "two",
    });
    expect(screen.queryByText("Choose your style")).not.toBeInTheDocument();
  });

  it("updates margins, spacing, line height, and page-break behavior", () => {
    const onStyleChange = vi.fn();

    render(
      <StyleSection
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        themeId="resume-plain"
        onThemeChange={vi.fn()}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={[]}
        mode="layout"
      />,
    );

    fireEvent.change(screen.getByRole("slider", { name: "Page margins" }), {
      target: { value: "24" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      pageMargin: 24,
    });

    fireEvent.change(screen.getByRole("slider", { name: "Section spacing" }), {
      target: { value: "24" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      sectionSpacing: 24,
    });

    fireEvent.change(screen.getByRole("slider", { name: "Line height" }), {
      target: { value: "1.6" },
    });
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      lineHeight: 1.6,
    });

    fireEvent.click(screen.getByRole("switch", { name: "Keep sections together" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      keepSectionsTogether: false,
    });
  });

  it("shows page layout selection and a visual keep-together switch", () => {
    render(
      <StyleSection
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        themeId="resume-plain"
        onThemeChange={vi.fn()}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={[]}
        mode="layout"
      />,
    );

    expect(
      screen.getByRole("button", { name: "Single column Simple and ATS-friendly" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "Two columns Room for a skills sidebar" }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("switch", { name: "Keep sections together" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });
});
