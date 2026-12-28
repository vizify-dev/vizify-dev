import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ currentUser: vi.fn(), createClient: vi.fn(), rpc: vi.fn() }));

vi.mock("@/lib/session", () => ({ currentUser: mocks.currentUser }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));

import { POST } from "./route";

function post(body: unknown) {
  return new Request("http://localhost/api/resume-pdf/first-export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/resume-pdf/first-export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.currentUser.mockResolvedValue({ id: "user-1", plan: "free" });
    mocks.createClient.mockResolvedValue({ rpc: mocks.rpc });
  });

  it("returns whether the prompt may be shown", async () => {
    mocks.rpc.mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({
      data: false,
      error: null,
    });

    const first = await POST(post({ action: "claim" }));
    const second = await POST(post({ action: "claim" }));

    await expect(first.json()).resolves.toEqual({ show: true });
    await expect(second.json()).resolves.toEqual({ show: false });
    expect(mocks.rpc).toHaveBeenNthCalledWith(1, "claim_resume_pdf_first_export", {
      p_user: "user-1",
    });
  });

  it("records a completion or dismissal", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    const response = await POST(post({ action: "dismiss" }));

    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("resolve_resume_pdf_first_export_prompt", {
      p_user: "user-1",
      p_action: "dismiss",
    });
  });

  it("stores only the rating, short note, theme, and browser metadata", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    const response = await POST(
      post({
        action: "feedback",
        rating: "down",
        note: "The dates looked too small.",
        theme: "resume-classic",
        browser: "Test browser",
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("save_resume_pdf_feedback", {
      p_user: "user-1",
      p_rating: "down",
      p_note: "The dates looked too small.",
      p_theme: "resume-classic",
      p_browser: "Test browser",
    });
  });
});
