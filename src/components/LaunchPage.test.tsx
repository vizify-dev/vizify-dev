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

  it("hides AI features from the launch page while keeping available tools visible", () => {
    render(<LaunchPage />);
    expect(
      screen.queryByRole("tablist", { name: "Vizify workspace tools" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Clean structure that never breaks." }),
    ).toBeVisible();
    expect(document.body).not.toHaveTextContent(/AI Tailor|AI Resume Chat|ATS Observer/i);
    expect(screen.queryByRole("button", { name: /AI bullet rewrite/i })).not.toBeInTheDocument();
  });

  it("keeps the data-flow view and its active CSV rows in sync with the selected version", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const dataControl = within(document.querySelector("#data-control") as HTMLElement);
    const csvCard = dataControl.getByRole("article", { name: "Select Highlights" });
    const productRow = within(csvCard).getByRole("checkbox", {
      name: "Include Product Analytics Intern in version",
    });
    const formCard = dataControl.getByRole("article", { name: "Career Profile" });

    expect(
      dataControl.getByRole("heading", {
        name: /One career profile\.?\s*Every tailored resume\./,
      }),
    ).toBeInTheDocument();
    expect(dataControl.getByText("Resume_Final_v7_SWE.pdf")).toBeInTheDocument();
    expect(dataControl.getByText("Details")).toBeInTheDocument();
    expect(dataControl.getByText("tailor")).toBeInTheDocument();
    expect(dataControl.getByText("export")).toBeInTheDocument();
    expect(dataControl.getByText("PDFs")).toBeInTheDocument();
    expect(formCard).toHaveTextContent("Frontend Engineer");
    expect(csvCard).toHaveTextContent("3 / 4 items included");
    expect(productRow).not.toBeChecked();
    expect(within(csvCard).getByRole("link", { name: /Open Studio/ })).toHaveAttribute(
      "href",
      "/editor",
    );

    await user.click(csvCard.querySelectorAll("tbody tr")[2]);
    expect(formCard).toHaveTextContent("CampusPulse Portal");

    await user.click(dataControl.getByRole("button", { name: /Product & Analytics/ }));
    expect(csvCard).toHaveTextContent("3 / 4 items included");
    expect(productRow).toBeChecked();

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

  it("keeps the workspace form and tailored versions available without CSV, score, or prompt UI", async () => {
    render(<LaunchPage />);

    expect(screen.getByRole("tab", { name: "Master Resume" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "Tailored Versions" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "CSV Source" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "ATS Match" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "View ATS structural match score" }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Click title or prompt to edit")).toHaveClass(
      "font-mono",
      "text-[11.5px]",
      "tabular-nums",
    );
    expect(screen.queryByRole("group", { name: "AI rewrite prompt" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Apply Rewrite" })).not.toBeInTheDocument();
    const preview = within(document.querySelector(".vizify-preview-column") as HTMLElement);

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

  it("supports the editable resume bullet and role workspace shortcut", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const shortcuts = within(screen.getByLabelText("Career workspace shortcuts"));
    expect(screen.getByLabelText("Career workspace shortcuts")).toHaveClass("min-[890px]:block");
    const rolesShortcut = shortcuts.getByRole("button", {
      name: "Switch centerpiece to tailored role versions",
    });
    expect(rolesShortcut).toHaveClass("cursor-pointer", "size-[60px]");
    expect(rolesShortcut).toHaveAttribute("title", "View tailored resume versions");
    expect(
      shortcuts.queryByRole("button", { name: "Switch centerpiece to ATS Match view" }),
    ).not.toBeInTheDocument();
    expect(shortcuts.queryByRole("button", { name: /AI bullet rewrite/i })).not.toBeInTheDocument();

    const bullet = screen.getByRole("textbox", { name: "Primary experience bullet" });
    await user.clear(bullet);
    await user.type(bullet, "Shipped accessible product experiences.");
    expect(bullet).toHaveValue("Shipped accessible product experiences.");

    await user.click(rolesShortcut);
    expect(screen.getByRole("tab", { name: "Tailored Versions" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      screen.getByRole("button", { name: "Software Engineer resume version" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("3 role-tailored PDFs")).toBeInTheDocument();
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

    await user.click(within(panel).getByRole("button", { name: "+ Test Auto-Reflow" }));
    expect(within(panel).getByText("TransitPulse Live GTFS")).toBeInTheDocument();
    expect(within(panel).getByText("Auto-Reflowed")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "− Remove Project" }));
    expect(within(panel).queryByText("TransitPulse Live GTFS")).not.toBeInTheDocument();
  });

  it("opens one FAQ answer at a time", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const tailoredResumesQuestion = screen.getByRole("button", {
      name: "Can I create multiple tailored resumes from one profile?",
    });
    const featuresQuestion = screen.getByRole("button", {
      name: "What tools are available right now?",
    });
    const storageQuestion = screen.getByRole("button", {
      name: "Where is my resume saved, and do I need an account?",
    });

    expect(screen.getAllByRole("button", { name: /ATS score/ })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /Tailor Chat/ })).not.toBeInTheDocument();
    expect(tailoredResumesQuestion).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/Keep one master profile/)).toBeInTheDocument();

    await user.click(featuresQuestion);
    expect(featuresQuestion).toHaveAttribute("aria-expanded", "true");
    expect(tailoredResumesQuestion).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText(/Resume Builder, live preview, themes/)).toBeInTheDocument();

    await user.click(storageQuestion);
    expect(featuresQuestion).toHaveAttribute("aria-expanded", "false");
    expect(storageQuestion).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/saves directly in your browser/)).toBeInTheDocument();
  });
});
