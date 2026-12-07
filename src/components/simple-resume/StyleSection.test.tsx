// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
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
});
