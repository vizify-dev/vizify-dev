"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import ResumeStartDialog from "@/components/ResumeStartDialog";
import { useUser } from "@/app/hooks/useUser";
import { listProjects } from "@/lib/cloud";
import { SHORTLISTED_BLUEPRINTS } from "@/lib/resume/blueprints";

function LandingLogo({
  onDark = false,
  size = "md",
}: {
  onDark?: boolean;
  size?: "sm" | "md" | "lg";
}) {
  return <Logo onDark={onDark} size={size} />;
}

function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 10h12M11 5l5 5-5 5" />
    </svg>
  );
}

function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let frame = 0;
    const updateProgress = () => {
      frame = 0;
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const nextProgress =
        scrollableHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollableHeight)) : 0;
      setProgress(nextProgress);
    };
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <span
      aria-hidden="true"
      className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-[#3f63ff] will-change-transform motion-safe:transition-transform motion-safe:duration-100 motion-safe:ease-linear"
      style={{ transform: `scaleX(${progress})` }}
    />
  );
}

function SectionHeading({
  eyebrow,
  title,
  copy,
  status,
  inverse = false,
}: {
  eyebrow: string;
  title: string;
  copy?: React.ReactNode;
  status?: string;
  inverse?: boolean;
}) {
  return (
    <div className="mx-auto max-w-[1180px] text-left">
      <div className="flex flex-wrap items-center gap-[10px]">
        <p className={`text-[13px] font-semibold ${inverse ? "text-[#a9b8ff]" : "text-[#3155c8]"}`}>
          {eyebrow}
        </p>
        {status && <span className="font-mono text-[11px] text-[#31826b]">{status}</span>}
      </div>
      <h2
        className={`mt-[12px] max-w-[900px] text-[36px] font-bold leading-[1.12] tracking-[-0.04em] sm:text-[44px] ${inverse ? "text-white" : "text-[#101827]"}`}
      >
        {title}
      </h2>
      {copy && (
        <p
          className={`mt-[18px] max-w-[980px] text-[16px] leading-7 sm:text-[18px] ${inverse ? "text-[#bbc3d4]" : "text-[#697386]"}`}
        >
          {copy}
        </p>
      )}
    </div>
  );
}

const DEMO_ACCENTS = [
  ["Linear Blue", "#2563eb"],
  ["Studio Indigo", "#4f46e5"],
  ["Forest Emerald", "#059669"],
  ["Obsidian Slate", "#334155"],
] as const;
const ORIGINAL_DEMO_BULLET =
  "Built reusable UI components and fixed frontend bugs for the analytics app.";
const PROFESSION_TEMPLATE_LINKS = SHORTLISTED_BLUEPRINTS.map((blueprint) => ({
  title: blueprint.title,
  href: `/templates/${blueprint.id.replace(/^role-/, "")}`,
}));

function WorkspaceShortcutIcon({
  name,
  size = "large",
}: {
  name:
    "resume" | "spreadsheet" | "shieldCheck" | "csv" | "projects" | "roles" | "jd" | "ats" | "pdf";
  size?: "tiny" | "small" | "large" | "tab";
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={
        size === "tab"
          ? "size-[14px]"
          : size === "tiny"
            ? "size-[12px]"
            : size === "small"
              ? "size-[16px]"
              : "size-6"
      }
      fill="none"
      stroke="currentColor"
      strokeWidth={size === "tab" ? 2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "resume" && (
        <>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h8M8 17h8" />
        </>
      )}
      {name === "spreadsheet" && (
        <>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h2M14 13h2M8 17h2M14 17h2" />
        </>
      )}
      {name === "shieldCheck" && (
        <>
          <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
          <path d="m9 12 2 2 4-4" />
        </>
      )}
      {name === "csv" && (
        <>
          <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
          <path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h2M14 13h2M8 17h2M14 17h2" />
        </>
      )}
      {name === "projects" && (
        <>
          <path d="M6 3v12M18 9a9 9 0 0 1-9 9" />
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="6" r="3" />
        </>
      )}
      {name === "roles" && (
        <>
          <path d="m12 3 8 4-8 4-8-4 8-4Z" />
          <path d="m4 11 8 4 8-4M4 15l8 4 8-4" />
        </>
      )}
      {name === "jd" && (
        <>
          <rect x="4" y="7" width="16" height="13" rx="2" />
          <path d="M9 7V5h6v2M4 12h16M10 12v2h4v-2" />
        </>
      )}
      {name === "ats" && (
        <>
          <path d="m12 3 7 3v5c0 4.5-2.8 7.5-7 10-4.2-2.5-7-5.5-7-10V6z" />
          <path d="m9 11 2 2 4-4" />
        </>
      )}
      {name === "pdf" && (
        <>
          <path d="M6 8V3h12v5M6 17H4V9h16v8h-2M6 14h12v7H6zM17 11h.01" />
        </>
      )}
    </svg>
  );
}

function DataFlowIcon({ stage }: { stage: "editor" | "csv" | "versions" }) {
  const color =
    stage === "editor"
      ? "bg-zinc-900 text-white"
      : stage === "csv"
        ? "bg-blue-600 text-white"
        : "bg-indigo-50 border border-indigo-200 text-indigo-600";

  return (
    <span
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-md ${color}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {stage === "editor" && (
          <>
            <path d="M6 3.5h8l4 4V20H6zM14 3.5V8h4" />
            <path d="M9 12h6M9 15h6" />
          </>
        )}
        {stage === "csv" && (
          <>
            <path d="M5 3.5h9l5 5V20H5zM14 3.5V9h5" />
            <path d="M8 12h8M8 15h8M11 12v5M15 12v5" />
          </>
        )}
        {stage === "versions" && (
          <>
            <path d="m12 4 8 4-8 4-8-4 8-4Z" />
            <path d="m4 12 8 4 8-4M4 16l8 4 8-4" />
          </>
        )}
      </svg>
    </span>
  );
}

function DataFlowConnector({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex items-center justify-center gap-2 py-1 text-blue-600 min-[900px]:flex-col min-[900px]:gap-0 min-[900px]:py-0"
    >
      <svg className="h-7 w-5 min-[900px]:hidden" viewBox="0 0 20 28" fill="none">
        <path d="M10 2 L10 23" stroke="currentColor" strokeWidth="1.75" strokeDasharray="3 3" />
        <path
          d="M6 19L10 24L14 19"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <svg className="hidden h-10 w-9 min-[900px]:block" viewBox="0 0 64 40" fill="none">
        <path
          d="M2 20 L56 20"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeDasharray="4 4"
          className="viz-dash-animate"
        />
        <path
          d="M52 15L58 20L52 25"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle className="viz-flow-dot" r="3" fill="#2563EB">
          <animateMotion dur="1.8s" repeatCount="indefinite" path="M2 20 L56 20" />
        </circle>
      </svg>
      <span className="whitespace-nowrap font-mono text-[10.5px] font-medium">{label}</span>
    </span>
  );
}

function WorkspaceDemo({
  accent,
  setAccent,
}: {
  accent: string;
  setAccent: (accent: string) => void;
}) {
  const [view, setView] = useState<"Master Resume" | "Tailored Versions">("Master Resume");
  const [selectedVersion, setSelectedVersion] = useState(0);
  const [profile, setProfile] = useState({
    name: "Ananya Sharma",
    role: "Frontend Software Engineer",
    company: "Kestrel Analytics",
    experience: ORIGINAL_DEMO_BULLET,
    skills: "React, TypeScript, Tailwind CSS, GraphQL, Playwright",
  });
  const updateProfile = (key: keyof typeof profile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value }));
  };
  const orbitActions = [
    {
      label: "Roles",
      accessibleName: "Switch centerpiece to tailored role versions",
      title: "View tailored resume versions",
      icon: "roles",
      position: "-left-8 top-16",
      rotation: "rotate-[-6deg]",
      shape: "rounded-2xl",
      appearance: "border-blue-200 bg-white text-blue-600",
      active: view === "Tailored Versions",
      activeAppearance: "",
      onClick: () => setView("Tailored Versions"),
    },
    {
      label: "",
      accessibleName: "Show selected projects",
      title: "Switch to selected projects",
      icon: "projects",
      position: "-left-8 top-[42%]",
      rotation: "rotate-[7deg]",
      shape: "rounded-full",
      appearance: "border-[#111827] bg-[#111827] text-white",
      active: view === "Master Resume",
      activeAppearance: "",
      onClick: () => setView("Master Resume"),
    },
  ] as const;

  return (
    <div className="vizify-hero-stage relative mx-auto mt-[52px] w-full max-w-[900px] pb-[70px]">
      <div
        aria-label="Career workspace shortcuts"
        className="pointer-events-none absolute inset-x-0 top-[18px] z-20 hidden h-[calc(100%-70px)] min-[890px]:block"
      >
        {orbitActions.map((action) => (
          <button
            key={action.accessibleName}
            type="button"
            aria-label={action.accessibleName}
            title={action.title}
            aria-pressed={action.active}
            onClick={action.onClick}
            className={`pointer-events-auto absolute ${action.position} ${action.rotation} ${action.shape} ${action.appearance} ${action.active ? action.activeAppearance : ""} grid size-[60px] place-items-center border shadow-[0_16px_38px_-14px_rgba(9,9,11,0.18)] transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-30 hover:border-zinc-300 motion-safe:hover:scale-[1.18] motion-safe:hover:rotate-0 cursor-pointer lg:size-[68px]`}
          >
            <span className="flex flex-col items-center gap-[2px] leading-none">
              <WorkspaceShortcutIcon name={action.icon} />
              {action.label && (
                <span className="text-[8px] font-bold tracking-[0.04em] opacity-80">
                  {action.label}
                </span>
              )}
            </span>
          </button>
        ))}
        <Link
          href="/editor"
          aria-label="Open PDF export"
          title="Open PDF export"
          className="pointer-events-auto absolute -right-9 bottom-24 grid size-[60px] rotate-[5deg] place-items-center rounded-2xl border border-zinc-200/90 bg-white text-[#606b79] shadow-[0_16px_38px_-14px_rgba(9,9,11,0.18)] transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:z-30 hover:border-zinc-300 motion-safe:hover:scale-[1.18] motion-safe:hover:rotate-0 cursor-pointer lg:size-[68px]"
        >
          <span className="flex flex-col items-center gap-[2px] leading-none">
            <WorkspaceShortcutIcon name="pdf" />
            <span className="text-[8px] font-bold tracking-[0.04em] text-[#697386]">Export</span>
          </span>
        </Link>
      </div>

      <div className="vizify-workspace relative mx-auto mt-0 w-full max-w-[700px] overflow-hidden rounded-[26px] border border-[#dde4ef] bg-white text-left shadow-[0_38px_96px_-32px_rgba(9,9,11,0.22)] ring-1 ring-black/[0.04]">
        <div
          className="relative flex min-h-[54px] flex-wrap items-center justify-between gap-2 border-b border-[#e7ebf2] px-[24px] py-[7px]"
          style={{
            background: `linear-gradient(105deg, ${accent}12 0%, #fafafa 52%, #fff 100%)`,
          }}
        >
          <div
            aria-hidden="true"
            className="vizify-hero-accent-line absolute inset-x-0 top-0 h-[2px]"
            style={{ backgroundColor: accent }}
          />
          <span className="text-[12px] font-medium text-[#697386]">
            <span className="mr-2 inline-flex align-middle" style={{ color: accent }}>
              <WorkspaceShortcutIcon name="pdf" size="tiny" />
            </span>
            <span className="font-mono text-[#273244]">Resume Preview</span>
            <span className="mx-2 text-[#a1a1aa]">·</span>
            <span className="font-mono">US Letter</span>
          </span>
          <div className="flex items-center gap-[8px]">
            <div
              role="group"
              aria-label="Resume accent theme"
              className="flex items-center gap-[6px]"
            >
              {DEMO_ACCENTS.map(([name, color]) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`${name} theme`}
                  aria-pressed={accent === color}
                  onClick={() => setAccent(color)}
                  className={`size-[14px] rounded-full transition-transform ${
                    accent === color
                      ? "scale-[1.15] ring-2 ring-offset-2 ring-[#111827]"
                      : "opacity-65 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <Link
              href="/editor"
              aria-label="Open Studio Workspace for PDF export"
              className="rounded-[7px] bg-[#111827] px-[12px] py-[8px] text-[12px] font-semibold text-white"
            >
              Full Editor ↗
            </Link>
          </div>
        </div>

        <div className="vizify-workspace-grid">
          <div className="vizify-preview-column min-w-0 px-[16px] pb-[56px] pt-[20px] sm:px-[36px] sm:pb-[72px] sm:pt-[28px]">
            <div className="flex items-center gap-[12px]">
              <span
                className="grid size-[34px] shrink-0 place-items-center rounded-[10px] text-[14px] font-bold text-white"
                style={{ backgroundColor: accent }}
              >
                {profile.name.trim().charAt(0).toUpperCase() || "A"}
              </span>
              <div className="min-w-0">
                <input
                  aria-label="Candidate name"
                  value={profile.name}
                  onChange={(event) => updateProfile("name", event.target.value)}
                  className="w-full min-w-0 -ml-[4px] rounded-md border-0 bg-transparent px-[4px] text-[22px] font-bold tracking-[-0.03em] outline-none focus:ring-1 focus:ring-[#b8c7fb] sm:text-[32px]"
                />
                <input
                  aria-label="Target role"
                  value={profile.role}
                  onChange={(event) => updateProfile("role", event.target.value)}
                  className="mt-[4px] ml-[4px] w-full min-w-0 border-0 bg-transparent text-[13px] font-normal text-[#697386] outline-none focus:ring-1 focus:ring-[#b8c7fb] sm:text-[14px]"
                />
              </div>
            </div>
            <div
              role="tablist"
              aria-label="Hero workspace view"
              className="mt-5 flex flex-wrap items-center gap-[5px] border-b border-[#e7ebf2] pb-3.5 sm:mt-6 sm:pb-4"
            >
              {(["Master Resume", "Tailored Versions"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={view === item}
                  onClick={() => setView(item)}
                  className={`flex min-h-[36px] shrink-0 items-center gap-[6px] whitespace-nowrap rounded-[8px] px-[10px] py-[6px] text-[12.5px] font-medium transition-colors sm:px-[12px] sm:text-[13px] ${view === item ? "bg-[#f1f2f4] text-[#202733]" : "text-[#7b8493] hover:bg-[#f8fafc] hover:text-[#202733]"}`}
                >
                  <span aria-hidden="true">
                    {item === "Master Resume" ? (
                      <WorkspaceShortcutIcon name="resume" size="tab" />
                    ) : (
                      <WorkspaceShortcutIcon name="roles" size="tab" />
                    )}
                  </span>
                  {item}
                </button>
              ))}
              <span className="hidden font-mono text-[11.5px] text-zinc-400 tabular-nums sm:inline">
                {view === "Tailored Versions"
                  ? "3 role-tailored PDFs"
                  : "Click title or prompt to edit"}
              </span>
            </div>
            {view === "Tailored Versions" && (
              <div className="vizify-tab-panel mt-4 space-y-3">
                <p className="text-[12px] text-[#697386]">
                  Role-specific resumes generated from {profile.name}&apos;s profile:
                </p>
                <div className="rounded-[12px] border border-[#e1e5eb] bg-white">
                  {careerVersions.map((version, index) => (
                    <button
                      key={version.name}
                      type="button"
                      aria-label={`${version.name} resume version`}
                      aria-pressed={selectedVersion === index}
                      onClick={() => setSelectedVersion(index)}
                      className={`relative flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-all duration-200 hover:z-10 hover:scale-[1.015] hover:bg-zinc-50 hover:shadow-xs first:rounded-t-[12px] last:rounded-b-[12px] ${
                        index > 0 ? "border-t border-[#edf0f4]" : ""
                      } ${selectedVersion === index ? "bg-[#f8faff]" : "bg-white"}`}
                    >
                      <span className="min-w-0">
                        <span className="block text-[13px] font-semibold text-[#202733]">
                          {version.name}
                        </span>
                        <span className="mt-0.5 block truncate text-[11.5px] text-[#697386]">
                          {version.focus}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block font-mono text-[11px] font-semibold text-blue-600">
                          {version.filename}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {view === "Master Resume" && (
              <div className="vizify-preview-stage vizify-tab-panel mt-4">
                <article
                  className="vizify-resume-sheet mx-auto min-h-[218px] w-full max-w-[640px] bg-[#fff] px-0 py-[14px]"
                  style={{ "--resume-accent": accent } as React.CSSProperties}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-[10px] gap-y-[4px]">
                    <p className="text-[15px] font-semibold text-[#202733]">
                      {profile.company}{" "}
                      <span className="ml-[4px] text-[13px] font-normal text-[#697386]">
                        Frontend Engineer
                      </span>
                    </p>
                    <span className="shrink-0 text-[12px] font-medium text-[#697386]">
                      2024 – Present
                    </span>
                  </div>
                  <div className="mt-[10px] rounded-[12px] bg-[#fafafa] px-[14px] py-[10px] text-[14px] leading-[1.55] text-[#3f3f46]">
                    <textarea
                      aria-label="Primary experience bullet"
                      rows={2}
                      value={profile.experience}
                      onChange={(event) => updateProfile("experience", event.target.value)}
                      className="w-full resize-none border-none bg-transparent leading-[1.55] outline-none"
                    />
                  </div>
                  <div className="mt-[16px] flex flex-wrap items-baseline justify-between gap-x-[10px] gap-y-[4px] border-t border-[#edf0f4] pt-[14px]">
                    <p className="min-w-0 text-[14.5px] font-medium text-[#202733]">
                      CampusPulse{" "}
                      <span className="text-[13px] font-normal text-[#697386]">
                        Fullstack Event Platform · 1,200+ weekly active students
                      </span>
                    </p>
                    <span className="shrink-0 font-mono text-[12px] text-[#697386]">2025</span>
                  </div>
                  <div className="mt-[17px] flex flex-wrap items-baseline justify-between gap-[8px] border-t border-[#edf0f4] pt-[14px]">
                    <p className="text-[13.5px] font-medium text-[#697386]">Core Skills</p>
                    <p className="min-w-0 text-[13.5px] text-[#4c5668]">
                      {profile.skills.replaceAll(", ", " · ")}
                    </p>
                  </div>
                </article>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateCardDemo() {
  const [accent, setAccent] = useState("#2563eb");
  const [fontPreset, setFontPreset] = useState<"Modern Sans" | "Editorial Serif">("Modern Sans");
  const [autoReflow, setAutoReflow] = useState(false);
  const accents = [
    ["Blue", "#2563eb"],
    ["Indigo", "#4f46e5"],
    ["Emerald", "#059669"],
    ["Ink", "#18181b"],
  ] as const;

  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 lg:grid-cols-12">
      <div className="flex flex-col justify-between gap-6 border-b border-zinc-200 bg-white p-6 sm:p-8 lg:col-span-5 lg:border-b-0 lg:border-r">
        <div>
          <h3 className="text-[20px] font-bold tracking-[-0.025em] text-zinc-950 sm:text-[22px]">
            Clean structure that never breaks.
          </h3>
          <p className="mt-2.5 text-[14px] leading-relaxed text-zinc-600">
            Fill simple guided fields and switch colors or typography in one click. Add a project
            and margins reflow automatically—ready for crisp A4 or US Letter PDF export.
          </p>
          <div className="mt-5 space-y-4">
            <div role="group" aria-label="Accent color">
              <span className="mb-2 block text-[11.5px] font-medium text-zinc-500">
                Accent color
              </span>
              <div className="flex flex-wrap gap-2">
                {accents.map(([label, color]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={accent === color}
                    aria-label={`${label} accent`}
                    onClick={() => setAccent(color)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                      accent === color
                        ? "border-zinc-900 bg-zinc-900 text-white"
                        : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="group"
                aria-label="Typography preset"
                className="inline-flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 text-[12px] font-medium"
              >
                {(["Modern Sans", "Editorial Serif"] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={fontPreset === preset}
                    onClick={() => setFontPreset(preset)}
                    className={`cursor-pointer rounded-md px-3 py-1 ${
                      fontPreset === preset ? "bg-white text-zinc-950 shadow-2xs" : "text-zinc-600"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-pressed={autoReflow}
                onClick={() => setAutoReflow((current) => !current)}
                className="cursor-pointer rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-[12px] font-medium text-zinc-800 transition-colors hover:border-zinc-900"
              >
                {autoReflow ? "− Remove Project" : "+ Test Auto-Reflow"}
              </button>
            </div>
          </div>
        </div>
        <Link
          href="/editor"
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 self-start whitespace-nowrap rounded-lg bg-zinc-900 px-5 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-zinc-800 sm:w-auto"
        >
          Open Design Studio <ArrowIcon />
        </Link>
      </div>

      <div className="vizify-workspace-dots flex items-center justify-center p-4 sm:p-7 lg:col-span-7">
        <article className="w-full rounded border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
          <div
            className="border-b-2 pb-3.5 transition-colors duration-300"
            style={{ borderColor: accent }}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p
                className="text-[20px] font-bold tracking-[-0.02em] text-zinc-950"
                style={{
                  fontFamily:
                    fontPreset === "Editorial Serif"
                      ? "var(--font-fraunces), Georgia, serif"
                      : undefined,
                }}
              >
                Dev Patel
              </p>
              <span className="font-mono text-[10.5px] text-zinc-500">
                Toronto · dev@vizify.dev
              </span>
            </div>
            <p
              className="mt-0.5 text-[12.5px] font-semibold transition-colors"
              style={{ color: accent }}
            >
              Full-Stack Software Engineer
            </p>
          </div>
          <div className="mt-4">
            <p
              className="mb-2 border-b border-zinc-100 pb-1 text-[10px] font-bold uppercase tracking-[0.09em]"
              style={{ color: accent }}
            >
              Experience
            </p>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[12.5px] font-semibold text-zinc-950">
                Software Engineer · Veridian Labs
              </p>
              <span className="shrink-0 font-mono text-[10.5px] text-zinc-500">2024 – Present</span>
            </div>
            <p className="mt-1.5 text-[12px] leading-relaxed text-zinc-600">
              Reduced analytics query latency by 42% using materialized PostgreSQL rollups and
              incremental client caching.
            </p>
          </div>
          <div className="mt-4">
            <p
              className="mb-2 border-b border-zinc-100 pb-1 text-[10px] font-bold uppercase tracking-[0.09em]"
              style={{ color: accent }}
            >
              Projects
            </p>
            <p className="text-[12.5px] font-semibold text-zinc-950">OpenMetrics CLI</p>
            <p className="mt-0.5 text-[12px] leading-relaxed text-zinc-600">
              Schema validator and CSV diff utility with 840+ developer installs.
            </p>
            {autoReflow && (
              <div className="mt-4 border-t border-zinc-100 pt-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-[12.5px] font-semibold text-zinc-950">
                    TransitPulse Live GTFS
                  </p>
                  <span className="font-mono text-[10px] text-zinc-500">Auto-Reflowed</span>
                </div>
                <p className="mt-0.5 text-[12px] leading-relaxed text-zinc-600">
                  Real-time commuter delay map handling 12k route pings/minute with margins
                  preserved automatically.
                </p>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}

const csvCareerRows = [
  {
    role: "Frontend Engineer",
    organization: "Kestrel Analytics",
    highlight: "Built 34 accessible React UI primitives shared across 4 dashboards.",
  },
  {
    role: "Product Analytics Intern",
    organization: "Northstar Retail",
    highlight: "Automated weekly cohort funnel reports in SQL and Python for PM reviews.",
  },
  {
    role: "Creator & Lead",
    organization: "CampusPulse Portal",
    highlight: "Engineered full-stack registration flow serving 1,200+ students across 14 clubs.",
  },
  {
    role: "B.Tech Computer Science",
    organization: "NIT Surathkal",
    highlight: "Coursework: Distributed Systems, HCI, Database Internals, Statistics.",
  },
];

const careerVersions = [
  {
    name: "Software Engineer",
    focus: "Kestrel Analytics · UI Library & Systems",
    filename: "ananya_swe.pdf",
    rows: ["Frontend Engineer", "Creator & Lead", "B.Tech Computer Science"],
  },
  {
    name: "Product & Analytics",
    focus: "Growth funnels · Cross-functional metrics",
    filename: "ananya_pm.pdf",
    rows: ["Product Analytics Intern", "Creator & Lead", "B.Tech Computer Science"],
  },
  {
    name: "Campus & Projects",
    focus: "CampusPulse Portal · Coursework highlights",
    filename: "ananya_campus.pdf",
    rows: ["Creator & Lead", "B.Tech Computer Science"],
  },
];

const footerTargets: Record<string, string> = {
  "Product Tour": "#experience",
  "How It Works": "#data-control",
  FAQ: "#faq",
  Privacy: "/privacy",
  "Terms of Use": "/terms",
};

function ProductHuntBanner() {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div className="relative bg-[#1a1a1a] font-[family-name:var(--font-plus-jakarta)] text-[13px] text-white">
      <a
        href="https://www.producthunt.com/products/vizify-2?launch=vizify-2"
        target="_blank"
        rel="noopener noreferrer"
        className="flex cursor-pointer items-center justify-center gap-[10px] px-[16px] py-[9px] text-center hover:bg-white/5 sm:px-[40px]"
      >
        <span
          aria-hidden="true"
          className="flex size-[18px] shrink-0 items-center justify-center rounded-full bg-[#da552f] text-[10px] font-bold text-white"
        >
          P
        </span>
        <span className="text-white/85">
          Vizify is live on Product Hunt &mdash; support our launch &amp; share what career tools
          you want next
        </span>
        <span className="shrink-0 font-semibold text-[#da552f]">View launch ↗</span>
      </a>
      <button
        type="button"
        aria-label="Dismiss Product Hunt banner"
        onClick={() => setDismissed(true)}
        className="absolute right-[12px] top-1/2 -translate-y-1/2 cursor-pointer text-white/40 transition-colors hover:text-white sm:right-[20px]"
      >
        ×
      </button>
    </div>
  );
}

export default function LaunchPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [resumeStartOpen, setResumeStartOpen] = useState(false);
  const [workspaceProjects, setWorkspaceProjects] = useState<{
    userId: string;
    count: number;
  } | null>(null);
  const [heroAccent, setHeroAccent] = useState("#2563eb");
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [selectedCsvRow, setSelectedCsvRow] = useState(0);
  const [enabledCsvRows, setEnabledCsvRows] = useState<string[]>(careerVersions[0].rows);
  const [activeCareerVersion, setActiveCareerVersion] = useState(0);
  const { user } = useUser();
  const userId = user?.id;
  const projectsHref = user ? "/dashboard" : "/sign-in?next=%2Fdashboard";
  const projectCount =
    workspaceProjects && workspaceProjects.userId === userId ? workspaceProjects.count : null;
  const displayName =
    (typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
    (typeof user?.user_metadata?.name === "string" && user.user_metadata.name) ||
    user?.email?.split("@")[0] ||
    "Account";
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase() || "U";
  useEffect(() => {
    if (!userId) return;
    let active = true;
    listProjects(userId)
      .then((projects) => {
        if (active) setWorkspaceProjects({ userId, count: projects.length });
      })
      .catch((error) => {
        console.error("Could not load landing page project count", error);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <div
      id="top"
      className="vizify-landing relative min-h-screen overflow-x-clip bg-paper text-ink"
    >
      <ProductHuntBanner />
      <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between border-b border-white/10 bg-black px-[16px] font-[family-name:var(--font-plus-jakarta)] text-white backdrop-blur-md sm:px-[40px]">
        <Link href="/" aria-label="Vizify home" className="relative z-10">
          <LandingLogo onDark />
        </Link>

        <nav
          aria-label="Primary"
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-[28px] text-[13px] font-medium text-white/85 md:flex"
        >
          <a href="#experience" className="hover:text-white">
            Features
          </a>
          <a href="#data-control" className="hover:text-white">
            How It Works
          </a>
          <a href="#faq" className="hover:text-white">
            FAQ
          </a>
          <Link href={projectsHref} className="hover:text-white">
            Projects
          </Link>
        </nav>
        <div className="relative z-10 hidden items-center gap-[12px] text-[13px] font-medium text-white md:flex">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-[9px] rounded-[8px] px-[8px] py-[7px] transition-colors hover:bg-white/10"
              >
                <span className="grid size-[24px] place-items-center rounded-[6px] bg-white text-[11px] font-semibold text-black">
                  {initials}
                </span>
                <span>Workspace{projectCount !== null ? ` (${projectCount})` : ""}</span>
              </Link>
              <Link
                href="/editor"
                className="inline-flex items-center gap-[7px] rounded-[8px] bg-white px-[16px] py-[9px] font-semibold text-[#111827] transition-colors hover:bg-[#f1f1f1]"
              >
                Open Studio <span aria-hidden="true">→</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/sign-in?next=%2Fdashboard"
                className="rounded-[8px] px-[12px] py-[9px] text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uber-accent"
              >
                Sign in
              </Link>
              <button
                type="button"
                onClick={() => setResumeStartOpen(true)}
                className="inline-flex cursor-pointer items-center gap-[7px] rounded-[8px] bg-white px-[16px] py-[9px] font-semibold text-black transition-colors hover:bg-[#f1f1f1]"
              >
                Start free <span aria-hidden="true">→</span>
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-[36px] cursor-pointer place-items-center rounded-[10px] border border-white/15 bg-white/5 text-white transition-colors hover:bg-white/10 md:hidden"
        >
          <MenuIcon />
        </button>

        {/*
          Keep the drawer mounted; animate grid-template-rows + opacity so links
          are hidden from keyboard/AT when closed via aria-hidden + inert.
        */}
        <div
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          className={`absolute right-[16px] top-[58px] z-50 grid w-[calc(100%-32px)] max-w-[240px] transition-[grid-template-rows,opacity] duration-200 ease-out motion-safe:transition-[grid-template-rows,opacity] sm:right-[40px] md:hidden ${
            menuOpen
              ? "grid-rows-[1fr] opacity-100"
              : "pointer-events-none grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <nav
              aria-label="Mobile navigation"
              className={`rounded-[12px] border border-white/15 bg-[#111] p-[10px] text-white shadow-[0_16px_40px_rgba(24,24,27,0.12)] transition-transform duration-200 ease-out motion-safe:transition-transform ${
                menuOpen ? "translate-y-0" : "-translate-y-2"
              }`}
            >
              <div className="grid gap-[3px]">
                {[
                  ["Features", "#experience"],
                  ["How It Works", "#data-control"],
                  ["FAQ", "#faq"],
                  ["Projects", projectsHref],
                ].map(([label, target]) => (
                  <Link
                    key={label}
                    href={target}
                    className="rounded-[8px] px-[12px] py-[10px] text-[14px] font-medium text-white/85 hover:bg-white/10"
                    onClick={() => setMenuOpen(false)}
                  >
                    {label}
                  </Link>
                ))}
              </div>
              <div className="mt-[8px] flex gap-[8px] border-t border-white/15 pt-[10px]">
                {user && (
                  <Link
                    href="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-[8px] border border-white/15 px-[10px] py-[9px] text-center text-[13px] font-semibold"
                  >
                    Workspace{projectCount !== null ? ` (${projectCount})` : ""}
                  </Link>
                )}
                {!user && (
                  <Link
                    href="/sign-in?next=%2Fdashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-[8px] border border-white/20 px-[10px] py-[9px] text-center text-[13px] font-semibold"
                  >
                    Sign in
                  </Link>
                )}
                {user ? (
                  <Link
                    href="/editor"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-[8px] bg-white px-[10px] py-[9px] text-center text-[13px] font-semibold text-black"
                  >
                    Open Studio
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setResumeStartOpen(true);
                    }}
                    className="flex-1 cursor-pointer rounded-[8px] bg-white px-[10px] py-[9px] text-center text-[13px] font-semibold text-black"
                  >
                    Get Started
                  </button>
                )}
              </div>
            </nav>
          </div>
        </div>
        <ScrollProgressBar />
      </header>

      <main className="font-[family-name:var(--font-plus-jakarta)]">
        <section
          className="vizify-hero-grid hero-accent-scope relative overflow-hidden bg-[#fafafa] px-[16px] pb-[96px] pt-[80px] text-center font-[family-name:var(--font-plus-jakarta)] sm:px-[40px]"
          style={{ "--hero-accent": `${heroAccent}14` } as React.CSSProperties}
          onPointerMove={(event) => {
            const bounds = event.currentTarget.getBoundingClientRect();
            event.currentTarget.style.setProperty("--grid-x", `${event.clientX - bounds.left}px`);
            event.currentTarget.style.setProperty("--grid-y", `${event.clientY - bounds.top}px`);
            event.currentTarget.style.setProperty("--grid-spot-opacity", "1");
          }}
          onPointerLeave={(event) => {
            event.currentTarget.style.setProperty("--grid-spot-opacity", "0");
          }}
        >
          <div
            aria-hidden="true"
            className="vizify-hero-grid-spotlight pointer-events-none absolute inset-0 z-0"
          />
          <div className="relative z-10">
            <p className="text-[14px] font-semibold sm:text-[15px]" style={{ color: heroAccent }}>
              Build. Improve. Tailor. Get noticed.
            </p>
            <h1 className="mx-auto mt-[18px] max-w-[560px] text-[34px] font-bold leading-[1.04] tracking-[-0.055em] text-black sm:text-[40px] md:max-w-[640px] md:text-[52px]">
              Your career deserves
              <br />
              more than a resume.
            </h1>
            <p className="mx-auto mt-[22px] max-w-[560px] text-[16px] leading-[1.55] text-[#545454] sm:text-[18px]">
              One career profile that connects your experience, ATS checks, and role-specific
              tailoring—ready to export cleanly whenever opportunity knocks.
            </p>
            <div className="mt-[30px] flex flex-col items-center justify-center gap-[12px] sm:flex-row">
              <button
                type="button"
                onClick={() => setResumeStartOpen(true)}
                className="flex h-[48px] w-full cursor-pointer items-center justify-center gap-[12px] rounded-[8px] bg-uber-black px-[18px] text-[14px] font-semibold text-uber-white shadow-uber-sm transition-colors hover:bg-uber-inverse-hover sm:w-auto sm:min-w-[200px]"
              >
                Start Building Free <ArrowIcon />
              </button>
              <Link
                href="#data-control"
                className="flex h-[48px] w-full items-center justify-center rounded-[8px] bg-uber-surface-alt px-[18px] text-[14px] font-semibold text-uber-ink transition-colors hover:bg-uber-bg sm:w-auto sm:min-w-[160px]"
              >
                See How It Works
              </Link>
            </div>
            <WorkspaceDemo accent={heroAccent} setAccent={setHeroAccent} />
          </div>
        </section>

        <section
          id="experience"
          className="border-b border-zinc-200 bg-white px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
        >
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div className="max-w-xl">
                <p className="text-[12.5px] font-semibold tracking-wide text-blue-600">
                  All tools live in your browser
                </p>
                <h2 className="mt-2 text-[clamp(1.75rem,3.2vw,2.45rem)] leading-[1.1] font-bold tracking-[-0.03em] text-balance text-zinc-950">
                  Everything you need in one workspace.
                </h2>
              </div>
            </div>

            <div className="mt-8">
              <CreateCardDemo />
            </div>
          </div>
        </section>

        <section
          id="data-control"
          className="vizify-workspace-dots relative overflow-hidden border-b border-zinc-200 bg-[#fafafa] px-4 py-10 text-zinc-950 sm:px-6 sm:py-14 lg:px-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#fafafa] via-[#fafafa]/40 to-transparent"
          />
          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="mb-6 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[12px] font-semibold tracking-wide text-blue-600">
                  Write once, tailor for every role
                </span>
                <span className="font-mono text-[10px] font-medium tracking-tight text-emerald-700">
                  Available Now
                </span>
              </div>
              <h2 className="mt-2 text-[clamp(1.75rem,3.2vw,2.25rem)] leading-[1.08] font-bold tracking-[-0.04em] text-balance text-zinc-950">
                One career profile.
                <br />
                Every tailored resume.
              </h2>
              <p className="mt-2.5 max-w-3xl text-[13px] leading-relaxed text-zinc-600">
                Keep all your roles, projects, and education in one place instead of juggling{" "}
                <code className="rounded border border-zinc-200 bg-zinc-100 px-1 py-0.5 font-mono text-[11px] font-medium text-zinc-900">
                  Resume_Final_v7_SWE.pdf
                </code>{" "}
                copies. Choose which highlights fit each application and export a clean PDF without
                reformatting.
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white/90 p-3 shadow-xs backdrop-blur-md sm:p-4">
              <div className="grid grid-cols-1 items-stretch gap-3 min-[900px]:grid-cols-[minmax(0,1fr)_56px_minmax(0,1.8fr)_56px_minmax(0,1fr)] min-[900px]:gap-0">
                <article
                  aria-label="Career Profile"
                  className="flex min-w-0 flex-col rounded-lg border border-zinc-200 bg-zinc-50/90 p-3 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <DataFlowIcon stage="editor" />
                      <span className="truncate text-[13px] font-semibold text-zinc-950">
                        1. Career Profile
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-blue-600">Details</span>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
                    Click any experience in Step 2 to inspect it.
                  </p>
                  <div className="mt-2 space-y-2">
                    <div className="rounded-md border border-zinc-200 bg-white px-2.5 py-2">
                      <span className="block text-[10px] font-medium leading-4 text-zinc-500">
                        Role
                      </span>
                      <span className="block truncate text-[12px] leading-5 font-semibold text-zinc-950">
                        {csvCareerRows[selectedCsvRow].role}
                      </span>
                    </div>
                    <div className="rounded-md border border-zinc-200 bg-white px-2.5 py-2">
                      <span className="block text-[10px] font-medium leading-4 text-zinc-500">
                        Organization
                      </span>
                      <span className="block truncate text-[12px] leading-5 font-semibold text-zinc-950">
                        {csvCareerRows[selectedCsvRow].organization}
                      </span>
                    </div>
                    <div className="rounded-md border border-zinc-200 bg-white px-2.5 py-2">
                      <span className="block text-[10px] font-medium leading-4 text-zinc-500">
                        Resume Bullet
                      </span>
                      <span className="line-clamp-3 text-[10px] leading-5 text-zinc-700">
                        {csvCareerRows[selectedCsvRow].highlight}
                      </span>
                    </div>
                  </div>
                </article>
                <DataFlowConnector label="tailor" />
                <article
                  aria-label="Select Highlights"
                  className="flex min-w-0 flex-col rounded-lg border border-zinc-300 bg-white p-3 shadow-xs sm:p-4"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <DataFlowIcon stage="csv" />
                      <span className="truncate text-[13px] font-semibold text-zinc-950">
                        2. Select Highlights
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-medium text-blue-600">
                      Master Profile
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-zinc-500">
                    Choose items to include for{" "}
                    <strong className="font-semibold text-zinc-800">
                      {careerVersions[activeCareerVersion].name}
                    </strong>
                    :
                  </p>
                  <div className="mt-2 overflow-hidden rounded-md border border-zinc-200">
                    <table className="w-full table-fixed border-collapse text-left font-mono text-[11px] leading-5 tabular-nums">
                      <thead>
                        <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-500">
                          <th className="w-8 px-2 py-1.5 text-center font-medium">Use</th>
                          <th className="w-[26%] truncate px-2 py-1.5 font-medium">Role</th>
                          <th className="w-[28%] truncate px-2 py-1.5 font-medium">Organization</th>
                          <th className="truncate px-2 py-1.5 font-medium">Highlight</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {csvCareerRows.map((row, index) => {
                          const isSelected = selectedCsvRow === index;
                          const isEnabled = enabledCsvRows.includes(row.role);
                          const rowClassName = isSelected
                            ? "bg-blue-50/80 text-zinc-950"
                            : isEnabled
                              ? "bg-white text-zinc-800 hover:bg-zinc-50"
                              : "bg-zinc-50/60 text-zinc-400";

                          return (
                            <tr
                              key={row.role}
                              aria-selected={isSelected}
                              onClick={() => setSelectedCsvRow(index)}
                              className={`cursor-pointer transition-colors ${rowClassName}`}
                            >
                              <td className="px-2 py-1.5 text-center">
                                <input
                                  type="checkbox"
                                  aria-label={`Include ${row.role} in version`}
                                  checked={isEnabled}
                                  onChange={(event) => {
                                    setSelectedCsvRow(index);
                                    setEnabledCsvRows((current) =>
                                      event.target.checked
                                        ? [...current, row.role]
                                        : current.filter((role) => role !== row.role),
                                    );
                                  }}
                                  className="h-3.5 w-3.5 cursor-pointer rounded border-zinc-300 accent-zinc-950"
                                />
                              </td>
                              <td className="truncate px-2 py-1.5 font-medium">
                                <button
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => setSelectedCsvRow(index)}
                                  className="block max-w-full cursor-pointer truncate text-left"
                                >
                                  {row.role}
                                </button>
                              </td>
                              <td className="truncate px-2 py-1.5">{row.organization}</td>
                              <td className="max-w-[112px] truncate px-2 py-1.5">
                                {row.highlight}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200 pt-2 font-mono text-[11px] text-zinc-500">
                    <span>
                      {enabledCsvRows.length} / {csvCareerRows.length} items included
                    </span>
                    <Link
                      href="/editor"
                      className="shrink-0 cursor-pointer whitespace-nowrap font-sans text-[11px] font-medium text-blue-600 hover:text-blue-700"
                    >
                      Open Studio →
                    </Link>
                  </div>
                </article>
                <DataFlowConnector label="export" />
                <article
                  aria-label="Tailored Resumes"
                  className="flex min-w-0 flex-col rounded-lg border border-zinc-200 bg-zinc-50/90 p-3 sm:p-4"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <DataFlowIcon stage="versions" />
                      <span className="truncate text-[13px] font-semibold text-zinc-950">
                        3. Tailored Resumes
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[8px] text-zinc-500">PDFs</span>
                  </div>
                  <div className="mt-2 space-y-2">
                    {careerVersions.map((version, index) => (
                      <button
                        key={version.name}
                        type="button"
                        aria-pressed={activeCareerVersion === index}
                        onClick={() => {
                          setActiveCareerVersion(index);
                          setEnabledCsvRows(version.rows);
                          const firstIncludedRow = csvCareerRows.findIndex((row) =>
                            version.rows.includes(row.role),
                          );
                          setSelectedCsvRow(Math.max(firstIncludedRow, 0));
                        }}
                        className={`relative w-full cursor-pointer rounded-md border px-2.5 py-2 text-left transition-colors hover:z-10 hover:shadow-sm ${
                          activeCareerVersion === index
                            ? "border-zinc-400 bg-white shadow-xs"
                            : "border-zinc-200 bg-white/70 hover:bg-white"
                        }`}
                      >
                        <span className="flex justify-between gap-1">
                          <span className="truncate text-[12px] font-semibold text-zinc-950">
                            {version.name}
                          </span>
                          <span className="shrink-0 font-mono text-[10px] font-semibold tabular-nums text-zinc-600">
                            {version.rows.length} items
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-[10px] text-zinc-500">
                          {version.focus}
                        </span>
                        <span className="mt-1 block truncate font-mono text-[10px] text-zinc-400">
                          {version.filename}
                        </span>
                      </button>
                    ))}
                  </div>
                </article>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
              <span className="text-[9px] font-medium text-zinc-500">
                Jump in with a role preset:
              </span>
              <nav
                aria-label="Jump in with a role preset"
                className="flex flex-wrap items-center gap-1.5"
              >
                {[
                  { label: "Software Engineer", profession: "engineer" },
                  { label: "Data Analyst", profession: "analyst" },
                  { label: "Product Manager", profession: "product" },
                  { label: "Business & Growth", profession: "growth" },
                  { label: "Student & Intern", profession: "campus" },
                ].map((preset) => (
                  <Link
                    key={preset.profession}
                    href={`/editor?profession=${preset.profession}`}
                    className="group inline-flex min-h-6 cursor-pointer items-center gap-0.5 rounded-md border border-zinc-200 bg-white px-1.5 py-1 text-[8px] font-medium text-zinc-800 transition-colors hover:border-black hover:bg-black hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    {preset.label}
                    <span
                      aria-hidden="true"
                      className="text-zinc-400 transition-colors group-hover:text-white"
                    >
                      ↗
                    </span>
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        </section>

        <section
          aria-label="Explore Resume Templates"
          className="bg-[#f8fafc] px-[24px] py-[96px] sm:px-[40px]"
        >
          <div className="mx-auto max-w-[1180px]">
            <SectionHeading
              eyebrow="Profession Templates"
              title="Explore Resume Templates"
              copy="Choose a profession-specific starting point with role-focused skills, sections, and guidance."
            />
            <div className="mt-[40px] grid gap-[12px] sm:grid-cols-2 lg:grid-cols-3">
              {PROFESSION_TEMPLATE_LINKS.map(({ title, href }) => (
                <Link
                  key={href}
                  href={href}
                  aria-label={`${title} resume template`}
                  className="group flex min-h-[82px] items-center justify-between gap-[16px] rounded-[14px] border border-[#d9dee8] bg-white px-[18px] py-[16px] text-[#101827] transition-all duration-200 hover:-translate-y-[2px] hover:border-[#3155c8] hover:shadow-[0_10px_24px_-16px_rgba(49,85,200,0.65)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3155c8]"
                >
                  <span className="text-[15px] font-semibold">{title}</span>
                  <span className="shrink-0 text-[12px] font-medium text-[#3155c8]">
                    Resume template →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="px-[24px] py-[96px] sm:px-[40px]">
          <div className="mx-auto max-w-[1028px]">
            <SectionHeading eyebrow="Questions & Answers" title="Quick answers." />
            <div className="mt-6 max-w-[1028px] space-y-2.5">
              {[
                [
                  "Can I create multiple tailored resumes from one profile?",
                  "Yes. Keep one master profile, select the experience that fits each role, and create separate resume versions to export.",
                ],
                [
                  "What tools are available right now?",
                  "The Resume Builder, live preview, themes, optional CSV editing, and PDF/HTML export are available now.",
                ],
                [
                  "Does Vizify promise a 100% ATS score or guaranteed interviews?",
                  "No. Vizify cannot guarantee an ATS score, screening result, or interview. It helps you build a clear, structured resume, but hiring decisions depend on each employer and role.",
                ],
                [
                  "Where is my resume saved, and do I need an account?",
                  "Unsynced work saves directly in your browser on this device. Sign in to save projects to your account and access them across devices. You can also export your resume as PDF or HTML.",
                ],
              ].map(([question, answer], i) => (
                <div
                  key={question}
                  className={`relative rounded-2xl border transition-all duration-200 hover:z-10 hover:scale-[1.02] hover:border-zinc-300 hover:shadow-md ${
                    activeFaq === i
                      ? "border-zinc-300 bg-zinc-50/70 shadow-xs"
                      : "border-zinc-200 bg-white"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={activeFaq === i}
                    onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                    className="group flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-[15px] font-semibold text-zinc-950 transition-colors group-hover:text-blue-600">
                      {question}
                    </span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className={`size-4 shrink-0 text-zinc-500 transition-transform duration-200 group-hover:scale-110 ${
                        activeFaq === i ? "rotate-180 text-blue-600" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="m5 7.5 5 5 5-5" />
                    </svg>
                  </button>
                  {activeFaq === i && (
                    <div className="grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none">
                      <div className="overflow-hidden">
                        <p className="px-5 pb-5 pr-10 text-[14px] leading-relaxed text-zinc-600">
                          {answer}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#FAFAFA] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-[#0B0C10] px-6 py-12 text-center shadow-[0_28px_72px_-28px_rgba(9,9,11,0.35)] sm:px-12 sm:py-16">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/50 to-transparent"
              />
              <div
                aria-hidden="true"
                className="vizify-cta-glow pointer-events-none absolute inset-0"
              />
              <div className="relative z-10">
                <p className="text-[12.5px] font-semibold tracking-wide text-blue-400">
                  Free · Private · Instant in your browser
                </p>
                <h2 className="mx-auto mt-2.5 max-w-xl text-[clamp(1.75rem,3.4vw,2.55rem)] leading-[1.1] font-bold tracking-[-0.03em] text-balance text-white">
                  Build a cleaner resume in minutes.
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-[14.5px] leading-relaxed text-zinc-300 sm:text-[15.5px]">
                  Edit visually, tailor role-focused versions, and export a print-ready PDF—no
                  signup required.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setResumeStartOpen(true)}
                    className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-white px-6 py-3 text-[14px] font-medium text-zinc-950 transition-colors hover:bg-zinc-100"
                  >
                    Create Your Resume Free
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14" />
                      <path d="m12 5 7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-black px-[24px] py-[44px] font-[family-name:var(--font-plus-jakarta)] text-white sm:px-[40px]">
        <div className="mx-auto grid max-w-[1180px] gap-[32px] md:grid-cols-4">
          <div>
            <Link href="#top" aria-label="Vizify home" className="inline-flex">
              <LandingLogo onDark size="sm" />
            </Link>
            <p className="mt-[12px] max-w-[260px] text-[13px] leading-6 text-[#a6a6a6]">
              A growing career platform starting with a minimalist resume studio, live themes, CSV
              data, and instant PDF export.
            </p>
            <a
              href="https://www.producthunt.com/products/vizify-2?launch=vizify-2"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Find us on Product Hunt"
              className="mt-[20px] inline-flex cursor-pointer items-center gap-[10px] rounded-[10px] border border-white/[0.08] bg-white/[0.06] px-[14px] py-[10px] transition-all duration-200 ease-out hover:-translate-y-[3px] hover:border-[#da552f] hover:bg-white/[0.08] hover:shadow-[0_6px_20px_-4px_rgba(218,85,47,0.35)]"
            >
              <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-[#da552f] text-[14px] font-bold text-white">
                P
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-[#a6a6a6]">
                  Find us on
                </span>
                <span className="mt-[3px] text-[13px] font-bold text-white">Product Hunt</span>
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 10 10"
                className="ml-[6px] size-[11px] shrink-0 text-[#da552f]"
                fill="currentColor"
              >
                <polygon points="5,1 9.5,9 0.5,9" />
              </svg>
            </a>
          </div>
          {[
            ["Workspace", ["Resume Builder"]],
            ["Overview", ["Product Tour", "How It Works", "FAQ"]],
            ["Resources", ["Privacy", "Terms of Use"]],
          ].map(([title, links]) => (
            <div key={String(title)}>
              <h3 className="text-[13px] font-bold text-white">{title}</h3>
              <div className="mt-[10px] grid gap-[8px] text-[12px] text-[#a6a6a6]">
                {(links as string[]).map((link) => (
                  <Link
                    key={link}
                    href={link === "Resume Builder" ? "/editor" : (footerTargets[link] ?? "#top")}
                    className="transition-colors hover:text-white"
                  >
                    {link}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-[36px] flex max-w-[1180px] flex-col justify-between gap-[8px] border-t border-white/10 pt-[18px] text-[11px] text-[#a6a6a6] sm:flex-row">
          <span>Vizify Career Workspace</span>
          <span>Local-First · Structured CSV Portability</span>
          <span>© 2026 Vizify. All rights reserved.</span>
        </div>
      </footer>
      <ResumeStartDialog open={resumeStartOpen} onClose={() => setResumeStartOpen(false)} />
    </div>
  );
}
