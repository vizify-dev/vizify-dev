// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import LaunchPage from "./LaunchPage";

describe("Launch page interactions", () => {
  it("keeps the desktop and mobile navigation focused on the main sections", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const primaryNav = within(screen.getByRole("navigation", { name: "Primary" }));

    expect(primaryNav.getByRole("link", { name: "Product" })).toHaveAttribute(
      "href",
      "#experience",
    );
    expect(primaryNav.getByRole("link", { name: "How It Works" })).toHaveAttribute(
      "href",
      "#data-control",
    );
    expect(primaryNav.getByRole("link", { name: "FAQ" })).toHaveAttribute("href", "#faq");
    expect(primaryNav.queryByRole("link", { name: "Features" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const mobileNav = within(screen.getByRole("navigation", { name: "Mobile navigation" }));
    expect(mobileNav.getByRole("link", { name: "Product" })).toHaveAttribute("href", "#experience");
    expect(mobileNav.getByRole("link", { name: "How It Works" })).toHaveAttribute(
      "href",
      "#data-control",
    );
    expect(mobileNav.getByRole("link", { name: "FAQ" })).toHaveAttribute("href", "#faq");
  });

  it("keeps the landing page focused on the reference sections", () => {
    render(<LaunchPage />);
    expect(document.querySelector("#experience")).toBeInTheDocument();
    expect(document.querySelector("#data-control")).toBeInTheDocument();
    expect(document.querySelector("#faq")).toBeInTheDocument();
    expect(document.querySelector("#create")).not.toBeInTheDocument();
    expect(document.querySelector("#improve")).not.toBeInTheDocument();
    expect(document.querySelector("#optimize")).not.toBeInTheDocument();
    expect(document.querySelector("#how-it-works")).not.toBeInTheDocument();
    expect(document.querySelector("#career-stages")).not.toBeInTheDocument();
    expect(document.querySelector("#roadmap")).not.toBeInTheDocument();
  });

  it("lists workspace previews in the footer and opens the selected preview", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const footer = within(screen.getByRole("contentinfo"));
    const workspaceHeading = footer.getByRole("heading", { name: "Workspace" });
    const workspace = within(workspaceHeading.parentElement as HTMLElement);
    const links = workspace.getAllByRole("link");

    expect(links.map((link) => link.textContent)).toEqual([
      "Resume Builder",
      "AI Tailor Chat",
      "ATS Observer",
      "CSV Mode",
    ]);
    expect(workspace.getByRole("link", { name: "Resume Builder" })).toHaveAttribute(
      "href",
      "/editor",
    );
    expect(workspace.getByRole("link", { name: "CSV Mode" })).toHaveAttribute(
      "href",
      "#data-control",
    );

    await user.click(workspace.getByRole("link", { name: "AI Tailor Chat" }));
    expect(screen.getByRole("tab", { name: "AI Chat & ATS" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("group", { name: "Illustrative AI rewrite preview" })).toBeVisible();

    await user.click(workspace.getByRole("link", { name: "ATS Observer" }));
    expect(screen.getByRole("group", { name: "Illustrative ATS audit preview" })).toBeVisible();
    expect(screen.getByRole("button", { name: "ATS Observer" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("shows the dark CTA card and opens the ATS preview from its action", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const heading = screen.getByRole("heading", { name: "Build a cleaner resume in minutes." });
    const cta = heading.closest("section") as HTMLElement;
    const atsLink = within(cta).getByRole("link", { name: "Run ATS Observer" });

    expect(cta).toHaveClass("bg-[#FAFAFA]", "py-12", "sm:py-16");
    expect(cta.querySelector(".vizify-cta-glow")).toBeInTheDocument();
    expect(atsLink).toHaveAttribute("href", "#experience");

    await user.click(atsLink);
    expect(screen.getByRole("tab", { name: "AI Chat & ATS" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("button", { name: "ATS Observer" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("lights up the hero grid around the pointer and clears it on leave", () => {
    render(<LaunchPage />);
    const hero = document.querySelector(".vizify-hero-grid") as HTMLElement;

    fireEvent.pointerMove(hero, { clientX: 120, clientY: 80 });
    expect(hero.style.getPropertyValue("--grid-x")).toBe("120px");
    expect(hero.style.getPropertyValue("--grid-y")).toBe("80px");
    expect(hero.style.getPropertyValue("--grid-spot-opacity")).toBe("1");

    fireEvent.pointerLeave(hero);
    expect(hero.style.getPropertyValue("--grid-spot-opacity")).toBe("0");
  });

  it("shows truthful availability in the workspace tools tabs", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const tools = screen.getByRole("tablist", { name: "Vizify workspace tools" });
    const aiTab = within(tools).getByRole("tab", { name: "AI Chat & ATS" });
    const buildTab = within(tools).getByRole("tab", { name: "Build & Style" });

    expect(buildTab).toHaveAttribute("aria-selected", "true");
    expect(aiTab).toHaveAttribute("aria-selected", "false");
    expect(buildTab.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(aiTab.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const buildPanel = screen.getByRole("tabpanel", { name: "Build & Style" });
    expect(buildPanel).toBeVisible();
    expect(
      within(buildPanel).getByRole("heading", { name: "Clean structure that never breaks." }),
    ).toBeInTheDocument();

    await user.click(aiTab);
    expect(aiTab).toHaveAttribute("aria-selected", "true");
    const panel = screen.getByRole("tabpanel", { name: "AI Chat & ATS" });
    expect(
      within(panel).getByRole("group", { name: "Illustrative AI rewrite preview" }),
    ).toBeVisible();
    expect(
      within(panel).getByText("Honest AI rewrites with posting receipts."),
    ).toBeInTheDocument();
    expect(within(panel).getByText(/planned flow/)).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Open AI Tailor Chat (in development)" }),
    ).toBeDisabled();
    expect(within(panel).getByText(/Example rewrite/)).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "ATS Observer" }));
    expect(
      within(panel).getByRole("group", { name: "Illustrative ATS audit preview" }),
    ).toBeVisible();
    expect(
      within(panel).getByText("Verify parser readability before applying."),
    ).toBeInTheDocument();
    expect(
      within(panel).getByText("Frontend Engineer JD · Example Parse Audit"),
    ).toBeInTheDocument();
    expect(within(panel).getByText("Preview only")).toBeInTheDocument();
    expect(
      within(panel).getByRole("button", { name: "Run ATS Observer (coming soon)" }),
    ).toBeDisabled();

    await user.click(buildTab);
    expect(buildTab).toHaveAttribute("aria-selected", "true");
    expect(buildPanel).toBeVisible();
  });

  it("keeps the data-flow view and its active CSV rows in sync with the selected version", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const dataControl = within(document.querySelector("#data-control") as HTMLElement);
    const csvCard = dataControl.getByRole("article", { name: "Structured CSV Data" });
    const productRow = within(csvCard).getByRole("checkbox", {
      name: "Include Product Analytics Intern in version",
    });
    const formCard = dataControl
      .getByText("Click any row in Node 2 to inspect it visually:")
      .closest("article");

    expect(dataControl.getByText("Input")).toBeInTheDocument();
    expect(dataControl.getByText("sync")).toBeInTheDocument();
    expect(dataControl.getByText("render")).toBeInTheDocument();
    expect(dataControl.getByText("Outputs")).toBeInTheDocument();
    expect(formCard).not.toBeNull();
    expect(csvCard).toHaveTextContent("3 / 4 rows active");
    expect(productRow).not.toBeChecked();
    expect(within(csvCard).getByRole("link", { name: /Open CSV/ })).toHaveAttribute(
      "href",
      "/editor",
    );

    await user.click(csvCard.querySelectorAll("tbody tr")[2]);
    expect(formCard).toHaveTextContent("CampusPulse Portal");

    await user.click(dataControl.getByRole("button", { name: /Product & Analytics/ }));
    expect(csvCard).toHaveTextContent("3 / 4 rows active");
    expect(productRow).toBeChecked();
  });

  it("keeps the workspace form, CSV, and resume preview in sync", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    for (const label of ["Master Resume", "CSV Source", "ATS Match"]) {
      expect(
        screen.getByRole("tab", { name: label }).querySelector("svg")?.getAttribute("aria-hidden"),
      ).toBe("true");
    }
    expect(screen.getByText("Click title or prompt to edit")).toHaveClass(
      "font-mono",
      "text-[11.5px]",
      "tabular-nums",
    );
    expect(screen.getByText("ananya_swe.csv")).toHaveClass("font-mono");

    const rewritePrompt = screen.getByRole("group", { name: "AI rewrite prompt" });
    expect(rewritePrompt).toHaveTextContent(
      "Tighten my Kestrel Analytics bullet for a Senior Frontend role using my resume facts.",
    );
    expect(rewritePrompt.querySelectorAll("img")).toHaveLength(2);
    const applyRewrite = screen.getByRole("button", { name: "Apply Rewrite" });
    expect(applyRewrite).toBeInTheDocument();
    expect(applyRewrite.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    const preview = within(document.querySelector(".vizify-preview-column") as HTMLElement);

    fireEvent.change(screen.getByRole("textbox", { name: "Candidate name" }), {
      target: { value: "Priya Sharma" },
    });
    expect(preview.getByRole("textbox", { name: "Candidate name" })).toHaveValue("Priya Sharma");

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

    const preview = within(document.querySelector(".vizify-preview-column") as HTMLElement);

    await user.click(screen.getByRole("button", { name: "Apply Rewrite" }));
    expect(screen.getByRole("button", { name: "Revert Rewrite" })).toBeInTheDocument();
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
    const shortcuts = within(screen.getByLabelText("Career workspace shortcuts"));
    expect(screen.getByLabelText("Career workspace shortcuts")).toHaveClass("min-[890px]:block");
    const csvShortcut = shortcuts.getByRole("button", {
      name: "Switch centerpiece to CSV Data view",
    });
    expect(csvShortcut).toHaveClass("cursor-pointer", "size-[60px]");
    expect(csvShortcut).toHaveAttribute("title", "Inspect live CSV data rows");
    expect(
      shortcuts.getByRole("button", { name: "Switch centerpiece to ATS Match view" }),
    ).toHaveClass("-left-8");
    const aiShortcut = shortcuts.getByRole("button", { name: "Toggle AI bullet rewrite" });
    expect(aiShortcut).toHaveClass("cursor-pointer", "size-[60px]");
    expect(aiShortcut).toHaveAttribute("title", "Apply honest AI bullet rewrite");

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
    expect(preview.getByText("Suggested via AI Prompt")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle AI bullet rewrite" }));
    expect(screen.getByRole("tab", { name: "Master Resume" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "View ATS structural match score" }),
    ).toHaveTextContent("94%");

    await user.click(screen.getByRole("tab", { name: "ATS Match" }));
    expect(preview.getByText("94%")).toBeInTheDocument();
    expect(preview.getByText("Verified (34% latency drop)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Toggle AI bullet rewrite" }));
    expect(
      screen.getByRole("button", { name: "View ATS structural match score" }),
    ).toHaveTextContent("74%");

    await user.click(screen.getByRole("tab", { name: "ATS Match" }));
    expect(preview.getByText("74%")).toBeInTheDocument();
  });

  it("matches the Build & Style reference and its interactive preview controls", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    const panel = screen.getByRole("tabpanel", { name: "Build & Style" });
    expect(within(panel).getByText("Dev Patel")).toBeInTheDocument();
    expect(document.querySelector(".vizify-hero-accent-line")).toHaveStyle({
      backgroundColor: "#2563eb",
    });
    expect(panel.querySelector(".vizify-hero-accent-line")).not.toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Modern Sans" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(panel).getByRole("link", { name: /Open Design Studio/ })).toHaveAttribute(
      "href",
      "/editor",
    );

    await user.click(within(panel).getByRole("button", { name: "Editorial Serif" }));
    expect(within(panel).getByRole("button", { name: "Editorial Serif" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(panel).getByText("Dev Patel")).toHaveAttribute(
      "style",
      expect.stringContaining("--font-fraunces"),
    );

    await user.click(within(panel).getByRole("button", { name: "Indigo accent" }));
    expect(within(panel).getByRole("button", { name: "Indigo accent" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(within(panel).getByText("Full-Stack Software Engineer")).toHaveStyle({
      color: "#4f46e5",
    });

    await user.click(within(panel).getByRole("button", { name: "+ Test Auto-Reflow" }));
    expect(within(panel).getByText("TransitPulse Live GTFS")).toBeInTheDocument();
    expect(within(panel).getByText("Auto-Reflowed")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "− Remove Project" }));
    expect(within(panel).queryByText("TransitPulse Live GTFS")).not.toBeInTheDocument();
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
