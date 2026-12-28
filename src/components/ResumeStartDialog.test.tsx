// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseResume } from "@/lib/resume/form";
import ResumeStartDialog from "./ResumeStartDialog";

const mocks = vi.hoisted(() => ({
  createGuestProject: vi.fn(),
  listGuestProjects: vi.fn(),
  persistResumeStyle: vi.fn(),
  routerPush: vi.fn(),
  importResumeFile: vi.fn(),
}));

vi.mock("@/lib/storage", () => ({
  createGuestProject: mocks.createGuestProject,
  GUEST_PROJECT_LIMIT: 3,
  listGuestProjects: mocks.listGuestProjects,
  persistResumeStyle: mocks.persistResumeStyle,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.routerPush }),
}));

vi.mock("@/lib/resume/import-file", () => ({ importResumeFile: mocks.importResumeFile }));

beforeEach(() => {
  mocks.createGuestProject.mockReset().mockReturnValue({ id: "draft-1" });
  mocks.listGuestProjects.mockReset().mockReturnValue([]);
  mocks.persistResumeStyle.mockReset().mockReturnValue(true);
  mocks.routerPush.mockReset();
  mocks.importResumeFile.mockReset().mockResolvedValue({
    csv: "section,title,subtitle,date,details\nName,Ava Patel,Data Analyst,,\nWork Experience,Data Analyst,Northstar,2023 - Present,Improved reporting",
    themeId: "resume-ledger",
  });
});

describe("ResumeStartDialog", () => {
  it("moves through the three steps and returns to the previous step", async () => {
    const user = userEvent.setup();
    render(<ResumeStartDialog open onClose={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Let's set up your resume" })).toBeVisible();
    fireEvent.change(screen.getByRole("combobox", { name: "Target job title" }), {
      target: { value: "other" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Custom target job title" }), {
      target: { value: "Product Designer" },
    });
    await user.click(screen.getByRole("button", { name: /Continue to details/ }));
    expect(screen.getByRole("heading", { name: "Your details" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: /Continue to preview/ }));
    expect(screen.getByRole("heading", { name: "Preview & launch" })).toBeVisible();
    expect(screen.getByText("Product Designer")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Your details" })).toBeVisible();
  });

  it("saves the entered details as a new local draft and opens it in the editor", async () => {
    const user = userEvent.setup();
    render(<ResumeStartDialog open onClose={vi.fn()} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Target job title" }), {
      target: { value: "other" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Custom target job title" }), {
      target: { value: "Product Designer" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Preferred location" }), {
      target: { value: "Remote" },
    });
    await user.click(screen.getByRole("button", { name: /Continue to details/ }));
    fireEvent.change(screen.getByRole("textbox", { name: "Full name" }), {
      target: { value: "Ava Patel" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), {
      target: { value: "ava@example.com" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Professional summary" }), {
      target: { value: "Design leader" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Most recent title" }), {
      target: { value: "Product Designer" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Company" }), {
      target: { value: "Northstar" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Dates" }), {
      target: { value: "2022 - Present" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Skills" }), {
      target: { value: "Research, Figma" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "One or two accomplishments" }), {
      target: { value: "Improved onboarding" },
    });
    await user.click(screen.getByRole("button", { name: /Continue to preview/ }));
    await user.click(screen.getByRole("button", { name: "Build my resume" }));

    expect(mocks.createGuestProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Ava Patel Resume",
        themeId: "resume-plain",
        csv: expect.stringContaining("Ava Patel,Product Designer"),
      }),
    );
    const savedCsv = mocks.createGuestProject.mock.calls[0]?.[0].csv as string;
    expect(savedCsv).toContain("ava@example.com");
    expect(savedCsv).toContain("Design leader");
    expect(savedCsv).toContain("Northstar");
    expect(savedCsv).toContain("Improved onboarding");
    expect(savedCsv).toContain("Research|Figma");
    expect(mocks.routerPush).toHaveBeenCalledWith("/editor?guest=1&guestProject=draft-1");
  });

  it("shows a clear error if the browser cannot save the draft", async () => {
    const user = userEvent.setup();
    mocks.createGuestProject.mockReturnValue(null);
    render(<ResumeStartDialog open onClose={vi.fn()} />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Target job title" }),
      "engineer",
    );
    await user.click(screen.getByRole("button", { name: /Continue to details/ }));
    await user.click(screen.getByRole("button", { name: /Continue to preview/ }));
    await user.click(screen.getByRole("button", { name: "Build my resume" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Browser storage may be unavailable or full.",
    );
    expect(mocks.routerPush).not.toHaveBeenCalled();
  });

  it("opens the sign-in dialog route when the guest draft limit is reached", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    mocks.createGuestProject.mockReturnValue(null);
    mocks.listGuestProjects.mockReturnValue([{}, {}, {}]);
    render(<ResumeStartDialog open onClose={onClose} />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Target job title" }), "analyst");
    await user.click(screen.getByRole("button", { name: /Switch to full Resume Studio/ }));

    expect(onClose).toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(mocks.routerPush).toHaveBeenCalledWith(
      "/sign-in?next=%2Fdashboard&returnTo=%2F&intent=new-project&reason=project_limit_reached",
    );
  });

  it("imports a PDF and goes directly to the preview step", async () => {
    const user = userEvent.setup();
    render(<ResumeStartDialog open onClose={vi.fn()} />);
    const file = new File(["pdf bytes"], "resume.pdf", { type: "application/pdf" });

    fireEvent.change(screen.getByLabelText("Choose a resume file"), {
      target: { files: [file] },
    });
    expect(await screen.findByRole("heading", { name: "Preview & launch" })).toBeVisible();
    expect(screen.getByText("Ava Patel")).toBeVisible();
    expect(screen.getByText(/Imported 1 experience entry/)).toBeVisible();

    await user.click(screen.getByRole("button", { name: /Build my resume/ }));
    expect(mocks.createGuestProject).toHaveBeenCalledWith(
      expect.objectContaining({
        csv: expect.stringContaining("Improved reporting"),
        themeId: "resume-ledger",
      }),
    );
  });

  it("offers upload or a fresh start without a LinkedIn import option", async () => {
    const user = userEvent.setup();
    render(<ResumeStartDialog open onClose={vi.fn()} />);

    const upload = screen.getByRole("button", { name: /Upload my resume/ });
    const fresh = screen.getByRole("button", { name: /Start fresh/ });
    const back = screen.getByRole("button", { name: "Back" });
    const studioLink = screen.getByRole("button", {
      name: "Switch to full Resume Studio anytime",
    });
    expect(upload).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: /Import LinkedIn/ })).not.toBeInTheDocument();
    expect(back).toBeVisible();
    expect(back.closest("section")).not.toBeNull();
    expect(studioLink).toBeVisible();
    expect(studioLink.closest("section")).not.toBeNull();

    await user.click(fresh);
    expect(fresh).toHaveAttribute("aria-pressed", "true");
  });

  it("opens the computer file picker when Upload my resume is clicked", async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    render(<ResumeStartDialog open onClose={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /Upload my resume/ }));

    expect(clickSpy).toHaveBeenCalled();
    clickSpy.mockRestore();
  });

  it("opens the selected profession's starter template from the Studio shortcut", async () => {
    const user = userEvent.setup();
    render(<ResumeStartDialog open onClose={vi.fn()} />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Target job title" }), "analyst");
    await user.click(screen.getByRole("button", { name: "Switch to full Resume Studio anytime" }));

    expect(mocks.createGuestProject).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Data Analyst Resume",
        csv: expect.stringContaining("Stripe"),
      }),
    );
    const savedCsv = mocks.createGuestProject.mock.calls[0]?.[0].csv as string;
    const savedResume = parseResume(savedCsv);
    expect(savedCsv).toContain("Data Analyst");
    expect(savedCsv).toContain("activation by 8.4%");
    expect(savedResume.jobs.some((job) => job.company === "Stripe")).toBe(true);
    expect(savedResume.skills.length).toBeGreaterThan(0);
    expect(mocks.persistResumeStyle).toHaveBeenCalledWith(
      "draft-1",
      expect.objectContaining({ accent: "#2b5b9e", typography: "modern-sans" }),
    );
    expect(mocks.routerPush).toHaveBeenCalledWith("/editor?guest=1&guestProject=draft-1");
  });

  it("does not open a blank guest resume without a profession or custom title", async () => {
    const user = userEvent.setup();
    render(<ResumeStartDialog open onClose={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /Switch to full Resume Studio/ }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Select a profession or enter a custom target job title",
    );
    expect(mocks.createGuestProject).not.toHaveBeenCalled();
    expect(mocks.routerPush).not.toHaveBeenCalled();
  });

  it("uses the selected profession as the target job title", async () => {
    const user = userEvent.setup();
    render(<ResumeStartDialog open onClose={vi.fn()} />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Target job title" }), "analyst");
    await user.click(screen.getByRole("button", { name: /Continue to details/ }));
    await user.click(screen.getByRole("button", { name: /Continue to preview/ }));

    expect(screen.getByText("Data Analyst")).toBeVisible();
  });
});
