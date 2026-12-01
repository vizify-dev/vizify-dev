// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SimpleResumeForm from "@/components/SimpleResumeForm";
import { DEFAULT_RESUME_STYLE, parseResume } from "@/lib/resume/form";

describe("SimpleResumeForm", () => {
  it("opens the AI Tailor tab alongside the existing content and design tabs", async () => {
    render(
      <SimpleResumeForm
        data={parseResume("section,title,subtitle,date,details\nName,Taylor,Designer,,\n")}
        onChange={vi.fn()}
        onProfessionChange={() => true}
        onClearSample={() => true}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        themeId="resume-plain"
        onThemeChange={vi.fn()}
        onResetStyle={vi.fn()}
        customCss={false}
        themes={[{ id: "resume-plain", name: "Plain" }]}
        onShowPreview={vi.fn()}
        aiPanel={<div>AI chat panel</div>}
      />,
    );

    expect(screen.getByRole("tab", { name: "Your content" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await userEvent.click(screen.getByRole("tab", { name: /AI Tailor/ }));

    expect(screen.getByRole("tab", { name: /AI Tailor/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("AI chat panel")).toBeVisible();
  });
});
