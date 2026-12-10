// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import LaunchPage from "./LaunchPage";

describe("Launch page interactions", () => {
  it("keeps the workspace form, CSV, preview, and live-demo controls in sync", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    expect(screen.getByRole("group", { name: "AI rewrite prompt" })).toBeInTheDocument();
    const preview = within(document.querySelector(".vizify-preview-column") as HTMLElement);

    fireEvent.change(screen.getByRole("textbox", { name: "Candidate name" }), {
      target: { value: "Priya Sharma" },
    });
    expect(preview.getByRole("textbox", { name: "Candidate name" })).toHaveValue("Priya Sharma");

    const liveDemo = screen.getByRole("button", { name: /Pause Live Demo/ });
    expect(liveDemo).toHaveAttribute("aria-pressed", "true");
    await user.click(liveDemo);
    expect(screen.getByRole("button", { name: /Play Live Demo/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    await user.click(screen.getByRole("tab", { name: "CSV Source" }));
    expect(screen.getByRole("tab", { name: "CSV Source" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(preview.getByText("Frontend Engineer")).toBeInTheDocument();
  });

  it("updates the preview from CSV edits and applies, reverts, and selects theme suggestions", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("tab", { name: "CSV Source" }));
    const company = screen.getByRole("textbox", { name: "Edit CSV company" });
    await user.clear(company);
    await user.type(company, "Northstar Labs");
    await user.click(screen.getByRole("tab", { name: "Master Resume" }));
    expect(
      within(document.querySelector(".vizify-preview-column") as HTMLElement).getByText(
        "Northstar Labs",
      ),
    ).toBeInTheDocument();

    const suggestion = screen.getByRole("button", { name: "Apply Rewrite" });
    await user.click(suggestion);
    expect(screen.getByRole("button", { name: "Revert Rewrite" })).toBeInTheDocument();
    const preview = within(document.querySelector(".vizify-preview-column") as HTMLElement);
    expect(
      preview.getByText(/Architected a 34-component React \+ TypeScript UI library/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Revert Rewrite" }));
    expect(screen.getByRole("button", { name: "Apply Rewrite" })).toBeInTheDocument();
    expect(
      preview.getByText(
        "Built reusable UI components and fixed frontend bugs for the analytics app.",
      ),
    ).toBeInTheDocument();

    const forestAccent = screen.getByRole("button", { name: "Forest Emerald theme" });
    await user.click(forestAccent);
    expect(forestAccent).toHaveAttribute("aria-pressed", "true");
  });

  it("supports the editable resume bullet and floating workspace shortcuts", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    const bullet = screen.getByRole("textbox", { name: "Primary experience bullet" });
    await user.clear(bullet);
    await user.type(bullet, "Shipped accessible product experiences.");
    expect(bullet).toHaveValue("Shipped accessible product experiences.");

    await user.click(screen.getByRole("button", { name: "Switch centerpiece to CSV Data view" }));
    expect(screen.getByRole("tab", { name: "CSV Source" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("4 structured records")).toBeInTheDocument();
  });

  it("matches the AI Studio rewrite flow and updates the ATS score", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const preview = within(document.querySelector(".vizify-preview-column") as HTMLElement);

    await user.click(screen.getByRole("tab", { name: "ATS Match" }));
    expect(preview.getByText("74%")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle AI bullet rewrite" }));
    expect(screen.getByRole("tab", { name: "Master Resume" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "View ATS structural match score" }),
    ).toHaveTextContent("94%");
    expect(screen.getByRole("group", { name: "AI rewrite prompt" })).toHaveTextContent(
      "Tightened Kestrel Analytics bullet with verified metrics",
    );

    await user.click(screen.getByRole("tab", { name: "ATS Match" }));
    expect(preview.getByText("94%")).toBeInTheDocument();
    expect(preview.getByText("Verified (34% latency drop)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle AI bullet rewrite" }));
    expect(
      screen.getByRole("button", { name: "View ATS structural match score" }),
    ).toHaveTextContent("74%");
  });

  it("starts the resume differentiator on the elevated comparison", () => {
    render(<LaunchPage />);

    expect(screen.getByRole("button", { name: "Elevated" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("Distinctive Signal Surfaced")).toBeInTheDocument();
  });

  it("cycles the live demo and holds its content when paused", () => {
    vi.useFakeTimers();
    const { unmount } = render(<LaunchPage />);
    const getDiffPreview = () => screen.getByRole("group", { name: "AI content diff preview" });
    const tailorPreview = screen.getByRole("group", { name: "AI tailor demo" });

    try {
      expect(getDiffPreview()).toHaveAttribute("data-demo-playing", "true");
      expect(within(getDiffPreview()).getByText("Proposed After")).toBeInTheDocument();
      expect(within(tailorPreview).getByText("Proposed Entry Output")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "College Project" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "Frontend SWE" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );

      act(() => vi.advanceTimersByTime(2000));

      expect(screen.getByRole("button", { name: "Summer Intern" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "Data Analyst" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "One-Line Trim" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );

      fireEvent.click(screen.getByRole("button", { name: "Pause Live Demo" }));
      expect(getDiffPreview()).toHaveAttribute("data-demo-playing", "false");
      act(() => vi.advanceTimersByTime(10000));

      expect(screen.getByRole("button", { name: "Summer Intern" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "Data Analyst" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );

      fireEvent.click(screen.getByRole("button", { name: "Play Live Demo" }));
      expect(getDiffPreview()).toHaveAttribute("data-demo-playing", "true");
      act(() => vi.advanceTimersByTime(4000));

      expect(screen.getByRole("button", { name: "Career Switch" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "Frontend SWE" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      expect(screen.getByRole("button", { name: "Data Analyst" })).toHaveAttribute(
        "aria-pressed",
        "false",
      );
      expect(screen.getByRole("button", { name: "One-Line Trim" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      const typedPrompt = screen.getByLabelText("Tighten bullet to fit");
      act(() => vi.advanceTimersByTime(400));
      expect(typedPrompt).toHaveTextContent("Tighten bullet to fit");
      expect(
        screen.getByText(
          "Shipped React + PostgreSQL campus event portal used by 1,200+ students across 14 clubs.",
        ),
      ).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(3000));

      expect(screen.getByRole("button", { name: "College Project" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "Frontend SWE" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    } finally {
      unmount();
      vi.useRealTimers();
    }
  });

  it("shows working resume-layout and CSV-version previews in the Create and Manage cards", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    const editorial = screen.getByRole("button", { name: "Editorial Split" });
    await user.click(editorial);
    expect(editorial).toHaveAttribute("aria-pressed", "true");

    const analystFile = screen.getByRole("button", { name: "analyst.csv" });
    await user.click(analystFile);
    expect(analystFile).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("career_analyst_2026.csv")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Harbor" })).toBeInTheDocument();
  });

  it("switches career-stage content and its focused resume entry", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("tab", { name: "Data Analysts" }));

    const panel = screen.getByRole("tabpanel", { name: "Data Analysts" });
    expect(within(panel).getByText("Priya Krishnan")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: /Business Intelligence Analyst/ }));

    expect(
      within(panel).getByText(/Consolidated 14 regional spreadsheet trackers/),
    ).toBeInTheDocument();
  });

  it("opens one FAQ answer at a time", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const codingQuestion = screen.getByRole("button", {
      name: "Do I need to know CSV or coding to use Vizify?",
    });
    const featuresQuestion = screen.getByRole("button", {
      name: "What features are available today versus in development?",
    });
    const storageQuestion = screen.getByRole("button", {
      name: "Where is my resume data stored?",
    });

    expect(codingQuestion).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/opens in a simple, visual form editor/)).toBeInTheDocument();

    await user.click(featuresQuestion);
    expect(featuresQuestion).toHaveAttribute("aria-expanded", "true");
    expect(codingQuestion).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(/Resume Builder, Live Preview, Curated Themes/)).toBeInTheDocument();

    await user.click(storageQuestion);
    expect(featuresQuestion).toHaveAttribute("aria-expanded", "false");
    expect(storageQuestion).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/saves directly in your browser/)).toBeInTheDocument();
  });
});
