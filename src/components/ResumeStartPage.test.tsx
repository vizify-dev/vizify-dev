// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ResumeStartPage from "./ResumeStartPage";

const mocks = vi.hoisted(() => ({
  createGuestProject: vi.fn(),
  importResumeFile: vi.fn(),
  listGuestProjects: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/lib/storage", () => ({
  createGuestProject: mocks.createGuestProject,
  GUEST_PROJECT_LIMIT: 3,
  listGuestProjects: mocks.listGuestProjects,
}));

vi.mock("@/lib/resume/import-file", () => ({
  importResumeFile: mocks.importResumeFile,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => "/start",
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createGuestProject.mockReturnValue({ id: "draft-1" });
  mocks.listGuestProjects.mockReturnValue([]);
  mocks.importResumeFile.mockResolvedValue({
    csv: "section,title,subtitle,date,details\nName,Ava Patel,Software Engineer,,\nAbout Me,,,,Built products",
    themeId: "resume-plain",
  });
});

describe("Resume start page", () => {
  it("shows the app header here and wires its navigation actions", async () => {
    const user = userEvent.setup();
    render(<ResumeStartPage />);

    const nav = within(screen.getByRole("navigation", { name: "Primary navigation" }));
    expect(screen.getByRole("banner")).toHaveClass("bg-[#EFF7FF]/95");
    expect(nav.getByRole("button", { name: "Resume" })).toHaveAttribute("aria-current", "page");
    expect(nav.getByRole("button", { name: "Tailor" })).toBeVisible();
    expect(nav.getByRole("button", { name: "Job Board" })).toBeVisible();
    expect(nav.queryByRole("button", { name: "Jobs" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in?next=%2Fstart&returnTo=%2Fstart",
    );
    expect(screen.getByRole("button", { name: "Tailor a job" })).toBeVisible();

    await user.click(nav.getByRole("button", { name: "Resume" }));
    expect(mocks.push).toHaveBeenCalledWith("/start");
    await user.click(nav.getByRole("button", { name: "Tailor" }));
    expect(mocks.push).toHaveBeenCalledWith(
      "/sign-in?next=%2Ftailor&returnTo=%2Fstart&reason=tailor_requires_sign_in",
    );
    await user.click(nav.getByRole("button", { name: "Job Board" }));
    expect(mocks.push).toHaveBeenCalledWith("/tracker");
    await user.click(screen.getByRole("button", { name: "Tailor a job" }));
    expect(mocks.push).toHaveBeenLastCalledWith(
      "/sign-in?next=%2Ftailor&returnTo=%2Fstart&reason=tailor_requires_sign_in",
    );
  });

  it("keeps navigation actions available in the mobile drawer", async () => {
    const user = userEvent.setup();
    render(<ResumeStartPage />);

    const menuButton = screen.getByRole("button", { name: "Open navigation menu" });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await user.click(menuButton);

    const drawer = document.querySelector<HTMLElement>("#header-navigation-drawer");
    expect(drawer).not.toBeNull();
    if (!drawer) throw new Error("Navigation drawer was not rendered.");
    const drawerItems = within(drawer);
    expect(drawerItems.getByRole("button", { name: "Resume" })).toBeVisible();
    expect(drawerItems.getByRole("button", { name: "Tailor" })).toBeVisible();
    expect(drawerItems.getByRole("button", { name: "Job Board" })).toBeVisible();
    expect(drawerItems.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in?next=%2Fstart&returnTo=%2Fstart",
    );
    await user.click(drawerItems.getByRole("button", { name: "Tailor a job" }));
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(mocks.push).toHaveBeenCalledWith(
      "/sign-in?next=%2Ftailor&returnTo=%2Fstart&reason=tailor_requires_sign_in",
    );
  });

  it("renders target fields and the available resume starting options", () => {
    render(<ResumeStartPage />);

    expect(screen.getByRole("img", { name: "Tru, the Vizify resume mascot" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "What field are you targeting?" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Software Engineer" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText(/Suggested skills for Software Engineer:/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Browse templates" })).toHaveAttribute(
      "href",
      "/editor?panel=design",
    );
    expect(screen.getByRole("button", { name: /Start from scratch/ })).toBeVisible();
    expect(screen.getByRole("button", { name: /Upload existing resume/ })).toBeVisible();
    expect(screen.getByRole("button", { name: /Paste resume text/ })).toBeVisible();
    expect(screen.getByRole("button", { name: /Import from LinkedIn/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: /Guided Q&A/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Try sample resume/ })).not.toBeInTheDocument();
  });

  it("starts from a blank, editable resume instead of a profession template", async () => {
    const user = userEvent.setup();
    render(<ResumeStartPage />);

    await user.click(screen.getByRole("button", { name: /Start from scratch/ }));

    expect(mocks.createGuestProject).toHaveBeenCalledWith({
      name: "Untitled Resume",
      csv: "section,title,subtitle,date,details\nName,,,,",
      css: "",
      themeId: "resume-plain",
      photo: "",
    });
    expect(mocks.push).toHaveBeenCalledWith("/editor?guest=1&guestProject=draft-1");
  });

  it("shows a clear error if the blank resume draft cannot be saved", async () => {
    const user = userEvent.setup();
    mocks.createGuestProject.mockReturnValue(null);
    render(<ResumeStartPage />);

    await user.click(screen.getByRole("button", { name: /Start from scratch/ }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Your blank draft could not be saved. Browser storage may be unavailable or full.",
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("opens project-focused sign-in when the guest draft limit is reached", async () => {
    const user = userEvent.setup();
    mocks.createGuestProject.mockReturnValue(null);
    mocks.listGuestProjects.mockReturnValue([
      { id: "draft-1" },
      { id: "draft-2" },
      { id: "draft-3" },
    ]);
    render(<ResumeStartPage />);

    await user.click(screen.getByRole("button", { name: /Start from scratch/ }));

    expect(mocks.push).toHaveBeenCalledWith(
      "/sign-in?next=%2Fdashboard&returnTo=%2Fstart&intent=new-project&reason=project_limit_reached",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("opens the computer file picker without showing the setup dialog", async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    render(<ResumeStartPage />);

    await user.click(screen.getByRole("button", { name: /Upload existing resume/ }));

    expect(clickSpy).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    clickSpy.mockRestore();
  });

  it("imports the selected resume directly into a local editor draft", async () => {
    render(<ResumeStartPage />);

    fireEvent.change(screen.getByLabelText("Choose a resume file"), {
      target: { files: [new File(["resume"], "resume.txt", { type: "text/plain" })] },
    });

    await waitFor(() => {
      expect(mocks.createGuestProject).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Ava Patel Resume",
          csv: expect.stringContaining("Ava Patel"),
        }),
      );
      expect(mocks.push).toHaveBeenCalledWith("/editor?guest=1&guestProject=draft-1");
    });
  });

  it("opens the selected profession resume immediately", () => {
    render(<ResumeStartPage />);

    const design = screen.getByRole("button", { name: "Design" });
    fireEvent.click(design);

    expect(mocks.push).toHaveBeenCalledWith("/editor?template=role-ui-ux-designer");
  });

  it("navigates directly to each target field's resume", () => {
    render(<ResumeStartPage />);

    const targets = [
      ["Software Engineer", "/editor?template=role-software-engineer"],
      ["Data / Analyst", "/editor?template=role-data-analyst"],
      ["Product", "/editor?template=role-product-manager"],
      ["Design", "/editor?template=role-ui-ux-designer"],
      ["Marketing", "/editor?profession=growth"],
      ["Finance / Ops", "/editor?template=role-finance-accounting"],
      ["Other", "/editor"],
    ] as const;

    for (const [label, href] of targets) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      expect(mocks.push).toHaveBeenLastCalledWith(href);
    }
  });

  it("does not show the removed guided Q&A or sample resume options", () => {
    render(<ResumeStartPage />);

    expect(screen.queryByRole("button", { name: /Guided Q&A/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Try sample resume/ })).not.toBeInTheDocument();
  });

  it("offers PDF upload as an alternative to pasted LinkedIn text", async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    render(<ResumeStartPage />);

    await user.click(screen.getByRole("button", { name: /Import from LinkedIn/ }));
    expect(screen.getByRole("heading", { name: "Import from LinkedIn" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "LinkedIn profile text" })).toHaveAttribute(
      "placeholder",
      "Paste your LinkedIn About, Experience, Education, and Skills sections here…",
    );
    await user.click(screen.getByRole("button", { name: "Or upload a LinkedIn PDF" }));

    expect(clickSpy).toHaveBeenCalled();
    expect(
      screen.queryByRole("heading", { name: "Let's set up your resume" }),
    ).not.toBeInTheDocument();
    clickSpy.mockRestore();
  });

  it("saves pasted resume text as a guest draft and opens it in the editor", async () => {
    const user = userEvent.setup();
    render(<ResumeStartPage />);

    await user.click(screen.getByRole("button", { name: /Paste resume text/ }));
    expect(screen.getByRole("textbox", { name: "Resume text" })).toHaveAttribute(
      "placeholder",
      "Paste your resume text here, including experience, education, and skills…",
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Resume text" }), {
      target: { value: "Built accessible products for 3 years" },
    });
    await user.click(screen.getByRole("button", { name: "Continue to editor" }));

    expect(mocks.createGuestProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Software Engineer Resume",
        csv: expect.stringContaining("Built accessible products for 3 years"),
      }),
    );
    expect(mocks.push).toHaveBeenCalledWith("/editor?guest=1&guestProject=draft-1");
  });
});
