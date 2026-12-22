// @vitest-environment jsdom
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import LaunchPage from "./LaunchPage";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  searchParam: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => "/",
  useSearchParams: () => ({ get: mocks.searchParam }),
}));

class MockIntersectionObserver {
  root = null;
  rootMargin = "";
  thresholds = [0];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.searchParam.mockReturnValue(null);
});

describe("exact Vizify landing page", () => {
  it("renders the reference sections and keeps the existing Vizify brand", () => {
    render(<LaunchPage />);

    const nav = within(screen.getByRole("navigation", { name: "Primary navigation" }));
    expect(nav.getByRole("button", { name: "Builder" })).toBeVisible();
    expect(nav.getByRole("button", { name: "How it works" })).toBeVisible();
    expect(nav.getByRole("button", { name: "Board" })).toBeVisible();
    expect(nav.queryByRole("button", { name: "Jobs" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Build my resume" })).toBeVisible();
    expect(screen.getAllByRole("heading", { name: /Build your resume/i }).length).toBeGreaterThan(
      0,
    );
    expect(document.querySelector("#start")).toBeInTheDocument();
    expect(document.querySelector("#how")).toBeInTheDocument();
    expect(document.querySelector("#truth-lock")).toBeInTheDocument();
    expect(document.querySelector("#pricing")).toBeInTheDocument();
    expect(document.querySelector("#faq")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: "Three clean styles. Every word stays ATS-safe.",
      }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Build with my facts" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: /Explore all .* role templates/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Switch visual hierarchy in one click without breaking reading order or altering a single fact.",
      ),
    ).toBeVisible();
  }, 15000);

  it("keeps the hero and theme grid responsive", () => {
    render(<LaunchPage />);

    const root = document.querySelector(".overflow-x-clip");
    const heading = screen.getAllByRole("heading", { name: /Build your resume/i })[0];
    const rotatingLine = heading.querySelector(".overflow-visible");
    const themeGrid = document.querySelector("#themes .grid");

    expect(root).toBeInTheDocument();
    expect(heading).toHaveClass("text-[clamp(2.25rem,12vw,2.85rem)]");
    expect(rotatingLine).toBeInTheDocument();
    expect(themeGrid?.firstElementChild).toHaveClass("min-w-0");
  });

  it("keeps floating hero cards outside the centered text", () => {
    render(<LaunchPage />);

    const cards = document.querySelectorAll(".viz-float-card");
    expect(cards).toHaveLength(6);
    cards.forEach((card) => expect(card).toHaveClass("min-[1380px]:flex"));
    expect(cards[0]).toHaveClass("-left-24");
    expect(cards[1]).toHaveClass("-left-28");
    expect(cards[2]).toHaveClass("-left-20");
    expect(cards[3]).toHaveClass("-right-24");
    expect(cards[4]).toHaveClass("-right-28");
    expect(cards[5]).toHaveClass("-right-20");
  });

  it("keeps the landing page clear and routes Start here to the resume start page", async () => {
    const user = userEvent.setup();
    render(<LaunchPage />);

    await user.click(screen.getAllByRole("button", { name: "Start here" })[0]);
    expect(mocks.push).toHaveBeenLastCalledWith("/start");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Start here" })[1]);
    expect(mocks.push).toHaveBeenLastCalledWith("/start");
  }, 15000);

  it("routes the landing header CTA to the resume start page", async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: true }) as MediaQueryList),
    });
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<LaunchPage />);

    await user.click(screen.getByRole("button", { name: "Build my resume" }));
    expect(mocks.push).toHaveBeenCalledWith("/start");
  });

  it("opens the editor design drawer from the Browse templates CTA", async () => {
    const user = userEvent.setup();
    render(<LaunchPage />);

    await user.click(screen.getByRole("button", { name: /Browse templates/ }));

    expect(mocks.push).toHaveBeenCalledWith("/editor?panel=design");
  });

  it("opens the computer file picker from the landing resume upload action", async () => {
    const user = userEvent.setup();
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    render(<LaunchPage />);

    await user.click(screen.getByRole("button", { name: /Choose your resume file/ }));

    expect(clickSpy).toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    clickSpy.mockRestore();
  });

  it("opens the job tailoring tab when the URL requests it", () => {
    mocks.searchParam.mockReturnValue("job");
    render(<LaunchPage />);

    expect(screen.getByRole("tab", { name: "I have a job in mind" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByLabelText("Paste the job description")).toBeInTheDocument();
  });

  it("opens and closes the sample resume scan", async () => {
    const user = userEvent.setup();
    render(<LaunchPage />);

    await user.click(screen.getByRole("button", { name: "Preview sample scan" }));
    const scanDialog = screen.getByRole("dialog");
    expect(scanDialog).toBeVisible();
    expect(screen.getByRole("heading", { name: "Your resume scan preview" })).toBeVisible();

    await user.click(within(scanDialog).getAllByRole("button", { name: "Close" })[0]);
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Your resume scan preview" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("uses the custom eased transition for in-page section navigation", async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn(() => ({ matches: false }) as MediaQueryList),
    });
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(<LaunchPage />);

    await user.click(screen.getByRole("button", { name: "See how it works" }));

    await waitFor(() => expect(scrollTo).toHaveBeenCalled());
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: "auto" }));
  });

  it("changes theme, workflow, and Truth Lock role", async () => {
    const user = userEvent.setup();
    render(<LaunchPage />);

    const margin = screen.getAllByRole("button", { name: /Margin/ })[1];
    await user.click(margin);
    expect(screen.getByText("Live preview · Margin theme")).toBeVisible();

    expect(
      screen.getByRole("heading", {
        name: "One calm flow. From import to offer.",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole("heading", {
        name: "Import first. Fix only what needs a look.",
      }),
    ).toBeVisible();
    expect(screen.getByText("Meera Nair")).toBeVisible();
    expect(screen.getByText("Auto-saved locally")).toBeVisible();

    await user.click(screen.getByRole("tab", { name: /Match/ }));
    expect(await screen.findByRole("heading", { name: "One honest match score." })).toBeVisible();

    await user.click(screen.getByRole("tab", { name: /Diff/ }));
    expect(
      await screen.findByRole("heading", {
        name: "See every changed word in one box.",
      }),
    ).toBeVisible();

    await user.click(screen.getByRole("tab", { name: /Board/ }));
    expect(
      await screen.findByText(
        "Track every saved role across five clear stages — Saved, Applied, Interview, Offer and Rejected — with drag-and-drop, interview round notes, and day-7 follow-up reminders.",
      ),
    ).toBeVisible();

    await user.click(screen.getByRole("tab", { name: "Software Engineer" }));
    expect(await screen.findByText("Target: Frontend Engineer")).toBeVisible();
  }, 15000);

  it("updates the ATS score when checks are toggled", async () => {
    const user = userEvent.setup();
    render(<LaunchPage />);

    const headingCheck = screen.getByRole("button", {
      name: /Standard section headings/,
    });
    await user.click(headingCheck);
    expect(screen.getByText("78")).toBeVisible();
  });

  it("switches pricing and expands FAQ answers", async () => {
    const user = userEvent.setup();
    render(<LaunchPage />);

    await user.click(screen.getByRole("button", { name: "Monthly" }));
    expect(await screen.findByText("₹299")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Where is my resume stored?" }));
    expect(screen.getByText(/Your drafts, edits, and tracker board stay saved/i)).toBeVisible();
  }, 15000);
});
