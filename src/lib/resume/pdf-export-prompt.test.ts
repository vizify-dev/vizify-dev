import { describe, expect, it } from "vitest";
import {
  claimGuestResumePdfPrompt,
  completeGuestResumePdfPrompt,
  dismissGuestResumePdfPrompt,
  getResumePdfPromptJobState,
  saveGuestResumePdfFeedback,
} from "./pdf-export-prompt";

describe("resume PDF first-export prompt", () => {
  it("allows one repeat after dismissal, then stops showing the guest prompt", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };

    expect(claimGuestResumePdfPrompt(storage)).toBe(true);
    expect(dismissGuestResumePdfPrompt(storage)).toBe(true);
    expect(claimGuestResumePdfPrompt(storage)).toBe(true);
    expect(dismissGuestResumePdfPrompt(storage)).toBe(true);
    expect(claimGuestResumePdfPrompt(storage)).toBe(false);
  });

  it("stops showing after feedback or a completed action", () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    const feedback = {
      rating: "up" as const,
      note: "",
      theme: "classic",
      browser: "test",
      submittedAt: "2026-12-28T00:00:00.000Z",
    };

    expect(saveGuestResumePdfFeedback(storage, feedback)).toBe(true);
    expect(claimGuestResumePdfPrompt(storage)).toBe(false);

    values.clear();
    expect(completeGuestResumePdfPrompt(storage)).toBe(true);
    expect(claimGuestResumePdfPrompt(storage)).toBe(false);
  });

  it("selects the no-job, not-on-board, and already-on-board states", () => {
    expect(getResumePdfPromptJobState(false, false)).toBe("no_job");
    expect(getResumePdfPromptJobState(true, false)).toBe("not_on_board");
    expect(getResumePdfPromptJobState(true, true)).toBe("on_board");
  });
});
