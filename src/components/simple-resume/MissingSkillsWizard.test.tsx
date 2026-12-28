// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import MissingSkillsWizard, {
  type MissingSkillItem,
  type MissingSkillProgress,
} from "./MissingSkillsWizard";

const skills: MissingSkillItem[] = [
  { skill: "TypeScript", mustHave: true },
  { skill: "PostgreSQL", mustHave: false },
];

function renderWizard(overrides: Partial<React.ComponentProps<typeof MissingSkillsWizard>> = {}) {
  return render(
    <MissingSkillsWizard
      open
      skills={skills}
      currentIndex={0}
      progress={{}}
      addedCount={0}
      skippedCount={0}
      newScore={27}
      generatingSkill=""
      onClose={vi.fn()}
      onIndexChange={vi.fn()}
      onLevelChange={vi.fn()}
      onProofChange={vi.fn()}
      onDraftChange={vi.fn()}
      onDraft={vi.fn()}
      onSaveEdit={vi.fn()}
      onAccept={vi.fn()}
      onSkip={vi.fn()}
      onApply={vi.fn()}
      {...overrides}
    />,
  );
}

describe("MissingSkillsWizard", () => {
  it("shows one skill at a time and routes navigation and Escape", async () => {
    const user = userEvent.setup();
    const onIndexChange = vi.fn();
    const onClose = vi.fn();
    renderWizard({ onIndexChange, onClose });

    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getByText("1 of 2")).toBeVisible();
    expect(screen.getByText("Must-have requirement")).toBeVisible();
    expect(screen.getByText("Have you used TypeScript?")).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onIndexChange).toHaveBeenCalledWith(1);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("shows proof entry and verified draft actions for Yes", () => {
    const onDraft = vi.fn();
    const progress: Record<string, MissingSkillProgress> = {
      TypeScript: {
        level: "Yes",
        proof: "Used TypeScript on a production service",
        draft: "Built a service using TypeScript.",
        proposalCsv:
          "section,title,subtitle,date,details\nExperience,Engineer,,,Built a service using TypeScript.\n",
        status: "pending",
      },
    };
    renderWizard({ progress, onDraft });

    expect(screen.getByLabelText(/What did you actually do with TypeScript/)).toBeVisible();
    expect(screen.getByText("Built a service using TypeScript.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Accept" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Edit" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Skip" })).toBeVisible();
  });

  it("shows the completion summary and applies accepted skills", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    renderWizard({
      currentIndex: skills.length,
      addedCount: 1,
      skippedCount: 1,
      newScore: 34,
      onApply,
    });

    expect(screen.getByText("Your skills check")).toBeVisible();
    expect(screen.getByText("34%")).toBeVisible();
    expect(screen.getByText("New score")).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Apply accepted skills/ }));
    expect(onApply).toHaveBeenCalledOnce();
  });
});
