// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ResumePdfSuccessPrompt from "./ResumePdfSuccessPrompt";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("ResumePdfSuccessPrompt", () => {
  it("shows the no-job state and opens the Job Board", async () => {
    const user = userEvent.setup();
    const onOpenBoard = vi.fn();
    const onComplete = vi.fn().mockResolvedValue(undefined);
    render(
      <ResumePdfSuccessPrompt
        open
        onClose={vi.fn()}
        onDismiss={vi.fn().mockResolvedValue(undefined)}
        onComplete={onComplete}
        signedIn={false}
        themeId="resume-classic"
        job={{ kind: "no_job", onOpenBoard }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Resume export" })).toBeVisible();
    expect(
      screen.getByText("Track your applications so you know when to follow up."),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Open Job Board" }));
    expect(onOpenBoard).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("offers to add a linked job that is not on the board", async () => {
    const user = userEvent.setup();
    const onAddToBoard = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();
    const onComplete = vi.fn().mockResolvedValue(undefined);
    render(
      <ResumePdfSuccessPrompt
        open
        onClose={onClose}
        onDismiss={vi.fn().mockResolvedValue(undefined)}
        onComplete={onComplete}
        signedIn={false}
        themeId={null}
        job={{ kind: "not_on_board", company: "Northstar", onAddToBoard }}
      />,
    );

    expect(
      screen.getByText("Applying to Northstar? Track it so you know when to follow up."),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Add to Job Board" }));
    await waitFor(() => expect(onAddToBoard).toHaveBeenCalledOnce());
    expect(onClose).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("marks an existing saved job Applied and keeps feedback inside the prompt", async () => {
    const user = userEvent.setup();
    const onMarkApplied = vi.fn().mockResolvedValue(true);
    const onClose = vi.fn();
    const onComplete = vi.fn().mockResolvedValue(undefined);
    render(
      <ResumePdfSuccessPrompt
        open
        onClose={onClose}
        onDismiss={vi.fn().mockResolvedValue(undefined)}
        onComplete={onComplete}
        signedIn={false}
        themeId="resume-plain"
        job={{ kind: "on_board", currentStatus: "saved", onMarkApplied }}
      />,
    );

    expect(screen.getByText("Did you apply?")).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "No, the print preview did not look right" }),
    );
    expect(screen.getByRole("textbox", { name: "What looked off? (optional)" })).toBeVisible();
    await user.type(
      screen.getByRole("textbox", { name: "What looked off? (optional)" }),
      "Dates look small",
    );
    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    await waitFor(() => expect(screen.getByText("Thanks for the feedback.")).toBeVisible());
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Yes, mark as Applied" }));
    expect(onMarkApplied).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
    expect(onComplete).toHaveBeenCalledOnce();
  });

  it("records a dismissal and closes with Escape", async () => {
    const onClose = vi.fn();
    const onDismiss = vi.fn().mockResolvedValue(undefined);
    render(
      <ResumePdfSuccessPrompt
        open
        onClose={onClose}
        onDismiss={onDismiss}
        onComplete={vi.fn().mockResolvedValue(undefined)}
        signedIn={false}
        themeId={null}
        job={{ kind: "no_job" }}
      />,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
