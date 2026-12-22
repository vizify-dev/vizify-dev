// @vitest-environment jsdom

import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/cloud";
import { createGuestProject, listGuestProjects } from "@/lib/storage";
import Dashboard from "./Dashboard";

const mocks = vi.hoisted(() => ({
  listProjectsWithQuota: vi.fn(),
  saveProject: vi.fn(),
  user: { id: "signed-in-user", email: "user@example.com", user_metadata: {} },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/app/hooks/useUser", () => ({
  useUser: () => ({ user: mocks.user, loading: false }),
}));

vi.mock("@/components/AuthButton", () => ({ default: () => null }));
vi.mock("@/lib/resume", () => ({ buildResumeDocument: vi.fn(() => "") }));
vi.mock("@/lib/project-export", () => ({
  buildProjectExportDocument: vi.fn(() => ""),
  getProjectExportFilename: vi.fn(() => "resume.html"),
}));
vi.mock("@/lib/cloud", () => ({
  ApiError: class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
    ) {
      super(message);
    }
  },
  deleteProject: vi.fn(),
  duplicateProject: vi.fn(),
  getProject: vi.fn(),
  listProjectsWithQuota: mocks.listProjectsWithQuota,
  renameProject: vi.fn(),
  saveProject: mocks.saveProject,
}));

describe("guest project migration", () => {
  beforeEach(() => {
    localStorage.clear();
    mocks.listProjectsWithQuota.mockReset().mockResolvedValue({
      projects: [],
      projectLimit: 10,
    });
    let id = 0;
    mocks.saveProject.mockReset().mockImplementation(async () => {
      id += 1;
      return {
        id: `cloud-${id}`,
        name: `Resume ${id}`,
        view: "resume",
        themeId: null,
      };
    });
  });

  it("moves all guest projects into the signed-in workspace", async () => {
    for (let index = 0; index < 3; index += 1) {
      createGuestProject({
        name: `Guest resume ${index + 1}`,
        csv: `resume-${index + 1}`,
        css: "",
        themeId: null,
        photo: "",
      });
    }

    render(<Dashboard defaultResumeCss="" defaultResumeThemeId={null} />);

    await waitFor(() => expect(mocks.saveProject).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(listGuestProjects()).toEqual([]));
    expect(
      await screen.findByText("3 guest projects saved to your workspace."),
    ).toBeInTheDocument();
    expect(await screen.findByText(/3 resumes in your workspace/)).toBeInTheDocument();
  });

  it("keeps guest projects locally without attempting creates when the workspace is full", async () => {
    createGuestProject({
      name: "Guest resume",
      csv: "guest-resume",
      css: "",
      themeId: null,
      photo: "",
    });
    mocks.listProjectsWithQuota.mockResolvedValue({
      projects: Array.from({ length: 10 }, (_, index) => ({
        id: `cloud-${index}`,
        name: `Resume ${index}`,
        view: "table",
        themeId: null,
      })),
      projectLimit: 10,
    });

    render(<Dashboard defaultResumeCss="" defaultResumeThemeId={null} />);

    expect(
      await screen.findByText(
        "Your workspace has reached its 10-project limit. Delete a project to migrate the remaining guest drafts.",
      ),
    ).toBeInTheDocument();
    expect(mocks.saveProject).not.toHaveBeenCalled();
    expect(listGuestProjects()).toHaveLength(1);
  });

  it("stops migration and preserves guest data if the quota fills after preflight", async () => {
    createGuestProject({
      name: "Guest resume",
      csv: "guest-resume",
      css: "",
      themeId: null,
      photo: "",
    });
    mocks.saveProject.mockRejectedValueOnce(new ApiError("Project limit reached", 403));

    render(<Dashboard defaultResumeCss="" defaultResumeThemeId={null} />);

    expect(
      await screen.findByText(
        "Your workspace has reached its 10-project limit. Delete a project to migrate the remaining guest drafts.",
      ),
    ).toBeInTheDocument();
    expect(mocks.saveProject).toHaveBeenCalledTimes(1);
    expect(listGuestProjects()).toHaveLength(1);
  });
});
