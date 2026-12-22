import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { exchangeCodeForSession: mocks.exchangeCodeForSession },
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.exchangeCodeForSession.mockResolvedValue({ error: null });
});

describe("auth callback", () => {
  it("restores the saved destination when OAuth returns to the site root", async () => {
    const request = new NextRequest("https://www.vizify.dev/auth/callback?code=auth-code", {
      headers: {
        cookie: "vizify_oauth_next=%2Fdashboard%3FnewProject%3D1; vizify_oauth_return_to=%2Fstart",
      },
    });

    const response = await GET(request);

    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith("auth-code");
    expect(response.headers.get("location")).toBe(
      "https://www.vizify.dev/dashboard?newProject=1&guestDraft=migrate",
    );
    expect(response.headers.get("set-cookie")).toContain("vizify_oauth_next=");
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });
});
