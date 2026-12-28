// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SignIn from "./SignIn";

const mocks = vi.hoisted(() => ({
  clearGuestModeSession: vi.fn(),
  signInWithOAuth: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithOAuth: mocks.signInWithOAuth,
    },
  }),
}));

vi.mock("@/lib/storage", () => ({
  clearGuestModeSession: mocks.clearGuestModeSession,
  persistGuestModeSession: vi.fn(() => true),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
  mocks.signInWithOAuth.mockResolvedValue({ error: null });
  window.history.replaceState({}, "", "/sign-in?next=%2Fstart&returnTo=%2Fstart");
});

describe("SignIn", () => {
  it("uses the Vizify workspace copy and theme", () => {
    render(<SignIn />);

    expect(screen.getByRole("heading", { name: "Sign in to save your work." })).toBeVisible();
    expect(screen.getByText(/Your guest draft stays on this device.*sync your work/)).toBeVisible();
    expect(screen.getByLabelText("Sign in")).toHaveClass("bg-[#F0F6F3]");
    expect(screen.getByRole("link", { name: "Keep editing as guest" })).toBeVisible();
  });

  it("explains when sign-in is needed because the guest project limit was reached", () => {
    render(<SignIn newProjectIntent reason="project_limit_reached" />);

    expect(
      screen.getByText(
        "You have reached the 3-draft guest limit. Sign in to keep your drafts and create more resumes.",
      ),
    ).toBeVisible();
    expect(screen.getByRole("heading", { name: "Guest limit reached." })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Keep editing as guest" })).not.toBeInTheDocument();
  });

  it("returns Google sign-in to the requested page", async () => {
    const user = userEvent.setup();
    render(<SignIn />);

    await user.click(screen.getByRole("button", { name: /Continue with Google/ }));

    expect(mocks.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo: "http://localhost:3000/auth/callback?next=%2Fstart&returnTo=%2Fstart",
      },
    });
    expect(document.cookie).toContain("vizify_oauth_next=%2Fstart");
    expect(document.cookie).toContain("vizify_oauth_return_to=%2Fstart");
  });

  it("remembers the new-project destination if Supabase redirects to the site root", async () => {
    const user = userEvent.setup();
    window.history.replaceState(
      {},
      "",
      "/sign-in?next=%2Fdashboard&returnTo=%2Fstart&intent=new-project",
    );
    render(<SignIn newProjectIntent />);

    await user.click(screen.getByRole("button", { name: /Continue with Google/ }));

    expect(document.cookie).toContain("vizify_oauth_next=%2Fdashboard");
  });
});
