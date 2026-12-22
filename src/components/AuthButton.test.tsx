// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { User } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import AuthButton from "./AuthButton";

const mocks = vi.hoisted(() => ({
  signInWithOAuth: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { signOut: vi.fn(), signInWithOAuth: mocks.signInWithOAuth },
  }),
}));

let originalWidth: number | undefined;

afterEach(() => {
  vi.restoreAllMocks();
  if (originalWidth !== undefined) {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: originalWidth });
    originalWidth = undefined;
  }
});

describe("AuthButton", () => {
  it("returns Google sign-in to the current page", async () => {
    mocks.signInWithOAuth.mockResolvedValue({ error: null });
    window.history.replaceState({}, "", "/editor?guest=1#preview");
    render(<AuthButton user={null} onSignOut={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    fireEvent.click(await screen.findByRole("button", { name: /Continue with Google/ }));

    expect(mocks.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo:
          "http://localhost:3000/auth/callback?next=%2Feditor%3Fguest%3D1%23preview&returnTo=%2Feditor%3Fguest%3D1%23preview",
      },
    });
  });

  it("shows account initials and keeps the named menu inside a narrow viewport", async () => {
    originalWidth = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 235 });
    const buttonRect = {
      bottom: 50,
      height: 40,
      left: 20,
      right: 167,
      top: 10,
      width: 147,
    } as DOMRect;
    const menuRect = {
      bottom: 180,
      height: 130,
      left: 0,
      right: 244,
      top: 50,
      width: 244,
    } as DOMRect;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.getAttribute("aria-label") === "Account menu" ? buttonRect : menuRect;
    });

    const user = {
      id: "user-1",
      app_metadata: {},
      aud: "authenticated",
      created_at: "2026-01-01T00:00:00.000Z",
      email: "alex.morgan@vizify.dev",
      user_metadata: { full_name: "Alex Morgan" },
    } as User;
    const onOpenProjects = vi.fn();
    const onQuickSwitch = vi.fn();
    render(
      <AuthButton
        user={user}
        activeResumeHref="/editor/resume-1"
        projectCount={3}
        onOpenProjects={onOpenProjects}
        onQuickSwitch={onQuickSwitch}
        onSignOut={vi.fn()}
      />,
    );

    const accountButton = screen.getByRole("button", { name: "Account menu" });
    expect(accountButton).toHaveTextContent("AM");
    expect(accountButton).not.toHaveTextContent("Alex Morgan");
    fireEvent.click(accountButton);

    const menu = await screen.findByRole("menu");
    const menuContents = within(menu);
    expect(menuContents.getByText("Alex Morgan")).toBeInTheDocument();
    expect(menuContents.getByText("alex.morgan@vizify.dev")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "All projects (3)" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Quick switch drawer" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Open active resume" })).toHaveAttribute(
      "href",
      "/editor/resume-1",
    );
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeInTheDocument();
    await waitFor(() => expect(menu).toHaveStyle({ left: "12px", top: "58px" }));

    fireEvent.click(screen.getByRole("menuitem", { name: "Quick switch drawer" }));
    expect(onQuickSwitch).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(accountButton);
    fireEvent.click(await screen.findByRole("menuitem", { name: "All projects (3)" }));
    expect(onOpenProjects).toHaveBeenCalledOnce();
  });
});
