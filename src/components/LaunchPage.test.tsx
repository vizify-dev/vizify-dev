// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SHORTLISTED_BLUEPRINTS } from "@/lib/resume/blueprints";
import LaunchPage from "./LaunchPage";

const mocks = vi.hoisted(() => ({
  user: null as { id: string; email: string; user_metadata: Record<string, string> } | null,
  listProjects: vi.fn(),
  createGuestProject: vi.fn(),
  routerPush: vi.fn(),
}));

vi.mock("@/app/hooks/useUser", () => ({
  useUser: () => ({ user: mocks.user, loading: false }),
}));

vi.mock("@/lib/cloud", () => ({
  listProjects: mocks.listProjects,
}));

vi.mock("@/lib/storage", () => ({
  createGuestProject: mocks.createGuestProject,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.routerPush }),
}));

vi.mock("@/lib/resume", () => ({
  buildResumeThumbnailDocument: (csv: string, css: string, layout?: string) =>
    `<html><head><style>${css}</style></head><body data-layout="${layout ?? ""}">${csv}<script>vizify:resume-thumbnail-height</script></body></html>`,
}));

beforeEach(() => {
  mocks.user = null;
  mocks.listProjects.mockReset().mockResolvedValue([]);
  mocks.createGuestProject.mockReset().mockReturnValue({ id: "draft-1" });
  mocks.routerPush.mockReset();
});

describe("Launch page interactions", () => {
  it("shows the signed-in workspace header and project count", async () => {
    mocks.user = {
      id: "user-1",
      email: "alex.morgan@vizify.dev",
      user_metadata: { full_name: "Alex Morgan" },
    };
    mocks.listProjects.mockResolvedValue([{ id: "one" }, { id: "two" }, { id: "three" }]);
    render(<LaunchPage />);

    expect(await screen.findByRole("link", { name: /Workspace \(3\)/ })).toBeVisible();
    expect(screen.getByText("AM")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Studio" })).toHaveAttribute("href", "/editor");
    expect(screen.getByRole("link", { name: "Projects" })).toHaveAttribute("href", "/dashboard");
    expect(screen.queryByRole("link", { name: "Sign in" })).not.toBeInTheDocument();
  });

  it("keeps the desktop and mobile navigation focused on the main sections", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const header = screen.getByRole("banner");
    const primaryNav = within(screen.getByRole("navigation", { name: "Primary" }));

    expect(header).toHaveClass("bg-black", "text-white");
    expect(screen.getByRole("button", { name: "Start Building Free" })).toHaveClass(
      "bg-uber-black",
    );
    expect(primaryNav.getByRole("link", { name: "Features" })).toHaveAttribute(
      "href",
      "#experience",
    );
    expect(primaryNav.getByRole("link", { name: "How It Works" })).toHaveAttribute(
      "href",
      "#data-control",
    );
    expect(primaryNav.getByRole("link", { name: "FAQ" })).toHaveAttribute("href", "#faq");
    expect(primaryNav.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      "/sign-in?next=%2Fdashboard",
    );
    await user.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const mobileNav = within(screen.getByRole("navigation", { name: "Mobile navigation" }));
    expect(mobileNav.getByRole("link", { name: "Features" })).toHaveAttribute(
      "href",
      "#experience",
    );
    expect(mobileNav.getByRole("link", { name: "How It Works" })).toHaveAttribute(
      "href",
      "#data-control",
    );
    expect(mobileNav.getByRole("link", { name: "FAQ" })).toHaveAttribute("href", "#faq");
    expect(mobileNav.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      "/sign-in?next=%2Fdashboard",
    );
  });

  it("opens the guided resume flow from the primary landing CTA", async () => {
    const user = userEvent.setup();
    render(<LaunchPage />);

    await user.click(screen.getByRole("button", { name: "Start Building Free" }));

    expect(screen.getByRole("dialog")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Let's set up your resume" })).toBeVisible();
  });

  it("keeps the landing page focused on the reference sections", () => {
    render(<LaunchPage />);
    expect(document.querySelector("#experience")).toBeInTheDocument();
    expect(document.querySelector("#templates")).not.toBeInTheDocument();
    expect(document.querySelector("#data-control")).toBeInTheDocument();
    expect(document.querySelector("#faq")).toBeInTheDocument();
    expect(document.querySelector("#create")).not.toBeInTheDocument();
    expect(document.querySelector("#improve")).not.toBeInTheDocument();
    expect(document.querySelector("#optimize")).not.toBeInTheDocument();
    expect(document.querySelector("#how-it-works")).not.toBeInTheDocument();
    expect(document.querySelector("#career-stages")).not.toBeInTheDocument();
    expect(document.querySelector("#roadmap")).not.toBeInTheDocument();
  });

  it("links every profession landing page from the homepage", () => {
    render(<LaunchPage />);
    const templates = screen.getByRole("region", { name: "Explore Resume Templates" });
    const links = within(templates).getAllByRole("link");

    expect(links).toHaveLength(SHORTLISTED_BLUEPRINTS.length);
    SHORTLISTED_BLUEPRINTS.forEach((blueprint) => {
      const slug = blueprint.id.replace(/^role-/, "");
      const link = within(templates).getByRole("link", {
        name: `${blueprint.title} resume template`,
      });

      expect(link).toHaveAttribute("href", `/templates/${slug}`);
      expect(link).toHaveTextContent(blueprint.title);
      expect(link).toHaveTextContent("Resume template");
    });
    expect(links.every((link) => link.getAttribute("href") !== "/templates")).toBe(true);
  });

  it("server-renders every profession landing page link", () => {
    const html = renderToStaticMarkup(<LaunchPage />);
    const hrefs =
      html.match(/href="\/templates\/[a-z0-9-]+"/g)?.map((href) => href.slice(6, -1)) ?? [];

    expect(hrefs).toHaveLength(SHORTLISTED_BLUEPRINTS.length);
    expect(new Set(hrefs).size).toBe(SHORTLISTED_BLUEPRINTS.length);
    SHORTLISTED_BLUEPRINTS.forEach((blueprint) => {
      const slug = blueprint.id.replace(/^role-/, "");
      expect(hrefs).toContain(`/templates/${slug}`);
    });
    expect(html).not.toContain('href="/templates"');
  });

  it("matches the dark footer navigation without unavailable AI or ATS links", () => {
    render(<LaunchPage />);
    const footerElement = screen.getByRole("contentinfo");
    const footer = within(footerElement);
    const workspaceHeading = footer.getByRole("heading", { name: "Workspace" });
    const workspace = within(workspaceHeading.parentElement as HTMLElement);
    const links = workspace.getAllByRole("link");

    expect(footerElement).toHaveClass("bg-black");
    expect(links.map((link) => link.textContent)).toEqual(["Resume Builder"]);
    expect(workspace.getByRole("link", { name: "Resume Builder" })).toHaveAttribute(
      "href",
      "/editor",
    );
    expect(workspace.queryByRole("link", { name: "CSV Mode" })).not.toBeInTheDocument();
    expect(
      footer.queryByRole("link", { name: /AI Tailor Chat|ATS Observer/ }),
    ).not.toBeInTheDocument();
  });

  it("shows the dark CTA card without an ATS Observer action", () => {
    render(<LaunchPage />);
    const heading = screen.getByRole("heading", { name: "Build a cleaner resume in minutes." });
    const cta = heading.closest("section") as HTMLElement;

    expect(cta).toHaveClass("bg-[#FAFAFA]", "py-12", "sm:py-16");
    expect(cta.querySelector(".vizify-cta-glow")).toBeInTheDocument();
    expect(
      within(cta).getByRole("button", { name: "Create Your Resume Free" }),
    ).toBeInTheDocument();
    expect(within(cta).queryByRole("link", { name: "Run ATS Observer" })).not.toBeInTheDocument();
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

  it("describes the live resume builder features on the launch page", () => {
    render(<LaunchPage />);
    expect(screen.getByRole("heading", { name: "Customize your resume layout." })).toBeVisible();
    expect(screen.getByText("Free browser-first resume builder")).toBeVisible();
    expect(screen.getByText(/guided editing, CSV and CSS/i)).toBeVisible();
    expect(screen.getByText(/PDF or HTML export/i)).toBeVisible();
  });

  it("shows sample resume content, themes, and profession starting points", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const dataControl = within(document.querySelector("#data-control") as HTMLElement);
    const csvCard = dataControl.getByRole("article", { name: "Sample CSV content" });
    const productRow = within(csvCard).getByRole("checkbox", {
      name: "Include Product Analytics Intern in sample CSV",
    });
    const formCard = dataControl.getByRole("article", { name: "Sample resume content" });

    expect(
      dataControl.getByRole("heading", {
        name: /Guided editing, CSV and CSS\.?\s*One live resume preview\./,
      }),
    ).toBeInTheDocument();
    expect(dataControl.getByText("Details")).toBeInTheDocument();
    expect(dataControl.getByText("edit")).toBeInTheDocument();
    expect(dataControl.getByText("preview")).toBeInTheDocument();
    expect(dataControl.getByText("Sample CSV")).toBeInTheDocument();
    expect(dataControl.getByRole("article", { name: "Resume themes" })).toHaveTextContent(
      /Plain[\s\S]*Ledger[\s\S]*Margin/,
    );
    expect(formCard).toHaveTextContent("Frontend Engineer");
    expect(csvCard).toHaveTextContent("3 / 4 sample rows selected");
    expect(productRow).not.toBeChecked();
    expect(within(csvCard).getByRole("link", { name: /Open CSV editor/ })).toHaveAttribute(
      "href",
      "/editor",
    );

    await user.click(csvCard.querySelectorAll("tbody tr")[2]);
    expect(formCard).toHaveTextContent("CampusPulse Portal");

    await user.click(productRow);
    expect(csvCard).toHaveTextContent("4 / 4 sample rows selected");
    expect(productRow).toBeChecked();

    const marginTheme = dataControl.getByRole("button", { name: /Margin/ });
    await user.click(marginTheme);
    expect(marginTheme).toHaveAttribute("aria-pressed", "true");

    const rolePresets = within(
      dataControl.getByRole("navigation", { name: "Jump in with a role preset" }),
    );
    const engineerPreset = rolePresets.getByRole("link", { name: /Software Engineer/ });
    expect(engineerPreset).toHaveAttribute("href", "/editor?profession=engineer");
    expect(engineerPreset).toHaveClass("hover:bg-black", "hover:text-white");
    expect(engineerPreset.querySelector("span")).toHaveClass("group-hover:text-white");
    expect(rolePresets.getByRole("link", { name: /Business & Growth/ })).toHaveAttribute(
      "href",
      "/editor?profession=growth",
    );
  });

  it("keeps the hero resume preview editable without extra workspace tabs", () => {
    render(<LaunchPage />);

    const preview = within(document.querySelector(".vizify-preview-column") as HTMLElement);
    expect(preview.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.getByText("Resume Preview")).toBeInTheDocument();
    expect(preview.getByRole("textbox", { name: "Target role" })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Candidate name" }), {
      target: { value: "Priya Sharma" },
    });
    expect(preview.getByRole("textbox", { name: "Candidate name" })).toHaveValue("Priya Sharma");

    expect(preview.getByText("Frontend Engineer")).toBeInTheDocument();
  });

  it("keeps the original resume bullet and selects theme suggestions", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const preview = within(document.querySelector(".vizify-preview-column") as HTMLElement);

    expect(
      preview.getByText(
        "Built reusable UI components and fixed frontend bugs for the analytics app.",
      ),
    ).toBeInTheDocument();

    const forestAccent = screen.getByRole("button", { name: "Forest Emerald theme" });
    await user.click(forestAccent);
    expect(forestAccent).toHaveAttribute("aria-pressed", "true");
  });

  it("supports editing the resume bullet and opening the resume editor", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const shortcuts = within(screen.getByLabelText("Resume builder shortcuts"));
    expect(screen.getByLabelText("Resume builder shortcuts")).toHaveClass("min-[890px]:block");
    expect(shortcuts.getByRole("link", { name: "Open PDF export" })).toHaveAttribute(
      "href",
      "/editor",
    );

    const bullet = screen.getByRole("textbox", { name: "Primary experience bullet" });
    await user.clear(bullet);
    await user.type(bullet, "Shipped accessible product experiences.");
    expect(bullet).toHaveValue("Shipped accessible product experiences.");
  });

  it("hides CSV and ATS controls from the hero workspace", () => {
    render(<LaunchPage />);
    const hero = document.querySelector(".vizify-hero-stage") as HTMLElement;
    expect(within(hero).queryByRole("tab", { name: "CSV Source" })).not.toBeInTheDocument();
    expect(within(hero).queryByRole("tab", { name: "ATS Match" })).not.toBeInTheDocument();
    expect(
      within(hero).queryByRole("button", { name: "View ATS structural match score" }),
    ).not.toBeInTheDocument();
    expect(
      within(hero).queryByRole("group", { name: "AI rewrite prompt" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("ATS Observer")).not.toBeInTheDocument();
  });

  it("shows the workspace demo and its interactive preview controls", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    const panel = document.querySelector("#experience") as HTMLElement;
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

    await user.click(within(panel).getByRole("button", { name: "+ Show sample project" }));
    expect(within(panel).getByText("TransitPulse Live GTFS")).toBeInTheDocument();
    expect(within(panel).getByText("Sample project")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "− Hide sample project" }));
    expect(within(panel).queryByText("TransitPulse Live GTFS")).not.toBeInTheDocument();
  });

  it("opens one FAQ answer at a time", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const editingQuestion = screen.getByRole("button", {
      name: "How can I edit my resume?",
    });
    const professionQuestion = screen.getByRole("button", {
      name: "Can I start with a profession-specific resume?",
    });
    const storageQuestion = screen.getByRole("button", {
      name: "Where is my resume saved, and do I need an account?",
    });

    expect(editingQuestion).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByText("Use guided editing or edit resume content directly with CSV and CSS."),
    ).toBeInTheDocument();

    await user.click(professionQuestion);
    expect(professionQuestion).toHaveAttribute("aria-expanded", "true");
    expect(editingQuestion).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.getByText(
        "Yes. Choose a profession-specific starting point, then customize the content and theme.",
      ),
    ).toBeInTheDocument();

    await user.click(storageQuestion);
    expect(professionQuestion).toHaveAttribute("aria-expanded", "false");
    expect(storageQuestion).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/your account details are stored remotely/)).toBeInTheDocument();
    const privacyAnswer = screen.getByText(/your account details are stored remotely/).closest("p");
    expect(
      within(privacyAnswer as HTMLElement).getByRole("link", { name: "Read the Privacy Policy" }),
    ).toHaveAttribute("href", "/privacy");
  });
});
