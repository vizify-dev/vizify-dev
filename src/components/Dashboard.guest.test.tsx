// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createGuestProject, GUEST_PROJECT_LIMIT, listGuestProjects } from "@/lib/storage";
import Dashboard from "./Dashboard";

const { router } = vi.hoisted(() => ({ router: { push: vi.fn(), refresh: vi.fn() } }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
}));

vi.mock("@/app/hooks/useUser", () => ({
  useUser: () => ({ user: null, loading: false }),
}));

vi.mock("@/components/AuthButton", () => ({ default: () => null }));

vi.mock("@/lib/resume", () => ({ buildResumeDocument: vi.fn(() => "") }));

vi.mock("@/lib/project-export", () => ({
  buildProjectExportDocument: vi.fn(() => ""),
  getProjectExportFilename: vi.fn(() => "resume.html"),
}));

vi.mock("@/lib/cloud", () => ({
  deleteProject: vi.fn(),
  duplicateProject: vi.fn(),
  getProject: vi.fn(),
  listProjects: vi.fn(),
  renameProject: vi.fn(),
  saveProject: vi.fn(),
}));

function createProjects(count: number) {
  for (let index = 0; index < count; index += 1) {
    createGuestProject({
      name: `Resume ${index + 1}`,
      csv: "section,title",
      css: "",
      themeId: null,
      photo: "",
    });
  }
}

describe("guest Dashboard project limit", () => {
  beforeEach(() => {
    localStorage.clear();
    router.push.mockClear();
  });

  it("allows the third local project and keeps it in the guest workspace", async () => {
    createProjects(GUEST_PROJECT_LIMIT - 1);
    render(<Dashboard defaultResumeCss="" defaultResumeThemeId={null} />);

    fireEvent.click(screen.getAllByRole("button", { name: "New project" })[0]);

    await waitFor(() => expect(listGuestProjects()).toHaveLength(GUEST_PROJECT_LIMIT));
    expect(router.push).toHaveBeenCalledWith(
      expect.stringMatching(/^\/editor\?guest=1&guestProject=/),
    );
  });

  it("opens the sign-in dialog before guests create a fourth project", async () => {
    createProjects(GUEST_PROJECT_LIMIT);
    render(<Dashboard defaultResumeCss="" defaultResumeThemeId={null} />);

    fireEvent.click(await screen.findByRole("button", { name: /Create new project/ }));

    expect(router.push).toHaveBeenCalledWith(
      "/sign-in?next=%2Fdashboard&returnTo=%2Fdashboard&intent=new-project&reason=project_limit_reached",
    );
    expect(listGuestProjects()).toHaveLength(GUEST_PROJECT_LIMIT);
  });
});
