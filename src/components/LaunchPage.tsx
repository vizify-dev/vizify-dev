"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Logo, { LogoMark } from "@/components/Logo";

function LandingLogo() {
  return <Logo />;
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
const SUGGESTED_DEMO_BULLET =
  "Architected a 34-component React + TypeScript UI library adopted across 4 product squads, cutting duplicate CSS and front-end defects.";

function WorkspaceShortcutIcon({
  name,
  size = "large",
}: {
  name:
    | "resume"
    | "spreadsheet"
    | "shieldCheck"
    | "csv"
    | "projects"
    | "jd"
    | "ai"
    | "ats"
    | "pdf"
    | "palette";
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
      {name === "jd" && (
        <>
          <rect x="4" y="7" width="16" height="13" rx="2" />
          <path d="M9 7V5h6v2M4 12h16M10 12v2h4v-2" />
        </>
      )}
      {name === "ai" && (
        <>
          <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />
          <path d="M20 2v4M22 4h-4" />
        </>
      )}
      {name === "palette" && (
        <>
          <path d="M12 22a1 1 0 0 1 0-20 10 8 0 0 1 0 16h-.5a2.5 2.5 0 0 1-2.5-2.5v-.5a2 2 0 0 0-2-2H6a4 4 0 0 1-4-4" />
          <circle cx="7.5" cy="10.5" r=".5" fill="currentColor" />
          <circle cx="10.5" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="15" cy="7.5" r=".5" fill="currentColor" />
          <circle cx="16.5" cy="12" r=".5" fill="currentColor" />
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
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${color}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-4"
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
      className="flex items-center justify-center gap-2 py-1 text-blue-600 lg:flex-col lg:gap-0 lg:py-0"
    >
      <svg className="h-7 w-5 lg:hidden" viewBox="0 0 20 28" fill="none">
        <path d="M10 2 L10 23" stroke="currentColor" strokeWidth="1.75" strokeDasharray="3 3" />
        <path
          d="M6 19L10 24L14 19"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <svg className="hidden h-10 w-16 lg:block" viewBox="0 0 64 40" fill="none">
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
  const [view, setView] = useState<"Master Resume" | "CSV Source" | "ATS Match">("Master Resume");
  const [applied, setApplied] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [profile, setProfile] = useState({
    name: "Ananya Sharma",
    role: "Frontend Software Engineer",
    company: "Kestrel Analytics",
    experience: ORIGINAL_DEMO_BULLET,
    skills: "React, TypeScript, Tailwind CSS, GraphQL, Playwright",
  });
  const csvCell = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const csv = [
    "type,org,role,period",
    `header,${csvCell(profile.name)},${csvCell(profile.role)},2026`,
    `exp,${csvCell(profile.company)},Frontend Engineer,2024-Present`,
    "proj,CampusPulse,Fullstack Lead,2025",
    `skills,Core Stack,${csvCell(profile.skills)},2026`,
  ].join("\n");
  const atsScore = applied ? 94 : 74;
  const updateProfile = (key: keyof typeof profile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value }));
    if (key === "experience") setApplied(false);
  };
  const toggleRewrite = () => {
    const nextApplied = !applied;
    updateProfile("experience", nextApplied ? SUGGESTED_DEMO_BULLET : ORIGINAL_DEMO_BULLET);
    setApplied(nextApplied);
    setView("Master Resume");
  };
  const orbitActions = [
    {
      label: "CSV",
      accessibleName: "Switch centerpiece to CSV Data view",
      title: "Inspect live CSV data rows",
      icon: "csv",
      position: "-left-8 top-16",
      rotation: "rotate-[-6deg]",
      shape: "rounded-2xl",
      appearance: "border-zinc-200/90 bg-white text-emerald-600",
      active: view === "CSV Source",
      activeAppearance: "",
      onClick: () => setView("CSV Source"),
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
    {
      label: "JD",
      accessibleName: "Switch centerpiece to ATS Match view",
      title: "Check job description alignment",
      icon: "jd",
      position: "bottom-24 -left-8",
      rotation: "rotate-[-9deg]",
      shape: "rounded-2xl",
      appearance: "border-blue-600 bg-blue-600 text-white",
      active: view === "ATS Match",
      activeAppearance: "ring-4 ring-blue-500/25",
      onClick: () => setView("ATS Match"),
    },
    {
      label: "AI",
      accessibleName: "Toggle AI bullet rewrite",
      title: "Apply honest AI bullet rewrite",
      icon: "ai",
      position: "-right-9 top-[72px]",
      rotation: "rotate-[6deg]",
      shape: "rounded-2xl",
      appearance: "border-zinc-200/90 bg-white text-indigo-600",
      active: applied,
      activeAppearance: "",
      onClick: toggleRewrite,
    },
    {
      label: `${atsScore}%`,
      accessibleName: "View ATS structural match score",
      title: "Inspect ATS structural match score",
      icon: "ats",
      position: "-right-9 top-56",
      rotation: "rotate-[-7deg]",
      shape: "rounded-2xl",
      appearance: "border-emerald-600 bg-emerald-600 text-white",
      active: false,
      activeAppearance: "",
      onClick: () => setView("ATS Match"),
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
            key={action.label}
            type="button"
            aria-label={action.accessibleName}
            title={action.title}
            aria-pressed={action.active}
            onClick={action.onClick}
            className={`pointer-events-auto absolute ${action.position} ${action.rotation} ${action.shape} ${action.appearance} ${action.active ? action.activeAppearance : ""} grid size-[60px] place-items-center border shadow-[0_16px_38px_-14px_rgba(9,9,11,0.18)] transition-colors duration-150 hover:border-zinc-300 cursor-pointer lg:size-[68px]`}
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
          className="pointer-events-auto absolute -right-9 bottom-24 grid size-[60px] rotate-[5deg] place-items-center rounded-2xl border border-zinc-200/90 bg-white text-[#606b79] shadow-[0_16px_38px_-14px_rgba(9,9,11,0.18)] transition-colors duration-150 hover:border-zinc-300 cursor-pointer lg:size-[68px]"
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
              <WorkspaceShortcutIcon name="csv" size="tiny" />
            </span>
            <span className="font-mono text-[#273244]">ananya_swe.csv</span>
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
              {(["Master Resume", "CSV Source", "ATS Match"] as const).map((item) => (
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
                    ) : item === "CSV Source" ? (
                      <WorkspaceShortcutIcon name="spreadsheet" size="tab" />
                    ) : (
                      <WorkspaceShortcutIcon name="shieldCheck" size="tab" />
                    )}
                  </span>
                  {item}
                </button>
              ))}
              <span className="hidden font-mono text-[11.5px] text-zinc-400 tabular-nums sm:inline">
                {view === "CSV Source"
                  ? "4 structured records"
                  : view === "ATS Match"
                    ? `Match ${atsScore}% · Truth Locked`
                    : "Click title or prompt to edit"}
              </span>
            </div>
            {view === "CSV Source" && (
              <div className="vizify-tab-panel space-y-[10px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[10px] text-[#697386]">
                    Live two-way structured rows synced with your resume above.
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(csv);
                        setCopyStatus("CSV copied");
                      } catch {
                        setCopyStatus(
                          "Could not copy CSV. Check clipboard permissions and try again.",
                        );
                      }
                    }}
                    className="rounded-[7px] border border-[#dde4ef] px-[10px] py-[6px] text-[10px] font-semibold"
                  >
                    {copyStatus === "CSV copied" ? "Copied!" : "Copy CSV"}
                  </button>
                </div>
                <div className="overflow-hidden rounded-[8px] border border-[#e1e5eb] bg-white text-left">
                  <div className="grid grid-cols-[48px_1.15fr_1.35fr_0.7fr] border-b border-[#e8ebf0] bg-[#f7f8fa] px-[10px] py-[8px] text-[9px] font-mono font-semibold text-[#697386]">
                    <span>type</span>
                    <span>org</span>
                    <span>role</span>
                    <span>period</span>
                  </div>
                  <div className="grid grid-cols-[48px_1.15fr_1.35fr_0.7fr] items-center border-b border-[#edf0f4] px-[10px] py-[9px] text-[9px] font-mono">
                    <span className="text-[#2563eb]">header</span>
                    <input
                      aria-label="Edit CSV name"
                      value={profile.name}
                      onChange={(event) => updateProfile("name", event.target.value)}
                      className="min-w-0 bg-transparent outline-none focus:ring-1 focus:ring-[#b8c7fb]"
                    />
                    <input
                      aria-label="Edit CSV role"
                      value={profile.role}
                      onChange={(event) => updateProfile("role", event.target.value)}
                      className="min-w-0 bg-transparent outline-none focus:ring-1 focus:ring-[#b8c7fb]"
                    />
                    <span>2026</span>
                  </div>
                  <div className="grid grid-cols-[48px_1.15fr_1.35fr_0.7fr] items-center border-b border-[#edf0f4] px-[10px] py-[9px] text-[9px] font-mono">
                    <span className="text-[#2563eb]">exp</span>
                    <input
                      aria-label="Edit CSV company"
                      value={profile.company}
                      onChange={(event) => updateProfile("company", event.target.value)}
                      className="min-w-0 bg-transparent outline-none focus:ring-1 focus:ring-[#b8c7fb]"
                    />
                    <span>Frontend Engineer</span>
                    <span>2024–Pres</span>
                  </div>
                  <div className="grid grid-cols-[48px_1.15fr_1.35fr_0.7fr] border-b border-[#edf0f4] bg-[#f8fafc] px-[10px] py-[9px] text-[9px] font-mono">
                    <span className="text-[#2563eb]">proj</span>
                    <span>CampusPulse</span>
                    <span>Fullstack Lead</span>
                    <span>2025</span>
                  </div>
                  <div className="grid grid-cols-[48px_1.15fr_1.35fr_0.7fr] px-[10px] py-[9px] text-[9px] font-mono">
                    <span className="text-[#2563eb]">skills</span>
                    <span>Core Stack</span>
                    <span>{profile.skills.replaceAll(", ", " · ")}</span>
                    <span>2026</span>
                  </div>
                </div>
                {copyStatus && copyStatus !== "CSV copied" && (
                  <p role="alert" className="text-[10px] text-red-700">
                    {copyStatus}
                  </p>
                )}
              </div>
            )}
            {view === "ATS Match" && (
              <div className="vizify-tab-panel space-y-[14px] rounded-[10px] border border-[#e5e7eb] bg-white p-[14px]">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[9px] font-semibold text-[#697386]">ATS STRUCTURAL MATCH</p>
                    <p className="mt-[4px] text-[12px] font-bold">
                      Senior Frontend Engineer · Structural Alignment
                    </p>
                    <p className="text-[10px] text-[#697386]">
                      Single-column ATS parse verified · zero tables or text-box traps
                    </p>
                  </div>
                  <strong
                    className="text-[26px] font-bold"
                    style={{ color: applied ? "#059669" : accent }}
                  >
                    {atsScore}%
                  </strong>
                </div>
                <div className="mt-[10px] h-[6px] overflow-hidden rounded-full bg-[#eef0f4]">
                  <div
                    className="h-full rounded-full transition-[width,background-color] duration-500"
                    style={{
                      width: `${atsScore}%`,
                      backgroundColor: applied ? "#059669" : accent,
                    }}
                  />
                </div>
                <div className="divide-y divide-[#edf0f4] text-[10px]">
                  <div className="flex items-center justify-between py-[8px]">
                    <span>React &amp; TypeScript Architecture</span>
                    <span className="font-mono text-[#158764]">Matched</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-[8px]">
                    <span>Quantified Performance Impact</span>
                    <span
                      className={`font-mono text-right ${applied ? "text-[#158764]" : "text-[#9a7b32]"}`}
                    >
                      {applied ? "Verified (34% latency drop)" : "Suggested via AI Prompt"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-[8px]">
                    <span>Portable CSV Backup Ready</span>
                    <span className="font-mono text-[#158764]">Synced</span>
                  </div>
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
      <div
        role="group"
        aria-label="AI rewrite prompt"
        className="absolute bottom-[42px] left-1/2 z-30 flex w-[min(560px,calc(100%-24px))] -translate-x-1/2 items-center gap-[11px] rounded-[13px] border border-[#e5e7ee] bg-white/95 p-[14px] shadow-[0_12px_34px_rgba(31,40,55,0.16)] backdrop-blur-md"
      >
        <span className="grid size-[31px] shrink-0 place-items-center rounded-full bg-[#111827]">
          <LogoMark size={22} backgroundClassName="bg-transparent" />
        </span>
        <p className="min-w-0 flex-1 text-[11px] leading-[1.45] text-[#4c5668] sm:text-[13px]">
          {applied
            ? `Tightened ${profile.company} bullet with verified metrics — no new claims invented.`
            : `Tighten my ${profile.company} bullet for a Senior Frontend role using my resume facts.`}
        </p>
        <button
          type="button"
          onClick={toggleRewrite}
          aria-label={applied ? "Revert Rewrite" : "Apply Rewrite"}
          className="inline-flex shrink-0 cursor-pointer items-center gap-[6px] rounded-[8px] bg-[#111827] px-[14px] py-[10px] text-[12px] font-semibold text-white transition-colors hover:bg-[#303744]"
        >
          {!applied && <WorkspaceShortcutIcon name="ai" size="tab" />}
          {applied ? "Revert" : "Apply Rewrite"}
        </button>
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
    focus: "Systems + UI Library focus",
    filename: "ananya_swe.pdf",
    rows: ["Frontend Engineer", "Creator & Lead", "B.Tech Computer Science"],
  },
  {
    name: "Product & Analytics",
    focus: "Funnels + Cross-functional impact",
    filename: "ananya_product.pdf",
    rows: ["Product Analytics Intern", "Creator & Lead", "B.Tech Computer Science"],
  },
  {
    name: "Campus & Projects",
    focus: "Capstone + Internship highlights",
    filename: "ananya_campus.pdf",
    rows: ["Product Analytics Intern", "Creator & Lead", "B.Tech Computer Science"],
  },
];

const footerTargets: Record<string, string> = {
  "AI Tailor Chat": "#experience",
  "ATS Observer": "#experience",
  "CSV Mode": "#data-control",
  "Product Tour": "#experience",
  "How It Works": "#data-control",
  FAQ: "#faq",
  Privacy: "/privacy",
  "Terms of Use": "/terms",
};

export default function LaunchPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroAccent, setHeroAccent] = useState("#2563eb");
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [selectedCsvRow, setSelectedCsvRow] = useState(0);
  const [enabledCsvRows, setEnabledCsvRows] = useState<string[]>(careerVersions[0].rows);
  const [activeCareerVersion, setActiveCareerVersion] = useState(0);
  const [workspaceTab, setWorkspaceTab] = useState<"build" | "ai">("build");
  const [workspacePreview, setWorkspacePreview] = useState<"ai" | "ats">("ai");
  const footerActions: Record<string, () => void> = {
    "AI Tailor Chat": () => {
      setWorkspaceTab("ai");
      setWorkspacePreview("ai");
    },
    "ATS Observer": () => {
      setWorkspaceTab("ai");
      setWorkspacePreview("ats");
    },
  };

  return (
    <div
      id="top"
      className="vizify-landing relative min-h-screen overflow-x-clip bg-paper text-ink"
    >
      <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between border-b border-[#edf0f5] bg-white/90 px-[16px] font-[family-name:var(--font-plus-jakarta)] backdrop-blur-md sm:px-[40px]">
        <Link href="/" aria-label="Vizify home" className="relative z-10">
          <LandingLogo />
        </Link>

        <nav
          aria-label="Primary"
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-[28px] text-[13px] font-medium text-[#3d4656] md:flex"
        >
          <a href="#experience" className="hover:text-[#3155c8]">
            Product
          </a>
          <a href="#data-control" className="hover:text-[#3155c8]">
            How It Works
          </a>
          <a href="#faq" className="hover:text-[#3155c8]">
            FAQ
          </a>
        </nav>
        <div className="relative z-10 hidden items-center gap-[24px] text-[13px] font-medium text-[#3d4656] md:flex">
          <Link href="/sign-in">Sign in</Link>
          <Link
            href="/editor"
            className="rounded-[8px] bg-[#18181b] px-[13px] py-[9px] font-semibold text-white"
          >
            Get Started
          </Link>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-[36px] cursor-pointer place-items-center rounded-[10px] border border-[#dde4ed] bg-white text-ink shadow-[0_2px_5px_rgba(31,40,55,0.05)] transition-colors hover:bg-sunken md:hidden"
        >
          <MenuIcon />
        </button>

        {menuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="absolute right-[16px] top-[58px] w-[240px] rounded-[12px] border border-[#e4e4e7] bg-white p-[10px] shadow-[0_16px_40px_rgba(24,24,27,0.12)] sm:right-[40px]"
          >
            <div className="grid gap-[3px]">
              {[
                ["Product", "#experience"],
                ["How It Works", "#data-control"],
                ["FAQ", "#faq"],
              ].map(([label, target]) => (
                <a
                  key={label}
                  href={target}
                  className="rounded-[8px] px-[12px] py-[10px] text-[14px] font-medium text-[#27272a] hover:bg-[#f4f4f5]"
                  onClick={() => setMenuOpen(false)}
                >
                  {label}
                </a>
              ))}
            </div>
            <div className="mt-[8px] flex gap-[8px] border-t border-[#e4e4e7] pt-[10px]">
              <Link
                href="/sign-in"
                onClick={() => setMenuOpen(false)}
                className="flex-1 rounded-[8px] border border-[#e4e4e7] px-[10px] py-[9px] text-center text-[13px] font-semibold"
              >
                Sign in
              </Link>
              <Link
                href="/editor"
                onClick={() => setMenuOpen(false)}
                className="flex-1 rounded-[8px] bg-[#18181b] px-[10px] py-[9px] text-center text-[13px] font-semibold text-white"
              >
                Get Started
              </Link>
            </div>
          </nav>
        )}
        <ScrollProgressBar />
      </header>

      <main className="font-[family-name:var(--font-plus-jakarta)]">
        <section
          className="vizify-hero-grid relative overflow-hidden bg-[#fafafa] px-[16px] pb-[96px] pt-[80px] text-center font-[family-name:var(--font-plus-jakarta)] sm:px-[40px]"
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
            <h1 className="mx-auto mt-[18px] max-w-[720px] text-[36px] font-bold leading-[1.04] tracking-[-0.055em] text-[#101827] sm:text-[58px]">
              Your career deserves
              <br />
              more than a resume.
            </h1>
            <p className="mx-auto mt-[22px] max-w-[520px] text-[17px] leading-[1.55] text-[#657087] sm:text-[18px]">
              Keep your experience and projects in one structured profile. Edit with guided forms,
              switch to CSV for portable control, and export a polished resume for each opportunity.
              CSV editing is always optional.
            </p>
            <div className="mt-[30px] flex flex-col items-center justify-center gap-[12px] sm:flex-row">
              <Link
                href="/editor"
                className="flex h-[48px] w-full items-center justify-center gap-[12px] rounded-[8px] bg-[#111827] px-[22px] text-[14px] font-semibold text-white shadow-[0_8px_18px_rgba(17,24,39,0.1)] transition-colors hover:bg-[#27272a] sm:w-auto sm:min-w-[204px]"
              >
                Start Building Free <ArrowIcon />
              </Link>
              <Link
                href="#data-control"
                className="flex h-[48px] w-full items-center justify-center rounded-[8px] border border-[#e4e4e7] bg-white px-[22px] text-[14px] font-semibold text-[#111827] transition-colors hover:bg-[#f4f4f5] sm:w-auto sm:min-w-[224px]"
              >
                See How CSV Editing Works
              </Link>
            </div>
            <div className="mt-[24px] flex flex-wrap items-center justify-center gap-x-[20px] gap-y-[12px] text-[12px] text-[#657087] sm:text-[13px]">
              <p>
                Resume Builder &amp; CSV Editing:{" "}
                <strong className="ml-[5px] text-[#353d50]">Available Now</strong>
              </p>
              <span aria-hidden="true" className="text-[#9ca3af]">
                ·
              </span>
              <p>
                AI Tailor Chat: <strong className="ml-[5px] text-[#353d50]">In Development</strong>
              </p>
              <span aria-hidden="true" className="text-[#9ca3af]">
                ·
              </span>
              <p>
                ATS Observer: <strong className="ml-[5px] text-[#353d50]">Coming Soon</strong>
              </p>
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
              <div
                role="tablist"
                aria-label="Vizify workspace tools"
                className="no-scrollbar flex max-w-full shrink-0 items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-100 p-1 self-start lg:self-auto"
              >
                <button
                  id="workspace-tab-build"
                  type="button"
                  role="tab"
                  aria-selected={workspaceTab === "build"}
                  aria-controls="workspace-panel-build"
                  onClick={() => setWorkspaceTab("build")}
                  className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                    workspaceTab === "build"
                      ? "bg-white font-semibold text-zinc-950 shadow-2xs"
                      : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  <WorkspaceShortcutIcon name="palette" size="tab" />
                  Build &amp; Style
                </button>
                <button
                  id="workspace-tab-ai"
                  type="button"
                  role="tab"
                  aria-selected={workspaceTab === "ai"}
                  aria-controls="workspace-panel-ai"
                  onClick={() => setWorkspaceTab("ai")}
                  className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-[13px] font-medium transition-colors ${
                    workspaceTab === "ai"
                      ? "bg-white font-semibold text-zinc-950 shadow-2xs"
                      : "text-zinc-600 hover:text-zinc-950"
                  }`}
                >
                  <WorkspaceShortcutIcon name="ai" size="tab" />
                  AI Chat &amp; ATS
                </button>
              </div>
            </div>

            <div
              id="workspace-panel-build"
              role="tabpanel"
              aria-labelledby="workspace-tab-build"
              hidden={workspaceTab !== "build"}
              className={`mt-8 ${workspaceTab === "build" ? "block" : "hidden"}`}
            >
              <CreateCardDemo />
            </div>
            <div
              id="workspace-panel-ai"
              role="tabpanel"
              aria-labelledby="workspace-tab-ai"
              hidden={workspaceTab !== "ai"}
              className={`mx-auto mt-[30px] max-w-[1152px] ${
                workspaceTab === "ai" ? "block" : "hidden"
              }`}
            >
              <div className="grid min-h-[336px] overflow-hidden rounded-[16px] border border-[#27272a] bg-[#0b0c10] text-white lg:grid-cols-[5fr_7fr]">
                <div className="flex flex-col justify-between gap-[24px] border-b border-white/10 p-[24px] sm:p-[32px] lg:border-b-0 lg:border-r">
                  <div
                    role="group"
                    aria-label="Workspace AI preview"
                    className="flex w-fit gap-[2px] rounded-[8px] border border-white/10 bg-white/[0.04] p-[2px] text-[12px] font-medium"
                  >
                    <button
                      type="button"
                      aria-pressed={workspacePreview === "ai"}
                      onClick={() => setWorkspacePreview("ai")}
                      className={`inline-flex items-center gap-[6px] rounded-[6px] px-[12px] py-[6px] text-[12px] font-semibold transition-colors ${
                        workspacePreview === "ai"
                          ? "bg-white text-[#090a0d]"
                          : "text-white/70 hover:text-white"
                      }`}
                    >
                      <WorkspaceShortcutIcon name="ai" size="small" />
                      AI Tailor Chat
                    </button>
                    <button
                      type="button"
                      aria-pressed={workspacePreview === "ats"}
                      onClick={() => setWorkspacePreview("ats")}
                      className={`inline-flex items-center gap-[6px] rounded-[6px] px-[12px] py-[6px] text-[12px] font-semibold transition-colors ${
                        workspacePreview === "ats"
                          ? "bg-white text-[#090a0d]"
                          : "text-white/70 hover:text-white"
                      }`}
                    >
                      <WorkspaceShortcutIcon name="ats" size="small" />
                      ATS Observer
                    </button>
                  </div>
                  <h3 className="max-w-[280px] text-[17px] font-bold leading-[1.4] tracking-[-0.025em] sm:text-[18px]">
                    {workspacePreview === "ai"
                      ? "Honest AI rewrites with posting receipts."
                      : "Verify parser readability before applying."}
                  </h3>
                  <p className="max-w-[330px] text-[11px] leading-[1.55] text-[#d0d1d6]">
                    {workspacePreview === "ai"
                      ? "Preview the planned flow: paste a job description, review a rewrite grounded in your resume, and approve each line before use."
                      : "Audit column linearity, standard section labels, quantified metrics, and missing job keywords. This sample is illustrative; ATS Observer is coming soon."}
                  </p>
                  <button
                    type="button"
                    disabled
                    aria-label={
                      workspacePreview === "ai"
                        ? "Open AI Tailor Chat (in development)"
                        : "Run ATS Observer (coming soon)"
                    }
                    className="inline-flex h-[34px] w-fit cursor-not-allowed items-center gap-[8px] rounded-[6px] bg-white px-[13px] text-[10px] font-semibold text-[#111318] opacity-90"
                  >
                    {workspacePreview === "ai" ? "Open AI Tailor Chat" : "Run ATS Observer"}
                    <ArrowIcon />
                  </button>
                </div>

                {workspacePreview === "ai" ? (
                  <div
                    role="group"
                    aria-label="Illustrative AI rewrite preview"
                    className="flex items-center p-[24px] sm:p-[32px]"
                  >
                    <div className="w-full overflow-hidden rounded-[10px] border border-white/15 bg-[#101115]">
                      <div className="flex items-center gap-[8px] border-b border-white/10 px-[13px] py-[12px] font-mono text-[10px] text-[#e2e3e8]">
                        <span className="text-[#8ea9ff]">✳</span>
                        Tighten Kestrel Analytics bullet for Senior Frontend role
                      </div>
                      <p className="border-b border-white/10 px-[13px] py-[14px] font-mono text-[10px] leading-[1.55] text-[#fb7185] line-through decoration-[#fb7185]">
                        Built reusable UI components and fixed frontend bugs for the analytics app.
                      </p>
                      <p className="bg-[#0d201b] px-[13px] py-[14px] font-mono text-[10px] leading-[1.55] text-[#83e6c1]">
                        + Architected 34 accessible React + TypeScript UI primitives adopted across
                        4 squads, cutting duplicate CSS and UI defects.
                      </p>
                      <div className="border-t border-white/10 px-[13px] py-[11px] text-[10px] text-[#c0c2ca]">
                        Example rewrite · Review every suggestion before use
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    role="group"
                    aria-label="Illustrative ATS audit preview"
                    className="flex items-center p-[24px] sm:p-[32px]"
                  >
                    <div className="w-full rounded-[10px] border border-white/15 bg-[#101115] px-[14px] py-[12px] sm:px-[16px]">
                      <div className="flex items-center justify-between gap-[12px] border-b border-white/10 pb-[9px]">
                        <p className="text-[10px] font-semibold text-white">
                          Frontend Engineer JD · Example Parse Audit
                        </p>
                        <span className="shrink-0 text-[9px] font-semibold text-[#8ea9ff]">
                          Example
                        </span>
                      </div>
                      <div className="grid gap-[14px] border-b border-white/10 py-[11px] sm:grid-cols-2">
                        <div>
                          <p className="mb-[7px] text-[9px] font-semibold text-[#83e6c1]">
                            Matched
                          </p>
                          {["TypeScript", "React", "Accessible UI"].map((item) => (
                            <p
                              key={item}
                              className="mt-[5px] flex items-center gap-[7px] text-[9px] text-[#e2e3e8]"
                            >
                              <span className="text-[#36d399]">✓</span>
                              {item}
                            </p>
                          ))}
                        </div>
                        <div>
                          <p className="mb-[7px] text-[9px] font-semibold text-[#8ea9ff]">
                            Missing
                          </p>
                          {["Playwright E2E", "GraphQL caching"].map((item) => (
                            <p
                              key={item}
                              className="mt-[5px] flex items-center gap-[7px] text-[9px] text-[#e2e3e8]"
                            >
                              <span className="text-[#8ea9ff]">ⓘ</span>
                              {item}
                            </p>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-[8px] pt-[9px] text-[9px]">
                        <span className="text-[#c0c2ca]">
                          Single-column linear parse · Standard ATS headings
                        </span>
                        <span className="font-semibold text-[#83e6c1]">Preview only</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section
          id="data-control"
          className="vizify-workspace-dots relative overflow-hidden border-b border-zinc-200 bg-[#fafafa] px-4 py-14 text-zinc-950 sm:px-6 sm:py-20 lg:px-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#fafafa] via-[#fafafa]/40 to-transparent"
          />
          <div className="relative z-10 mx-auto max-w-7xl">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[12.5px] font-semibold tracking-wide text-blue-600">
                  Write once, tailor everywhere
                </span>
                <span className="inline-flex shrink-0 items-center whitespace-nowrap font-mono text-[11px] font-medium tracking-tight text-emerald-700">
                  Available Now
                </span>
              </div>
              <h2 className="mt-2.5 text-[clamp(1.85rem,3.4vw,2.65rem)] leading-[1.1] font-bold tracking-[-0.03em] text-balance text-zinc-950">
                Your resume shouldn&apos;t be locked into one format.
              </h2>
              <p className="mt-3.5 text-[15.5px] leading-relaxed text-zinc-600">
                Maintain one master career profile instead of juggling{" "}
                <code className="rounded border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[13px] font-medium text-zinc-900">
                  Resume_Final_v7_SWE.pdf
                </code>{" "}
                copies. Edit visually when you want simplicity, or work in CSV when you want total
                portability—without compiling raw code.
              </p>
            </div>
            <div className="mt-8 rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-xs backdrop-blur-md sm:p-7">
              <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-[1fr_64px_1.45fr_64px_1fr] lg:gap-0">
                <article className="flex h-full flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50/90 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-3">
                    <div className="flex items-center gap-2">
                      <DataFlowIcon stage="editor" />
                      <span className="text-[13px] font-semibold text-zinc-950">
                        1. Form Editor
                      </span>
                    </div>
                    <span className="font-mono text-[10.5px] text-zinc-500">Input</span>
                  </div>
                  <p className="mt-3 text-[12px] text-zinc-500">
                    Click any row in Node 2 to inspect it visually:
                  </p>
                  <div className="mt-3 space-y-2.5">
                    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                      <span className="block text-[10.5px] font-medium text-zinc-500">Role</span>
                      <span className="text-[12.5px] font-semibold text-zinc-950">
                        {csvCareerRows[selectedCsvRow].role}
                      </span>
                    </div>
                    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                      <span className="block text-[10.5px] font-medium text-zinc-500">
                        Organization
                      </span>
                      <span className="text-[12.5px] font-semibold text-zinc-950">
                        {csvCareerRows[selectedCsvRow].organization}
                      </span>
                    </div>
                    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2">
                      <span className="block text-[10.5px] font-medium text-zinc-500">
                        Highlight
                      </span>
                      <span className="text-[11.5px] leading-relaxed text-zinc-700">
                        {csvCareerRows[selectedCsvRow].highlight}
                      </span>
                    </div>
                  </div>
                </article>
                <DataFlowConnector label="sync" />
                <article
                  aria-label="Structured CSV Data"
                  className="flex h-full flex-col justify-between rounded-xl border border-blue-200 bg-white p-4 shadow-xs sm:p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-3">
                      <div className="flex items-center gap-2">
                        <DataFlowIcon stage="csv" />
                        <span className="text-[13px] font-semibold text-zinc-950">
                          2. Structured CSV Data
                        </span>
                      </div>
                      <span className="font-mono text-[10.5px] font-medium text-blue-600">
                        master_career.csv
                      </span>
                    </div>
                    <p className="mt-2.5 text-[12px] text-zinc-500">
                      Toggle rows for{" "}
                      <strong className="font-semibold text-zinc-800">
                        {careerVersions[activeCareerVersion].name}
                      </strong>
                    </p>
                    <div className="mt-2.5 overflow-x-auto rounded-lg border border-zinc-200">
                      <table className="w-full border-collapse text-left font-mono text-[10.5px] tabular-nums">
                        <thead>
                          <tr className="border-b border-zinc-200 bg-zinc-100 text-zinc-600">
                            <th className="w-8 px-2 py-2 text-center font-medium">on</th>
                            <th className="px-2.5 py-2 font-medium">role</th>
                            <th className="px-2.5 py-2 font-medium">org</th>
                            <th className="px-2.5 py-2 font-medium">highlight</th>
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
                                <td className="px-2 py-2 text-center">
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
                                    className="h-4 w-4 cursor-pointer rounded border-zinc-300 accent-blue-600"
                                  />
                                </td>
                                <td className="whitespace-nowrap px-2.5 py-2 font-medium">
                                  <button
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => setSelectedCsvRow(index)}
                                    className="text-left"
                                  >
                                    {row.role}
                                  </button>
                                </td>
                                <td className="whitespace-nowrap px-2.5 py-2">
                                  {row.organization}
                                </td>
                                <td className="max-w-[155px] truncate px-2.5 py-2">
                                  {row.highlight}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200 pt-3 font-mono text-[10.5px] text-zinc-500">
                    <span>
                      {enabledCsvRows.length} / {csvCareerRows.length} rows active
                    </span>
                    <Link
                      href="/editor"
                      className="shrink-0 cursor-pointer whitespace-nowrap font-sans text-[12px] font-medium text-blue-600 hover:text-blue-700"
                    >
                      Open CSV →
                    </Link>
                  </div>
                </article>
                <DataFlowConnector label="render" />
                <article className="flex h-full flex-col justify-between rounded-xl border border-zinc-200 bg-zinc-50/90 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-3">
                    <div className="flex items-center gap-2">
                      <DataFlowIcon stage="versions" />
                      <span className="text-[13px] font-semibold text-zinc-950">3. Versions</span>
                    </div>
                    <span className="font-mono text-[10.5px] text-zinc-500">Outputs</span>
                  </div>
                  <div className="mt-4 space-y-2.5">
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
                        className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                          activeCareerVersion === index
                            ? "border-zinc-300 bg-white shadow-xs"
                            : "border-zinc-200 bg-white/60 hover:bg-white"
                        }`}
                      >
                        <span className="flex justify-between gap-2">
                          <span className="text-[13px] font-semibold text-zinc-950">
                            {version.name}
                          </span>
                          <span className="font-mono text-[10.5px] font-semibold tabular-nums">
                            {version.rows.length} rows
                          </span>
                        </span>
                        <span className="mt-0.5 block text-[11.5px] text-zinc-500">
                          {version.focus}
                        </span>
                        <span className="mt-1.5 block font-mono text-[10.5px] text-zinc-400">
                          {version.filename}
                        </span>
                      </button>
                    ))}
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="px-[24px] py-[96px] sm:px-[40px]">
          <div className="mx-auto max-w-[1028px]">
            <SectionHeading eyebrow="Questions & Answers" title="Straight answers about Vizify." />
            <div className="mt-[36px] max-w-[1028px] overflow-hidden rounded-[18px] border border-[#e1e6ef] bg-white">
              {[
                [
                  "Do I need to know CSV or coding to use Vizify?",
                  "Not at all. Vizify opens in a simple, visual form editor: add your experience, choose a theme, and preview your resume as you edit. CSV is optional for people who want direct table editing or portable data.",
                ],
                [
                  "What features are available today versus in development?",
                  "The Resume Builder, Live Preview, Curated Themes, CSV editing, and PDF/HTML export are available now. AI editing and role-focused suggestions are in development; ATS and job-description analysis are planned.",
                ],
                [
                  "Why does Vizify use a structured CSV foundation under the hood?",
                  "Structured entries separate your experience from its visual layout. Update the data, change themes, prepare different project versions, or export a portable copy without being locked into one design.",
                ],
                [
                  "Does Vizify promise a 100% ATS score or guaranteed interviews?",
                  "No. ATS systems and hiring decisions vary, so no score or interview can be guaranteed. Planned ATS tools will provide structural and keyword feedback to help you review your resume.",
                ],
                [
                  "Where is my resume data stored?",
                  "Unsynced work saves directly in your browser on this device. Sign in to save projects to your account and access them across devices. You can also export your resume as PDF or HTML.",
                ],
              ].map(([question, answer], i) => (
                <div
                  key={question}
                  className={`border-b border-[#e1e6ef] last:border-b-0 ${
                    activeFaq === i ? "bg-[#fafafa]" : "bg-white"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={activeFaq === i}
                    onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-[16px] px-[22px] py-[19px] text-left text-[16px] font-bold transition-colors hover:text-[#3155c8] ${
                      activeFaq === i ? "text-[#3155c8]" : "text-[#18181b]"
                    }`}
                  >
                    {question}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className={`size-[16px] shrink-0 text-[#71717a] transition-transform duration-200 ${
                        activeFaq === i ? "rotate-180" : ""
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
                    <p className="max-w-[980px] px-[22px] pb-[22px] text-[14px] leading-7 text-[#697386]">
                      {answer}
                    </p>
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
                  Edit visually or in CSV, tailor with AI Chat, check ATS readability, and export a
                  print-ready PDF—no signup required.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/editor"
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
                  </Link>
                  <Link
                    href="#experience"
                    onClick={() => {
                      setWorkspaceTab("ai");
                      setWorkspacePreview("ats");
                    }}
                    className="inline-flex min-h-[46px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-white/10 px-6 py-3 text-[14px] font-medium text-white transition-colors hover:bg-white/15"
                  >
                    Run ATS Observer
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#edf0f5] bg-white px-[24px] py-[44px] font-[family-name:var(--font-plus-jakarta)] sm:px-[40px]">
        <div className="mx-auto grid max-w-[1180px] gap-[32px] md:grid-cols-[2fr_repeat(3,1fr)]">
          <div>
            <Link href="#top" aria-label="Vizify home" className="inline-flex">
              <LandingLogo />
            </Link>
            <p className="mt-[12px] max-w-[260px] text-[13px] leading-6 text-[#697386]">
              A local-first career workspace for building, editing, and exporting resumes—with
              optional CSV editing and account-based project sync.
            </p>
            <p className="mt-[8px] text-[12px] font-semibold text-[#697386]">vizify.dev</p>
          </div>
          {[
            ["Workspace", ["Resume Builder", "AI Tailor Chat", "ATS Observer", "CSV Mode"]],
            ["Overview", ["Product Tour", "How It Works", "FAQ"]],
            ["Resources", ["Privacy", "Terms of Use"]],
          ].map(([title, links]) => (
            <div key={String(title)}>
              <h3 className="text-[13px] font-bold">{title}</h3>
              <div className="mt-[10px] grid gap-[8px] text-[12px] text-[#697386]">
                {(links as string[]).map((link) => (
                  <Link
                    key={link}
                    href={link === "Resume Builder" ? "/editor" : (footerTargets[link] ?? "#top")}
                    onClick={footerActions[link]}
                  >
                    {link}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-[36px] flex max-w-[1180px] flex-col justify-between gap-[8px] border-t border-[#edf0f5] pt-[18px] text-[11px] text-[#697386] sm:flex-row">
          <span>Vizify Career Workspace</span>
          <span>Local-First · Structured CSV Portability</span>
          <span>© 2026 Vizify. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
