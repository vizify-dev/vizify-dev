"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ProfessionPresetId } from "@/lib/resume/presets";

function LandingLogo() {
  return (
    <span className="inline-flex items-center gap-[10px]">
      <span
        aria-hidden="true"
        className="grid size-[32px] place-items-center rounded-[9px] bg-[#18181b] text-[16px] font-bold text-white"
      >
        V
      </span>
      <span className="text-[16px] font-bold tracking-[-0.03em] text-[#18181b]">Vizify</span>
    </span>
  );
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

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path d="M4 10.5 8 14l8-8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ImprovementIcon({ kind }: { kind: "diff" | "tailor" | "signal" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === "diff" && (
        <>
          <path d="M12 3v18M5 8h14M5 16h14" />
          <path d="m8 5-3 3 3 3M16 13l3 3-3 3" />
        </>
      )}
      {kind === "tailor" && (
        <>
          <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
          <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
        </>
      )}
      {kind === "signal" && (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="m8.5 12 2.2 2.2 4.8-5M12 3.5v2M20.5 12h-2M12 20.5v-2M3.5 12h2" />
        </>
      )}
    </svg>
  );
}

function TypingCommand({ command }: { command: string }) {
  const commandStyle: React.CSSProperties & {
    "--typing-characters": number;
    "--typing-width": string;
    "--typing-duration": string;
  } = {
    "--typing-characters": command.length,
    "--typing-width": `${command.length}ch`,
    "--typing-duration": `${Math.min(command.length * 10, 650)}ms`,
  };

  return (
    <div className="flex items-center gap-[8px] border-b border-[#343437] bg-[#101012] px-[11px] py-[10px]">
      <span className="font-mono text-[12px] text-[#b5a8ff]">⌘</span>
      <p
        aria-label={command}
        className="vizify-ai-prompt-text min-w-0 truncate font-mono text-[11px] text-[#dedee3]"
        style={commandStyle}
      >
        {command}
      </p>
      <span className="vizify-ai-prompt-caret" aria-hidden="true" />
    </div>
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

function Status({
  children,
  tone = "blue",
}: {
  children: React.ReactNode;
  tone?: "green" | "blue" | "gray" | "amber";
}) {
  const classes = {
    green: "border-[#bfead7] bg-[#edf9f4] text-[#158764]",
    blue: "border-[#d9d7ff] bg-[#f1f1ff] text-[#5c63b8]",
    gray: "border-[#dde3ea] bg-[#f1f3f6] text-[#697386]",
    amber: "border-[#eee2bf] bg-[#fbf7e9] text-[#9a7b32]",
  };
  return (
    <span
      className={`inline-flex rounded-full border px-[10px] py-[5px] text-[12px] font-semibold ${classes[tone]}`}
    >
      {children}
    </span>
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
}: {
  name: "csv" | "projects" | "jd" | "ai" | "ats" | "pdf";
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-[22px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "csv" && (
        <>
          <path d="M5 3.5h9l5 5V20H5zM14 3.5V9h5M8 12h8M8 15h8M11 12v5M15 12v5" />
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
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3ZM19 15l1 2.5 2.5 1-2.5 1L19 22l-1-2.5-2.5-1 2.5-1L19 15Z" />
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

function WorkspaceDemo({
  accent,
  setAccent,
}: {
  accent: string;
  setAccent: (accent: string) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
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
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    const updateParallax = () => {
      frame = 0;
      const bounds = stage.getBoundingClientRect();
      const progress = Math.min(
        1,
        Math.max(0, (window.innerHeight - bounds.top) / (window.innerHeight + bounds.height)),
      );
      stage.style.setProperty("--vizify-orbit-up", `${(16 - 40 * progress).toFixed(1)}px`);
      stage.style.setProperty("--vizify-orbit-down", `${(-14 + 36 * progress).toFixed(1)}px`);
    };
    const scheduleParallaxUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateParallax);
    };

    scheduleParallaxUpdate();
    window.addEventListener("scroll", scheduleParallaxUpdate, { passive: true });
    window.addEventListener("resize", scheduleParallaxUpdate);
    return () => {
      window.removeEventListener("scroll", scheduleParallaxUpdate);
      window.removeEventListener("resize", scheduleParallaxUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
  const orbitActions = [
    {
      label: "CSV",
      accessibleName: "Switch centerpiece to CSV Data view",
      icon: "csv",
      position: "left-0 top-[12%]",
      rotation: "rotate-[-6deg]",
      hoverRotation: "hover:rotate-[-2deg]",
      shape: "rounded-2xl",
      appearance: "border-white/80 bg-white/95 text-[#14966d]",
      drift: "up",
      enterDelay: 240,
      active: view === "CSV Source",
      activeAppearance: "border-blue-500 ring-4 ring-blue-500/10",
      onClick: () => setView("CSV Source"),
    },
    {
      label: "",
      accessibleName: "Show selected projects",
      icon: "projects",
      position: "left-[10px] top-[43%]",
      rotation: "rotate-[7deg]",
      hoverRotation: "hover:rotate-[4deg]",
      shape: "rounded-full",
      appearance: "border-[#111827] bg-[#111827] text-white",
      drift: "down",
      enterDelay: 300,
      active: view === "Master Resume",
      activeAppearance: "",
      onClick: () => setView("Master Resume"),
    },
    {
      label: "JD",
      accessibleName: "Switch centerpiece to ATS Match view",
      icon: "jd",
      position: "left-0 top-[74%]",
      rotation: "rotate-[-9deg]",
      hoverRotation: "hover:rotate-[-4deg]",
      shape: "rounded-2xl",
      appearance: "border-[#2563eb] bg-[#2563eb] text-white",
      drift: "up",
      enterDelay: 360,
      active: view === "ATS Match",
      activeAppearance: "ring-4 ring-blue-500/25",
      onClick: () => setView("ATS Match"),
    },
    {
      label: "AI",
      accessibleName: "Toggle AI bullet rewrite",
      icon: "ai",
      position: "right-0 top-[12%]",
      rotation: "rotate-[6deg]",
      hoverRotation: "hover:rotate-[3deg]",
      shape: "rounded-2xl",
      appearance: "border-white/80 bg-white/95 text-[#6941f5]",
      drift: "down",
      enterDelay: 260,
      active: applied,
      activeAppearance: "border-indigo-500 ring-4 ring-indigo-500/15",
      onClick: toggleRewrite,
    },
    {
      label: `${atsScore}%`,
      accessibleName: "View ATS structural match score",
      icon: "ats",
      position: "right-[10px] top-[43%]",
      rotation: "rotate-[-7deg]",
      hoverRotation: "hover:rotate-[-3deg]",
      shape: "rounded-2xl",
      appearance: "border-[#079267] bg-[#079267] text-white",
      drift: "up",
      enterDelay: 320,
      active: false,
      activeAppearance: "",
      onClick: () => setView("ATS Match"),
    },
  ] as const;

  return (
    <div
      ref={stageRef}
      className="vizify-hero-stage relative mx-auto mt-[52px] w-full max-w-[900px] pb-[70px]"
    >
      <div
        aria-label="Career workspace shortcuts"
        className="pointer-events-none absolute inset-x-0 top-[18px] z-20 hidden h-[calc(100%-70px)] md:block"
      >
        {orbitActions.map((action) => (
          <button
            key={action.label}
            type="button"
            aria-label={action.accessibleName}
            aria-pressed={action.active}
            onClick={action.onClick}
            style={{ animationDelay: `${action.enterDelay}ms` }}
            className={`vizify-orbit-tile vizify-orbit-enter vizify-orbit-${action.drift} pointer-events-auto absolute ${action.position} ${action.rotation} ${action.hoverRotation} ${action.shape} ${action.appearance} ${action.active ? action.activeAppearance : ""} grid size-[66px] -translate-y-1/2 place-items-center border shadow-[0_12px_30px_rgba(31,40,55,0.12)] backdrop-blur-md transition duration-300 hover:scale-110 hover:shadow-[0_18px_38px_rgba(31,40,55,0.18)]`}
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
          style={{ animationDelay: "380ms" }}
          className="vizify-orbit-tile vizify-orbit-enter vizify-orbit-down pointer-events-auto absolute right-0 top-[74%] grid size-[66px] -translate-y-1/2 rotate-[5deg] hover:rotate-[8deg] place-items-center rounded-2xl border border-white/80 bg-white/95 text-[#606b79] shadow-[0_12px_30px_rgba(31,40,55,0.12)] backdrop-blur-md transition duration-300 hover:scale-110 hover:shadow-[0_18px_38px_rgba(31,40,55,0.18)]"
        >
          <span className="flex flex-col items-center gap-[2px] leading-none">
            <WorkspaceShortcutIcon name="pdf" />
            <span className="text-[8px] font-bold tracking-[0.04em] text-[#697386]">Export</span>
          </span>
        </Link>
      </div>

      <div
        className="vizify-workspace relative mx-auto mt-0 w-full max-w-[700px] overflow-hidden rounded-[26px] border border-[#dde4ef] bg-white text-left shadow-[0_38px_96px_-32px_rgba(9,9,11,0.22)] ring-1 ring-black/[0.04]"
        onPointerMove={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (!bounds.width || !bounds.height) return;
          const x = (event.clientX - bounds.left) / bounds.width;
          const y = (event.clientY - bounds.top) / bounds.height;
          event.currentTarget.style.setProperty("--tilt-x", `${((0.5 - y) * 2.4).toFixed(2)}deg`);
          event.currentTarget.style.setProperty("--tilt-y", `${((x - 0.5) * 2.4).toFixed(2)}deg`);
        }}
        onPointerLeave={(event) => {
          event.currentTarget.style.setProperty("--tilt-x", "0deg");
          event.currentTarget.style.setProperty("--tilt-y", "0deg");
        }}
      >
        <div
          className="relative flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b border-[#e7ebf2] px-[18px] py-[7px]"
          style={{
            background: `linear-gradient(105deg, ${accent}12 0%, #fafafa 52%, #fff 100%)`,
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px]"
            style={{ backgroundColor: accent }}
          />
          <span className="text-[11px] font-semibold text-[#697386]">
            <span className="mr-2" style={{ color: accent }}>
              ▧
            </span>
            <span className="text-[#273244]">ananya_swe.csv</span>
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
                  className={`size-[17px] rounded-full border-[3px] transition-transform hover:scale-110 ${accent === color ? "border-[#111827]" : "border-white"}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <Link
              href="/editor"
              aria-label="Open Studio Workspace for PDF export"
              className="rounded-[7px] bg-[#111827] px-[11px] py-[7px] text-[10px] font-semibold text-white"
            >
              Full Editor ↗
            </Link>
          </div>
        </div>

        <div className="vizify-workspace-grid">
          <div className="vizify-preview-column min-w-0 p-[24px] sm:px-[36px] sm:pb-[86px] sm:pt-[36px]">
            <div className="mb-[18px] flex items-center gap-[12px] pt-[12px]">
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
                  className="w-full min-w-0 border-0 bg-transparent text-[27px] font-bold leading-[1.05] tracking-[-0.04em] outline-none focus:ring-1 focus:ring-[#b8c7fb] sm:text-[30px]"
                />
                <input
                  aria-label="Target role"
                  value={profile.role}
                  onChange={(event) => updateProfile("role", event.target.value)}
                  className="mt-[4px] w-full min-w-0 border-0 bg-transparent text-[12px] font-medium text-[#697386] outline-none focus:ring-1 focus:ring-[#b8c7fb] sm:text-[13px]"
                />
              </div>
            </div>
            <div
              role="tablist"
              aria-label="Hero workspace view"
              className="mb-[12px] flex flex-wrap items-center gap-[5px] border-b border-[#e7ebf2]"
            >
              {(["Master Resume", "CSV Source", "ATS Match"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={view === item}
                  onClick={() => setView(item)}
                  className={`flex items-center gap-[5px] rounded-[8px] px-[10px] py-[9px] text-[10px] font-semibold transition-colors ${view === item ? "bg-[#f1f2f4] text-[#202733]" : "text-[#7b8493] hover:bg-[#f8fafc] hover:text-[#202733]"}`}
                >
                  <span aria-hidden="true">
                    {item === "Master Resume" ? "▧" : item === "CSV Source" ? "▤" : "♢"}
                  </span>
                  {item}
                </button>
              ))}
              <span className="ml-auto hidden text-[9px] text-[#a1a1aa] sm:inline">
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
              <div className="vizify-preview-stage vizify-tab-panel">
                <article
                  className="vizify-resume-sheet mx-auto w-full max-w-[640px] bg-[#fff] px-0 py-[12px]"
                  style={{ "--resume-accent": accent } as React.CSSProperties}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-[10px] gap-y-[4px]">
                    <p className="text-[14px] font-bold text-[#202733]">
                      {profile.company}{" "}
                      <span className="ml-[4px] font-medium text-[#697386]">Frontend Engineer</span>
                    </p>
                    <span className="shrink-0 text-[10px] font-medium text-[#697386]">
                      2024 – Present
                    </span>
                  </div>
                  <textarea
                    aria-label="Primary experience bullet"
                    rows={2}
                    value={profile.experience}
                    onChange={(event) => updateProfile("experience", event.target.value)}
                    className="mt-[12px] w-full resize-none rounded-[9px] border border-[#e5e7eb] bg-[#fafafa] px-[13px] py-[12px] text-[11px] leading-[1.55] text-[#4c5668] outline-none focus:border-[#94aaf7] sm:text-[12px]"
                  />
                  <div className="mt-[18px] flex flex-wrap items-baseline justify-between gap-x-[10px] gap-y-[4px] border-t border-[#edf0f4] pt-[14px]">
                    <p className="min-w-0 text-[12px] font-bold text-[#202733]">
                      CampusPulse{" "}
                      <span className="font-medium text-[#697386]">
                        Fullstack Event Platform · 1,200+ weekly active students
                      </span>
                    </p>
                    <span className="shrink-0 text-[10px] font-medium text-[#697386]">2025</span>
                  </div>
                  <div className="mt-[17px] flex flex-wrap items-baseline justify-between gap-[8px] border-t border-[#edf0f4] pt-[14px]">
                    <p className="text-[11px] font-semibold text-[#697386]">Core Skills</p>
                    <p className="min-w-0 text-[11px] text-[#4c5668]">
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
        <span className="grid size-[31px] shrink-0 place-items-center rounded-full bg-[#111827] text-[11px] font-bold text-white">
          V
        </span>
        <p className="min-w-0 flex-1 text-[10px] leading-[1.45] text-[#4c5668] sm:text-[11px]">
          {applied
            ? `Tightened ${profile.company} bullet with verified metrics — no new claims invented.`
            : `Tighten my ${profile.company} bullet for a Senior Frontend role using my resume facts.`}
        </p>
        <button
          type="button"
          onClick={toggleRewrite}
          aria-label={applied ? "Revert Rewrite" : "Apply Rewrite"}
          className="shrink-0 rounded-[8px] bg-[#111827] px-[12px] py-[9px] text-[10px] font-semibold text-white transition-colors hover:bg-[#303744]"
        >
          {applied ? "Revert" : "Apply Rewrite"}
        </button>
      </div>
    </div>
  );
}

function ExperienceCardIcon({ title }: { title: string }) {
  const iconPath =
    title === "Create"
      ? "M6 3.5h8l4 4V20H6zM14 3.5V8h4M9 12h6M9 15h6"
      : title === "Manage"
        ? "M12 3 4 7v10l8 4 8-4V7zM4 7l8 4 8-4M12 11v10M8 5l8 4"
        : title === "Improve"
          ? "M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8m0-12.8-2.8 2.8m-7.2 7.2-2.8 2.8"
          : "M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5";
  const color =
    title === "Create"
      ? "bg-[#f3f4f6] text-[#333]"
      : title === "Manage"
        ? "bg-[#2563eb] text-white"
        : title === "Improve"
          ? "bg-[#f3f0ff] text-[#5843d8]"
          : "bg-[#f3f4f6] text-[#555]";

  return (
    <span className={`grid size-[34px] shrink-0 place-items-center rounded-[9px] ${color}`}>
      <svg
        viewBox="0 0 24 24"
        className="size-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={iconPath} />
      </svg>
    </span>
  );
}

function CreateCardDemo() {
  const [layout, setLayout] = useState<"Single Column" | "Editorial Split">("Single Column");
  const [accent, setAccent] = useState("#2563eb");
  const accents = [
    ["Blue", "#2563eb"],
    ["Indigo", "#4f46e5"],
    ["Emerald", "#059669"],
  ] as const;

  return (
    <div className="mt-[24px] rounded-[15px] border border-[#e5e5e5] bg-[#f7f7f7] p-[16px]">
      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <div className="flex rounded-[8px] border border-[#e4e4e7] bg-white p-[3px]">
          {(["Single Column", "Editorial Split"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={layout === item}
              onClick={() => setLayout(item)}
              className={`rounded-[6px] px-[10px] py-[6px] text-[10px] font-semibold ${layout === item ? "bg-[#18181b] text-white" : "text-[#52525b] hover:bg-[#f4f4f5]"}`}
            >
              {item}
            </button>
          ))}
        </div>
        <div
          className="flex items-center gap-[5px] rounded-full border border-[#e5e5e5] bg-white p-[4px]"
          aria-label="Preview accent color"
        >
          {accents.map(([label, color]) => (
            <button
              key={label}
              type="button"
              aria-label={`Preview accent color ${color}`}
              aria-pressed={accent === color}
              onClick={() => setAccent(color)}
              className={`size-[17px] rounded-full border-[2px] ${accent === color ? "border-[#18181b]" : "border-white"}`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
        <Link href="/editor" className="text-[11px] font-semibold text-[#2563eb]">
          Open Builder ↗
        </Link>
      </div>
      <article
        className={`mt-[16px] min-h-[236px] border border-[#e5e5e5] bg-white p-[16px] shadow-[0_2px_8px_rgba(0,0,0,0.04)] ${layout === "Editorial Split" ? "grid grid-cols-[1.4fr_0.8fr] gap-x-[18px]" : ""}`}
        style={{ "--card-accent": accent } as React.CSSProperties}
      >
        <div className={layout === "Editorial Split" ? "col-span-2" : ""}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-[14px] font-bold">Ananya Sharma</h4>
              <p className="mt-[4px] text-[10px] font-medium" style={{ color: accent }}>
                Software Engineer · Frontend &amp; Systems
              </p>
            </div>
            <span className="text-[8px] text-[#a1a1aa]">A4 Sheet</span>
          </div>
          <div className="mt-[10px] h-[2px]" style={{ backgroundColor: accent }} />
        </div>
        <div className={layout === "Editorial Split" ? "mt-[10px]" : "mt-[12px]"}>
          <p className="text-[9px] font-bold tracking-[0.12em]" style={{ color: accent }}>
            EXPERIENCE
          </p>
          <p className="mt-[6px] text-[10px] font-semibold">
            Kestrel Analytics · Software Engineer
          </p>
          <p className="mt-[4px] text-[9px] leading-[1.5] text-[#52525b]">
            Architected a 34-component React + TypeScript UI system shared across four analytics
            teams.
          </p>
        </div>
        <div
          className={
            layout === "Editorial Split"
              ? "mt-[10px] border-l border-[#e5e5e5] pl-[14px]"
              : "mt-[12px] border-t border-[#ececec] pt-[10px]"
          }
        >
          <p className="text-[9px] font-bold tracking-[0.12em]" style={{ color: accent }}>
            CORE SKILLS
          </p>
          <p className="mt-[6px] text-[9px] leading-[1.6] text-[#52525b]">
            TypeScript · React · PostgreSQL · Tailwind · Node.js
          </p>
        </div>
      </article>
    </div>
  );
}

function ManageCardDemo() {
  const [activeFile, setActiveFile] = useState<"swe" | "analyst">("swe");
  const rows =
    activeFile === "swe"
      ? [
          ["experience", "Kestrel", "Frontend Eng"],
          ["project", "CampusPulse", "React + SQL"],
          ["skills", "Core", "TS, React, Go"],
        ]
      : [
          ["experience", "Harbor", "Product Analyst"],
          ["project", "Northstar", "SQL + Python"],
          ["skills", "Core", "SQL, dbt, BI"],
        ];

  return (
    <div className="mt-[24px] rounded-[15px] border border-[#e5e5e5] bg-[#f7f7f7] p-[16px]">
      <div className="flex flex-wrap items-center justify-between gap-[8px]">
        <div className="flex rounded-[8px] border border-[#e4e4e7] bg-white p-[3px]">
          {(["swe", "analyst"] as const).map((file) => (
            <button
              key={file}
              type="button"
              aria-pressed={activeFile === file}
              onClick={() => setActiveFile(file)}
              className={`rounded-[6px] px-[10px] py-[6px] text-[10px] font-semibold ${activeFile === file ? "bg-[#2563eb] text-white" : "text-[#52525b] hover:bg-[#f4f4f5]"}`}
            >
              {file}.csv
            </button>
          ))}
        </div>
        <span className="font-mono text-[9px] text-[#71717a]">
          {activeFile === "swe" ? "career_swe_2026.csv" : "career_analyst_2026.csv"}
        </span>
      </div>
      <div className="mt-[12px] overflow-hidden rounded-[8px] border border-[#e5e5e5] bg-white">
        <table className="w-full border-collapse text-left font-mono text-[9px]">
          <thead className="bg-[#fafafa] text-[#71717a]">
            <tr>
              <th className="px-[9px] py-[8px] font-medium">type</th>
              <th className="px-[9px] py-[8px] font-medium">org</th>
              <th className="px-[9px] py-[8px] font-medium">focus</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([type, organization, focus]) => (
              <tr key={type} className="border-t border-[#f0f0f0] odd:bg-white even:bg-[#f8fafc]">
                <td className="px-[9px] py-[9px] text-[#2563eb]">{type}</td>
                <td className="px-[9px] py-[9px] text-[#27272a]">{organization}</td>
                <td className="px-[9px] py-[9px] text-[#52525b]">{focus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-[12px] flex items-center justify-between gap-[8px] text-[10px]">
        <span className="font-medium text-[#2563eb]">▱ Export anytime</span>
        <Link href="/editor" className="font-semibold text-[#2563eb]">
          Try CSV Mode →
        </Link>
      </div>
    </div>
  );
}

const resumeFeatures = [
  {
    title: "Simple Form Editing",
    description:
      "Fill in clean fields for experience, projects, education, and skills. Zero coding or CSV knowledge required.",
  },
  {
    title: "Live Instant Preview",
    description:
      "Watch typography, spacing, and page breaks update in real time as you write—so your resume fits cleanly.",
  },
  {
    title: "Curated Themes",
    description:
      "Switch accent colors, typography pairings, and layout rhythm in one click without breaking content structure.",
  },
  {
    title: "Optional CSV Mode",
    description:
      "Whenever you want bulk edits, version diffs, or data portability, inspect the exact same resume as structured CSV.",
  },
  {
    title: "One-Click PDF Export",
    description:
      "Download a crisp, print-ready PDF with real selectable text for job portals, or export clean standalone HTML.",
  },
];

function ResumeFeatureIcon({ index }: { index: number }) {
  const paths = [
    "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z",
    "M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z",
    "M12 3a9 9 0 1 0 9 9c0-1.1-.9-2-2-2h-1.4a1.6 1.6 0 0 1-1.3-2.5A2 2 0 0 0 14.7 4H12Z",
    "M4 4h16v16H4zM8 8h3M8 12h8M8 16h8M14 8h2",
    "M12 3v12M7 10l5 5 5-5M4 20h16",
  ];

  return (
    <span className="grid size-[38px] shrink-0 place-items-center rounded-[9px] border border-[#e4e4e7] bg-white text-[#52525b]">
      <svg
        viewBox="0 0 24 24"
        className="size-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {index === 1 && <circle cx="12" cy="12" r="2.5" />}
        <path d={paths[index]} />
      </svg>
    </span>
  );
}

function ResumeFeatureDemo() {
  const [activeFeature, setActiveFeature] = useState(2);
  const [accent, setAccent] = useState("#2563eb");
  const [fontStyle, setFontStyle] = useState<"sans" | "serif">("sans");
  const [projectAdded, setProjectAdded] = useState(false);

  return (
    <div className="mt-[36px] grid gap-[28px] lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <div role="tablist" aria-label="Resume builder features" className="grid gap-[8px]">
          {resumeFeatures.map((feature, index) => (
            <button
              key={feature.title}
              type="button"
              role="tab"
              aria-selected={activeFeature === index}
              onClick={() => setActiveFeature(index)}
              className={`flex items-start gap-[16px] rounded-[10px] border px-[16px] py-[12px] text-left transition-colors ${
                activeFeature === index
                  ? "border-[#e4e4e7] bg-[#fafafa]"
                  : "border-transparent bg-transparent hover:bg-[#f8f9fc]"
              }`}
            >
              <ResumeFeatureIcon index={index} />
              <span className="min-w-0 pt-[1px]">
                <span className="block text-[14px] font-bold text-[#1f2837]">{feature.title}</span>
                <span className="mt-[4px] block text-[13px] leading-[1.55] text-[#697386]">
                  {feature.description}
                </span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-[14px] rounded-[9px] bg-[#f5f7fb] px-[14px] py-[12px] text-[12px] leading-5 text-[#596579]">
          <strong className="text-[#1f2837]">Zero coding required:</strong> You never have to touch
          CSV or code unless you want to. Visual forms handle every section cleanly.
        </p>
      </div>

      <div className="vizify-resume-canvas rounded-[14px] border border-[#e1e6ef] p-[16px]">
        <div className="flex flex-col gap-[7px]">
          <div className="flex flex-wrap items-center gap-[7px]">
            <span className="text-[11px] font-semibold text-[#697386]">Theme:</span>
            {[
              ["Blue", "#2563eb"],
              ["Indigo", "#4f46e5"],
              ["Emerald", "#059669"],
              ["Obsidian", "#334155"],
              ["Crimson", "#dc2626"],
            ].map(([label, color]) => (
              <button
                key={label}
                type="button"
                aria-label={`Apply ${label} theme`}
                aria-pressed={accent === color}
                onClick={() => setAccent(color)}
                className={`inline-flex items-center gap-[6px] rounded-full border px-[9px] py-[6px] text-[10px] font-semibold ${
                  accent === color
                    ? "border-[#d4d4d8] bg-[#202023] text-white"
                    : "border-[#e4e4e7] bg-white text-[#52525b] hover:bg-[#f8f9fc]"
                }`}
              >
                <span className="size-[8px] rounded-full" style={{ backgroundColor: color }} />
                {label}
              </button>
            ))}
          </div>
          <div className="flex gap-[6px]">
            {(["sans", "serif"] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setFontStyle(style)}
                className={`rounded-[7px] px-[9px] py-[6px] text-[10px] font-semibold ${
                  fontStyle === style
                    ? "bg-[#1f2837] text-white"
                    : "border border-[#dfe4ec] bg-white"
                }`}
              >
                {style === "sans" ? "Modern Sans" : "Editorial Serif"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-[12px] flex flex-wrap items-center justify-between gap-[8px] rounded-[8px] bg-white px-[10px] py-[8px]">
          <span className="text-[10px] text-[#697386]">
            Auto-reflow test — no dragging fragile text boxes:
          </span>
          <button
            type="button"
            onClick={() => setProjectAdded((added) => !added)}
            className="rounded-[6px] bg-[#1f2837] px-[9px] py-[6px] text-[10px] font-semibold text-white"
          >
            {projectAdded ? "− Remove New Project" : "+ Insert New Project"}
          </button>
        </div>

        <div
          className={`mt-[12px] min-h-[440px] bg-white p-[20px] shadow-[0_8px_24px_rgba(31,40,55,0.08)] ${fontStyle === "serif" ? "font-serif" : ""}`}
        >
          <div className="flex items-start justify-between gap-[12px]">
            <div>
              <h3 className="text-[21px] font-bold">Dev Patel</h3>
              <p className="mt-[3px] text-[10px] text-[#697386]">
                Toronto, ON · dev@vizify.dev · github.com/devpatel
              </p>
            </div>
            <span className="rounded-full bg-[#f2f4f8] px-[8px] py-[4px] text-[9px] text-[#697386]">
              A4 Sheet
            </span>
          </div>
          <p className="mt-[7px] text-[12px] font-semibold" style={{ color: accent }}>
            Full-Stack Software Engineer
          </p>
          <div className="mt-[12px] h-[2px]" style={{ backgroundColor: accent }} />
          <p className="mt-[12px] text-[9px] font-bold tracking-[0.12em]" style={{ color: accent }}>
            EXPERIENCE
          </p>
          <div className="mt-[7px] flex justify-between gap-[8px] text-[10px] font-semibold">
            <span>Software Engineer · Veridian Labs</span>
            <span className="shrink-0 text-[9px] font-normal text-[#697386]">2024 – Present</span>
          </div>
          <ul className="mt-[6px] list-disc space-y-[5px] pl-[14px] text-[9px] leading-[1.55]">
            <li>
              Reduced analytics dashboard query latency by 42% by introducing materialized
              PostgreSQL rollups and incremental client caching.
            </li>
            <li>
              Built an accessible CSV import pipeline validating 15k+ records in-browser with inline
              row-level error recovery.
            </li>
          </ul>
          <p className="mt-[12px] text-[9px] font-bold tracking-[0.12em]" style={{ color: accent }}>
            SELECTED PROJECTS
          </p>
          <p className="mt-[6px] text-[10px] font-semibold">OpenMetrics CLI</p>
          <p className="text-[9px] text-[#697386]">TypeScript · Node.js · CSV</p>
          <p className="mt-[4px] text-[9px] leading-[1.5]">
            Open-source schema validator and tabular diff utility for structured engineering logs
            with 840+ developer installs.
          </p>
          {projectAdded && (
            <div className="mt-[10px] border-l-2 pl-[8px]" style={{ borderColor: accent }}>
              <p className="text-[10px] font-semibold">Campus Event Portal</p>
              <p className="mt-[3px] text-[9px]">
                Built a unified registration flow for student organizations.
              </p>
            </div>
          )}
          <div className="mt-[12px] grid grid-cols-2 gap-[12px] border-t border-[#e1e6ef] pt-[10px]">
            <div>
              <p className="text-[9px] font-bold tracking-[0.1em]" style={{ color: accent }}>
                EDUCATION
              </p>
              <p className="mt-[4px] text-[9px] font-semibold">B.Sc. Computer Science</p>
              <p className="text-[8px] text-[#697386]">University of Waterloo · 2020 – 2024</p>
            </div>
            <div>
              <p className="text-[9px] font-bold tracking-[0.1em]" style={{ color: accent }}>
                TECHNICAL STACK
              </p>
              <p className="mt-[4px] text-[8px] leading-[1.5]">
                TypeScript · React · PostgreSQL · Node.js · Python · Docker
              </p>
            </div>
          </div>
          <div className="mt-[14px] flex items-center justify-between border-t border-[#e1e6ef] pt-[8px] text-[8px] text-[#697386]">
            <span>A4 · 1-Page Auto-Reflow</span>
            <span>Clean single-column text</span>
          </div>
        </div>
      </div>
    </div>
  );
}

type CareerEntry = {
  title: string;
  date: string;
  organization: string;
  highlight: string;
};

type CareerStage = {
  label: string;
  presetId: ProfessionPresetId;
  layout: string;
  headline: string;
  description: string;
  points: string[];
  name: string;
  role: string;
  contact: string;
  section: string;
  focus: string;
  entries: [CareerEntry, CareerEntry];
};

const careerStages: CareerStage[] = [
  {
    label: "Students & Freshers",
    presetId: "campus",
    layout: "Campus & Project-First Layout",
    headline: "Turn projects, coursework, and campus work into a clear story.",
    description:
      "When you do not have five years of job titles, standard CV templates leave awkward blank space. Vizify elevates shipped projects, lab work, and technical depth cleanly.",
    points: [
      "Project-first section ordering so capstone work and open-source repos lead the page.",
      "Guided prompts that translate vague academic tasks into concrete engineering or research outcomes.",
      "Export print-sharp single-page PDFs formatted cleanly for campus placement portals.",
    ],
    name: "Rohan Mehta",
    role: "Final-Year Computer Science Student",
    contact: "Pune · rohan.mehta@vizify.dev · github.com/rohan-m",
    section: "Selected Projects",
    focus: "TypeScript · React · Python · SQL · Git · Docker",
    entries: [
      {
        title: "Distributed Quiz Engine",
        date: "Spring 2026",
        organization: "Capstone Project · Go, WebSockets, React",
        highlight:
          "Built real-time classroom polling with optimistic updates and CSV gradebook exports for 240 concurrent students.",
      },
      {
        title: "Transit Delay Visualizer",
        date: "Winter 2025",
        organization: "Open Source · Python, DuckDB",
        highlight:
          "Parsed 6 months of public bus GTFS feeds into interactive route reliability heatmaps.",
      },
    ],
  },
  {
    label: "Internship Applicants",
    presetId: "campus",
    layout: "Multi-Track Internship Focus",
    headline: "Tailor one structured career record for ten different summer roles.",
    description:
      "Applying to backend, frontend, and data internships usually means juggling broken Word copies. Keep one CSV source of truth and surface the right projects for each application.",
    points: [
      "Toggle project highlights in or out without reformatting margins or breaking page alignment.",
      "Highlight coursework, hackathons, and club leadership with balanced visual hierarchy.",
      "Prepare clean, ATS-readable typography that recruiters can scan in seconds.",
    ],
    name: "Maya Lin",
    role: "Software & Data Internship Candidate",
    contact: "Toronto · maya.lin@vizify.dev · linkedin.com/in/mayalin",
    section: "Hands-on Experience & Hackathons",
    focus: "JavaScript · Python · React · SQL · Figma · Pandas",
    entries: [
      {
        title: "Undergraduate Research Assistant",
        date: "2025 – Present",
        organization: "HCI Visualization Lab",
        highlight:
          "Designed interactive scatter-plot brushing prototypes tested across 18 usability sessions.",
      },
      {
        title: "Hackathon Finalist — MedRoute",
        date: "Nov 2025",
        organization: "36-Hour Build · Next.js, Postgres",
        highlight:
          "Shipped an offline-first clinic triage tracker with instant CSV handoff for volunteer nurses.",
      },
    ],
  },
  {
    label: "Software Engineers",
    presetId: "engineer",
    layout: "Systems & Architecture Focus",
    headline: "Treat your career history like structured data, not fragile formatting.",
    description:
      "Edit in clean visual forms when iterating quickly, or inspect the underlying CSV whenever you want versionable, portable career entries across backend, full-stack, and systems roles.",
    points: [
      "Maintain one canonical dataset of systems built, scale constraints, and shipped architecture.",
      "Switch between concise 1-page recruiter views and technical deep-dive layouts effortlessly.",
      "Zero broken line wraps, clean monospace metadata, and portable CSV export you own forever.",
    ],
    name: "Arjun Nair",
    role: "Senior Software Engineer",
    contact: "San Francisco · arjun@vizify.dev · github.com/arjunnair",
    section: "Engineering Experience",
    focus: "Go · TypeScript · PostgreSQL · Redis · Kubernetes · AWS",
    entries: [
      {
        title: "Senior Backend Engineer",
        date: "2023 – Present",
        organization: "Meridian Cloud",
        highlight:
          "Redesigned webhook delivery queues in Go and Redis, reducing p99 retry latency from 4.2s to 380ms.",
      },
      {
        title: "Software Engineer",
        date: "2021 – 2023",
        organization: "Stackline Commerce",
        highlight:
          "Built multi-tenant catalog indexing pipelines processing 1.8M SKU updates daily with zero downtime.",
      },
    ],
  },
  {
    label: "Data Analysts",
    presetId: "analyst",
    layout: "Decision & Metric Clarity",
    headline: "Surface measurable business decisions, not a laundry list of tools.",
    description:
      "Recruiters want to see how your SQL models, dashboards, and experiments drove product or revenue decisions. Vizify keeps metrics scannable and visually crisp.",
    points: [
      "Tabular-numeral typography keeps financial figures, percentages, and timelines aligned.",
      "Work directly with CSV tables if you prefer managing your experience records like a dataset.",
      "Pair technical stacks (SQL, dbt, Python) cleanly alongside domain impact bullets.",
    ],
    name: "Priya Krishnan",
    role: "Product Data Analyst",
    contact: "London · priya.k@vizify.dev · portfolio.vizify.dev/priya",
    section: "Analytics Impact",
    focus: "SQL · Python · dbt · BigQuery · Looker · A/B Testing",
    entries: [
      {
        title: "Product Data Analyst",
        date: "2023 – Present",
        organization: "Harbor Fintech",
        highlight:
          "Identified a 19% onboarding drop-off via funnel cohort analysis in dbt + BigQuery, guiding a 2-step KYC redesign.",
      },
      {
        title: "Business Intelligence Analyst",
        date: "2021 – 2023",
        organization: "Cinder Logistics",
        highlight:
          "Consolidated 14 regional spreadsheet trackers into one executive Looker model refreshed hourly.",
      },
    ],
  },
  {
    label: "Business & Product",
    presetId: "product",
    layout: "Product & Strategy Narrative",
    headline: "Frame cross-functional outcomes with editorial restraint.",
    description:
      "Product managers, strategy leads, and operations specialists need resumes that read like sharp memos — clear problem framing, ownership, and shipped outcomes.",
    points: [
      "Editorial typography presets designed for executive readability and calm white space.",
      "Separate strategic initiatives, launches, and cross-functional leadership cleanly.",
      "Tailor emphasis between B2B SaaS, growth, or platform PM roles from one master workspace.",
    ],
    name: "Elena Alvarez",
    role: "Senior Product Manager",
    contact: "New York · elena@vizify.dev · linkedin.com/in/elena-pm",
    section: "Product Leadership",
    focus: "Product Strategy · SQL · User Research · Pricing · B2B SaaS · Roadmapping",
    entries: [
      {
        title: "Senior Product Manager — Core Workflow",
        date: "2023 – Present",
        organization: "Latticework Docs",
        highlight:
          "Led a 9-person engineering and design squad to launch collaborative templates, lifting team activation across SMB accounts.",
      },
      {
        title: "Product Manager",
        date: "2020 – 2023",
        organization: "Kite Payments",
        highlight:
          "Shipped self-serve invoice reconciliation workflows cutting manual finance support tickets by 34%.",
      },
    ],
  },
  {
    label: "Experienced",
    presetId: "engineer",
    layout: "Executive Scope & Focus",
    headline: "Condense a decade of work without losing senior judgment.",
    description:
      "Managing 8+ years of roles, advisory work, and speaking engagements gets messy fast. Vizify lets you keep your complete career archive structured while exporting focused 1- or 2-page views.",
    points: [
      "Archive older roles safely in your structured dataset without deleting them permanently.",
      "Highlight leadership scope, team scale, and architectural or commercial ownership cleanly.",
      "Spin up role-specific versions for Staff IC, Engineering Manager, or VP tracks in minutes.",
    ],
    name: "David Okafor",
    role: "Engineering Manager — Platform",
    contact: "Austin · david@vizify.dev · github.com/dokafor",
    section: "Leadership & Track Record",
    focus: "Org Design · Distributed Systems · Hiring · Technical Strategy · SOC2 · Go",
    entries: [
      {
        title: "Engineering Manager",
        date: "2022 – Present",
        organization: "Clearpath Health",
        highlight:
          "Scaled platform engineering from 6 to 18 engineers across 3 squads while maintaining 99.98% API reliability.",
      },
      {
        title: "Staff Software Engineer",
        date: "2019 – 2022",
        organization: "Clearpath Health",
        highlight:
          "Defined company-wide observability standards and mentored 10+ mid-level engineers to senior promotions.",
      },
    ],
  },
  {
    label: "Career Switchers",
    presetId: "engineer",
    layout: "Transferable Strengths Layout",
    headline: "Bridge prior domain mastery with your new target craft.",
    description:
      "Standard reverse-chronological resumes bury transferable strengths. Vizify helps you foreground relevant projects, certifications, and cross-domain proof points right where reviewers look first.",
    points: [
      "Reorder sections freely so newly built projects and skills lead ahead of unrelated legacy titles.",
      "Reframe domain knowledge (healthcare, finance, teaching, ops) as a concrete differentiator.",
      "Compare your transferable proof points against target job descriptions with clarity.",
    ],
    name: "Clara Novak",
    role: "Transitioning to UX & Frontend Engineering",
    contact: "Berlin · clara.novak@vizify.dev · clara.vizify.dev",
    section: "Transferable Projects & Background",
    focus: "React · TypeScript · Accessibility · Figma · Process Design · User Testing",
    entries: [
      {
        title: "Interactive Patient Intake Builder",
        date: "2026",
        organization: "Independent Build · React, TypeScript, WCAG AA",
        highlight:
          "Applied 5 years of clinical operations knowledge to build an accessible multi-step intake form reducing patient input friction.",
      },
      {
        title: "Clinical Operations Coordinator",
        date: "2021 – 2025",
        organization: "Nordic Care Group",
        highlight:
          "Mapped scheduling bottlenecks across 4 clinics and partnered with software vendors to streamline intake tooling.",
      },
    ],
  },
];

const improvementExamples = [
  {
    label: "College Project",
    before: "Built a web app for college.",
    after:
      "Engineered a full-stack campus event portal in React and PostgreSQL, streamlining registration for 1,200+ students across 14 clubs.",
    reason: "Adds stack specificity, audience scope, and concrete outcome.",
  },
  {
    label: "Summer Intern",
    before: "Helped the data team make weekly reports in Excel.",
    after:
      "Automated 6 weekly retention reports in SQL and Python, reducing recurring manual analyst prep from 5 hours to 15 minutes.",
    reason: "Clarifies ownership and measurable time saved without inventing duties.",
  },
  {
    label: "Career Switch",
    before: "Managed customer emails and tracked support issues.",
    after:
      "Analyzed 400+ monthly support tickets to categorize top onboarding friction points, informing 3 product UX fixes with engineering.",
    reason: "Translates operations experience into product-focused problem solving.",
  },
];

const improvementDemoStages = [
  { example: 0, target: "Frontend SWE", trimmed: false, durationMs: 2000 },
  { example: 1, target: "Data Analyst", trimmed: false, durationMs: 4000 },
  { example: 2, target: null, trimmed: true, durationMs: 3000 },
] as const;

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

const workflowSteps = [
  {
    number: "01",
    status: "Available Now",
    title: "Create your resume",
    copy: "Build cleanly with guided visual forms or optional CSV entries, curated themes, and instant live A4 preview.",
  },
  {
    number: "02",
    status: "In Development",
    title: "Improve your content",
    copy: "Refine weak bullets into concrete impact statements and surface unique projects with inline AI diffs.",
  },
  {
    number: "03",
    status: "Coming Soon",
    title: "Tailor it to opportunities",
    copy: "Inspect structural readability with ATS Observer and adjust emphasis cleanly for each job description.",
  },
  {
    number: "04",
    status: "Available Now",
    title: "Apply with confidence",
    copy: "Export print-sharp PDF or HTML versions and keep your structured career data ready for the next step.",
  },
];

const footerTargets: Record<string, string> = {
  "CSV Data Model": "#data-control",
  "AI Content Tools": "#improve",
  "ATS Observer": "#optimize",
  "Curated Themes": "#create",
  "CSV Mode": "#data-control",
  "Career Presets": "#career-stages",
  "How It Works": "#how-it-works",
  "Explore Workspace": "#experience",
  FAQ: "#faq",
  "Data Ownership": "#data-control",
  "Browser-Local Privacy": "#data-control",
  "Terms of Use": "/terms",
};

export default function LaunchPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [heroAccent, setHeroAccent] = useState("#2563eb");
  const [activeCareerStage, setActiveCareerStage] = useState(0);
  const [activeCareerEntry, setActiveCareerEntry] = useState(0);
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [activeImprovement, setActiveImprovement] = useState(0);
  const [activeTailorTarget, setActiveTailorTarget] = useState<
    "Frontend SWE" | "Data Analyst" | null
  >("Frontend SWE");
  const [activeDemoStep, setActiveDemoStep] = useState(0);
  const [isBulletTrimmed, setIsBulletTrimmed] = useState(false);
  const [comparisonView, setComparisonView] = useState<"Flat CV" | "Elevated">("Elevated");
  const [demoPlaying, setDemoPlaying] = useState(true);
  const [activeJobDescription, setActiveJobDescription] = useState<"Frontend" | "Analyst">(
    "Frontend",
  );
  const [selectedCsvRow, setSelectedCsvRow] = useState(0);
  const [enabledCsvRows, setEnabledCsvRows] = useState<string[]>(
    csvCareerRows.map((row) => row.role),
  );
  const [activeCareerVersion, setActiveCareerVersion] = useState(0);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState(0);

  useEffect(() => {
    if (!demoPlaying) return;

    const timer = window.setTimeout(() => {
      const nextStep = (activeDemoStep + 1) % improvementDemoStages.length;
      const stage = improvementDemoStages[nextStep];
      setActiveDemoStep(nextStep);
      setActiveImprovement(stage.example);
      setActiveTailorTarget(stage.target);
      setIsBulletTrimmed(stage.trimmed);
    }, improvementDemoStages[activeDemoStep].durationMs);

    return () => window.clearTimeout(timer);
  }, [activeDemoStep, demoPlaying]);

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip bg-paper text-ink">
      <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between border-b border-[#edf0f5] bg-white/90 px-[16px] font-[family-name:var(--font-plus-jakarta)] backdrop-blur-md sm:px-[40px]">
        <Link href="/" aria-label="Vizify home" className="relative z-10">
          <LandingLogo />
        </Link>

        <nav
          aria-label="Primary"
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-[28px] text-[13px] font-medium text-[#3d4656] md:flex"
        >
          <a href="#experience" className="hover:text-[#3155c8]">
            Explore
          </a>
          <a href="#create" className="hover:text-[#3155c8]">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-[#3155c8]">
            How It Works
          </a>
          <a href="#data-control" className="hover:text-[#3155c8]">
            About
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
                ["Explore", "#experience"],
                ["Features", "#create"],
                ["How It Works", "#how-it-works"],
                ["About", "#data-control"],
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
            if (!bounds.width || !bounds.height) return;
            event.currentTarget.style.setProperty(
              "--hero-pointer-x",
              `${Math.round(((event.clientX - bounds.left) / bounds.width) * 100)}%`,
            );
            event.currentTarget.style.setProperty(
              "--hero-pointer-y",
              `${Math.round(((event.clientY - bounds.top) / bounds.height) * 100)}%`,
            );
          }}
          onPointerLeave={(event) => {
            event.currentTarget.style.setProperty("--hero-pointer-x", "50%");
            event.currentTarget.style.setProperty("--hero-pointer-y", "42%");
          }}
        >
          <p className="text-[14px] font-semibold sm:text-[15px]" style={{ color: heroAccent }}>
            Build. Improve. Tailor. Get noticed.
          </p>
          <h1 className="mx-auto mt-[18px] max-w-[720px] text-[36px] font-bold leading-[1.04] tracking-[-0.055em] text-[#101827] sm:text-[58px]">
            Your career deserves
            <br />
            more than a resume.
          </h1>
          <p className="mx-auto mt-[22px] max-w-[520px] text-[17px] leading-[1.55] text-[#657087] sm:text-[18px]">
            One structured career file that connects your projects, CSV data, honest AI rewrites,
            and job-specific tailoring—ready to export cleanly whenever opportunity knocks.
          </p>
          <div className="mt-[30px] flex flex-col items-center justify-center gap-[12px] sm:flex-row">
            <Link
              href="/editor"
              className="flex h-[48px] w-full items-center justify-center gap-[12px] rounded-[8px] bg-[#111827] px-[22px] text-[14px] font-semibold text-white shadow-[0_8px_18px_rgba(17,24,39,0.1)] sm:w-auto sm:min-w-[204px]"
            >
              Start Building Free <ArrowIcon />
            </Link>
            <Link
              href="#data-control"
              className="flex h-[48px] w-full items-center justify-center rounded-[8px] border border-[#e4e4e7] bg-white px-[22px] text-[14px] font-semibold text-[#111827] sm:w-auto sm:min-w-[224px]"
            >
              See How CSV Sync Works
            </Link>
          </div>
          <div className="mt-[24px] flex flex-wrap items-center justify-center gap-x-[20px] gap-y-[12px] text-[12px] text-[#657087] sm:text-[13px]">
            <p>
              Resume Builder &amp; CSV Sync:{" "}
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
        </section>

        <section id="experience" className="bg-[#fafafa] px-[24px] py-[96px] sm:px-[40px]">
          <SectionHeading
            eyebrow="The Vizify Experience"
            title="Everything your resume journey needs."
            copy="Start with the resume builder and structured CSV workspace available today, with honest AI refinement and application-prep tools rolling out right beside it."
          />
          <div className="mx-auto mt-[48px] grid max-w-[1180px] gap-[18px] lg:grid-cols-2">
            {[
              [
                "Create",
                "Available Now",
                "Create a resume that represents your skills, experience and potential.",
                "Resume Builder · Live Preview · Themes · Customization · Export",
                "green",
              ],
              [
                "Manage",
                "Available Now",
                "Structured power without the code—keep your career data portable, clean, and versionable without compiling raw markup.",
                "Structured CSV Data · Form Editing · Portability · Multi-Version",
                "green",
              ],
              [
                "Improve",
                "In Development",
                "Turn your existing resume into a stronger representation of your abilities.",
                "AI Tailor Chat · Resume Differentiator · Inline Content Refinement",
                "blue",
              ],
              [
                "Optimize",
                "Coming Soon",
                "Understand your resume better and prepare it for the opportunities you're targeting.",
                "ATS Observer · Job-Specific Tailoring · JD Analysis",
                "gray",
              ],
            ].map(([title, status, copy, tags, tone]) => (
              <article
                key={title}
                className="rounded-[16px] border border-[#e1e6ef] bg-white p-[24px] shadow-[0_10px_30px_rgba(31,40,55,0.04)]"
              >
                <div className="flex items-center justify-between gap-[12px]">
                  <div className="flex items-center gap-[10px]">
                    <ExperienceCardIcon title={title} />
                    <h3 className="text-[18px] font-bold">{title}</h3>
                  </div>
                  <span
                    className={`shrink-0 text-[10px] font-semibold ${
                      tone === "green"
                        ? "text-[#31826b]"
                        : tone === "blue"
                          ? "text-[#4f67b7]"
                          : "text-[#71717a]"
                    }`}
                  >
                    {status}
                  </span>
                </div>
                <p className="mt-[14px] max-w-[520px] text-[15px] leading-6 text-[#697386]">
                  {copy}
                </p>
                <p className="mt-[12px] text-[12px] font-semibold text-[#4d5669]">{tags}</p>
                {title === "Create" && <CreateCardDemo />}
                {title === "Manage" && <ManageCardDemo />}
                {title === "Improve" && (
                  <div className="mt-[24px] rounded-[12px] bg-[#171719] p-[16px] text-[10px] leading-[1.6] text-white">
                    <p className="text-[#ee5972] line-through">
                      − Worked on backend API endpoints for checkout.
                    </p>
                    <p className="mt-[8px] text-[#91e4c2]">
                      + Implemented idempotent Stripe webhook handlers in Node.js, eliminating
                      duplicate order retries during peak traffic.
                    </p>
                  </div>
                )}
                {title === "Optimize" && (
                  <ul className="mt-[24px] grid gap-[10px] rounded-[12px] border border-[#e5e5e5] bg-[#fafafa] p-[16px] text-[11px] text-[#52525b]">
                    {[
                      "Selectable single-column text",
                      "Standard section headings",
                      "Role keyword gap highlights",
                      "JD requirement mapping",
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-[8px]">
                        <span className="text-[#71717a]" aria-hidden="true">
                          ◎
                        </span>
                        {item}
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        </section>

        <section id="create" className="bg-white px-[24px] py-[96px] text-[#101827] sm:px-[40px]">
          <div className="mx-auto max-w-[1180px]">
            <div className="flex flex-col items-start justify-between gap-[24px] sm:flex-row sm:items-end">
              <div>
                <div className="flex flex-wrap items-center gap-[10px]">
                  <p className="text-[13px] font-semibold text-[#3155c8]">
                    Clean structure that stays intact
                  </p>
                  <span className="font-mono text-[11px] text-[#31826b]">Available Now</span>
                </div>
                <h2 className="mt-[14px] text-[38px] font-bold leading-[1.12] tracking-[-0.04em] sm:text-[52px]">
                  Your experience. Your style. Your resume.
                </h2>
                <p className="mt-[18px] text-[17px] leading-7 text-[#697386]">
                  Add a new project or internship and watch spacing reflow automatically—never drag
                  fragile text boxes or wrestle with broken margins again.
                </p>
              </div>
              <Link
                href="/editor"
                className="mt-[26px] inline-flex h-[52px] items-center rounded-[9px] bg-[#111827] px-[18px] text-[14px] font-bold text-white"
              >
                Launch Resume Builder <span className="ml-[10px]">→</span>
              </Link>
            </div>
            <ResumeFeatureDemo />
          </div>
        </section>

        <section
          id="improve"
          className="vizify-ai-improvement bg-[#0d0d0f] px-[24px] py-[88px] text-white sm:px-[40px] sm:py-[104px]"
        >
          <div className="mx-auto max-w-[1180px]">
            <header className="flex flex-col justify-between gap-[22px] lg:flex-row lg:items-end">
              <div className="max-w-[860px]">
                <div className="flex flex-wrap items-center gap-[10px]">
                  <span className="text-[13px] font-semibold text-[#9b8cff]">
                    AI-Powered Improvement
                  </span>
                  <span className="font-mono text-[11px] text-[#9da8bd]">In Development</span>
                </div>
                <h2 className="mt-[14px] text-[36px] font-bold leading-[1.08] tracking-[-0.04em] sm:text-[48px]">
                  Don&apos;t just write your resume. Make it stronger.
                </h2>
                <p className="mt-[14px] max-w-[800px] text-[15px] leading-7 text-[#b8b8c0] sm:text-[16px]">
                  No generic chatbot bubbles. Vizify&apos;s upcoming AI tools run like Raycast-speed
                  command diffs—sharpening what you actually built while keeping every fact
                  verifiable.
                </p>
              </div>
              <button
                type="button"
                aria-pressed={demoPlaying}
                onClick={() => setDemoPlaying((playing) => !playing)}
                className="shrink-0 rounded-[9px] border border-[#3b3b40] bg-[#161618] px-[14px] py-[10px] text-[12px] font-semibold text-white transition-colors hover:bg-[#202023]"
              >
                {demoPlaying ? "Pause Live Demo" : "Play Live Demo"}
              </button>
            </header>
            <div className="mt-[30px] grid gap-[16px] lg:grid-cols-3">
              <article className="flex min-w-0 flex-col rounded-[14px] border border-[#343437] bg-[#171719] p-[20px] sm:p-[22px]">
                <div className="flex items-center justify-between gap-[8px] border-b border-[#343437] pb-[15px]">
                  <div className="flex min-w-0 items-center gap-[10px]">
                    <span className="text-[#9b8cff]">
                      <ImprovementIcon kind="diff" />
                    </span>
                    <h3 className="text-[16px] font-bold">AI Content Diff</h3>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#9da8bd]">
                    In Development
                  </span>
                </div>
                <p className="mt-[16px] text-[13px] leading-6 text-[#c2c2c8]">
                  Turn vague one-liners into concrete, impact-driven bullets with transparent
                  before-and-after diffs.
                </p>
                <div className="mt-[16px] flex flex-wrap gap-[7px]">
                  {improvementExamples.map((example, index) => (
                    <button
                      key={example.label}
                      type="button"
                      aria-pressed={activeImprovement === index}
                      onClick={() => setActiveImprovement(index)}
                      className={`rounded-[8px] border px-[10px] py-[7px] text-[11px] font-semibold transition-colors ${
                        activeImprovement === index
                          ? "border-[#6249ef] bg-[#5b3cf0] text-white"
                          : "border-[#37373b] bg-[#202023] text-[#d0d0d5] hover:bg-[#29292d]"
                      }`}
                    >
                      {example.label}
                    </button>
                  ))}
                </div>
                <div className="mt-[16px] grid gap-[8px]">
                  <div
                    role="group"
                    aria-label="AI content diff preview"
                    data-demo-playing={demoPlaying}
                    className="vizify-ai-diff-preview overflow-hidden rounded-[9px] border border-[#333337] bg-[#101012]"
                  >
                    <div className="border-b border-[#333337] px-[13px] py-[12px]">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#a0a0a8]">
                        Before
                      </p>
                      <p
                        key={`before-${activeImprovement}`}
                        className="vizify-demo-content mt-[7px] text-[12px] leading-5 text-[#e47c83] line-through decoration-[#b54f59]"
                      >
                        − {improvementExamples[activeImprovement].before}
                      </p>
                    </div>
                    <div className="bg-[#17151d] px-[13px] py-[12px]">
                      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#b5a8ff]">
                        Proposed After
                      </p>
                      <p
                        key={`after-${activeImprovement}`}
                        className="vizify-demo-content mt-[7px] font-mono text-[12px] leading-5 text-[#6cd8b2]"
                      >
                        + {improvementExamples[activeImprovement].after}
                      </p>
                    </div>
                    <p
                      key={`reason-${activeImprovement}`}
                      className="vizify-demo-content border-t border-[#333337] bg-[#101012] px-[13px] py-[10px] text-[11px] leading-5 text-[#b8b8c0]"
                    >
                      {improvementExamples[activeImprovement].reason}
                    </p>
                  </div>
                </div>
              </article>

              <article className="flex min-w-0 flex-col rounded-[14px] border border-[#343437] bg-[#171719] p-[20px] sm:p-[22px]">
                <div className="flex items-center justify-between gap-[8px] border-b border-[#343437] pb-[15px]">
                  <div className="flex min-w-0 items-center gap-[10px]">
                    <span className="text-[#9b8cff]">
                      <ImprovementIcon kind="tailor" />
                    </span>
                    <h3 className="text-[16px] font-bold">AI Tailor Chat</h3>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#9da8bd]">
                    In Development
                  </span>
                </div>
                <p className="mt-[16px] text-[13px] leading-6 text-[#c2c2c8]">
                  Issue focused refinement commands to reshape experience entries for a specific
                  target role—without losing your voice.
                </p>
                <div
                  role="group"
                  aria-label="AI tailor demo"
                  className="mt-[16px] overflow-hidden rounded-[9px] border border-[#343437] bg-[#101012]"
                >
                  <TypingCommand
                    key={activeTailorTarget ?? "one-line-trim"}
                    command={
                      activeTailorTarget === "Frontend SWE"
                        ? "Tailor experience bullet for Frontend Engineer JD"
                        : activeTailorTarget === "Data Analyst"
                          ? "Reframe project highlight for Product Data Analyst role"
                          : "Tighten bullet to fit"
                    }
                  />
                  <div className="flex flex-wrap gap-[7px] border-b border-[#343437] px-[11px] py-[9px]">
                    {(["Frontend SWE", "Data Analyst"] as const).map((target) => (
                      <button
                        key={target}
                        type="button"
                        aria-pressed={activeTailorTarget === target}
                        onClick={() => {
                          setActiveTailorTarget(target);
                          setIsBulletTrimmed(false);
                        }}
                        className={`rounded-[8px] border px-[10px] py-[7px] text-[11px] font-semibold transition-colors ${
                          activeTailorTarget === target
                            ? "border-[#6249ef] bg-[#5b3cf0] text-white"
                            : "border-[#37373b] bg-[#202023] text-[#d0d0d5] hover:bg-[#29292d]"
                        }`}
                      >
                        {target}
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={isBulletTrimmed}
                      onClick={() => setIsBulletTrimmed((trimmed) => !trimmed)}
                      className={`rounded-[8px] border px-[10px] py-[7px] text-[11px] font-semibold transition-colors ${
                        isBulletTrimmed
                          ? "border-[#6249ef] bg-[#5b3cf0] text-white"
                          : "border-[#37373b] bg-[#202023] text-[#d0d0d5] hover:bg-[#29292d]"
                      }`}
                    >
                      One-Line Trim
                    </button>
                  </div>
                  <div className="bg-[#101012] px-[13px] py-[12px]">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#b5a8ff]">
                      Proposed Entry Output
                    </p>
                    <p
                      key={`entry-${activeTailorTarget}-${isBulletTrimmed}`}
                      className="vizify-demo-content mt-[8px] text-[12px] leading-5 text-[#ededf0]"
                    >
                      {activeTailorTarget === null
                        ? isBulletTrimmed
                          ? "Shipped React + PostgreSQL campus event portal used by 1,200+ students across 14 clubs."
                          : "Engineered a full-stack campus event portal in React and PostgreSQL, streamlining registration for 1,200+ students across 14 clubs."
                        : activeTailorTarget === "Frontend SWE"
                          ? isBulletTrimmed
                            ? "Built 18 accessible React + TypeScript form primitives, reducing mobile layout shift."
                            : "Built 18 accessible React + TypeScript form primitives with keyboard navigation and zero layout shift across mobile viewports."
                          : isBulletTrimmed
                            ? "Instrumented SQL cohorts across 1,200+ signups to find 28% checkout drop-off."
                            : "Instrumented event tracking and SQL cohort queries across 1,200+ student signups to identify a 28% drop-off at ticket checkout."}
                    </p>
                    <p
                      key={`entry-reason-${activeTailorTarget}-${isBulletTrimmed}`}
                      className="vizify-demo-content mt-[10px] border-t border-[#343039] pt-[8px] text-[11px] leading-5 text-[#b8b8c0]"
                    >
                      {activeTailorTarget === null
                        ? isBulletTrimmed
                          ? "Reduces word count by 32% while preserving every verifiable fact."
                          : "Keeps the strongest project outcome while preserving the original facts."
                        : activeTailorTarget === "Frontend SWE"
                          ? "Prioritizes React, TypeScript, and accessibility signals from the posting."
                          : "Elevates SQL instrumentation and funnel insight over UI implementation."}
                    </p>
                  </div>
                </div>
              </article>

              <article className="flex min-w-0 flex-col rounded-[14px] border border-[#343437] bg-[#171719] p-[20px] sm:p-[22px]">
                <div className="flex items-center justify-between gap-[8px] border-b border-[#343437] pb-[15px]">
                  <div className="flex min-w-0 items-center gap-[10px]">
                    <span className="text-[#9b8cff]">
                      <ImprovementIcon kind="signal" />
                    </span>
                    <h3 className="text-[16px] font-bold">Resume Differentiator</h3>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#9da8bd]">
                    In Development
                  </span>
                </div>
                <p className="mt-[16px] text-[13px] leading-6 text-[#c2c2c8]">
                  A flat list of job titles hides what makes you worth interviewing. Surface the
                  shipped work and rare combinations that set you apart.
                </p>
                <div className="mt-[16px] flex items-center justify-between gap-[8px] rounded-t-[9px] border border-[#343437] bg-[#101012] px-[12px] py-[10px]">
                  <span className="text-[11px] text-[#a6a6af]">Compare View</span>
                  <div className="flex gap-[5px]">
                    {(["Flat CV", "Elevated"] as const).map((view) => (
                      <button
                        key={view}
                        type="button"
                        aria-pressed={comparisonView === view}
                        onClick={() => setComparisonView(view)}
                        className={`rounded-[7px] border px-[9px] py-[5px] text-[10px] font-semibold transition-colors ${
                          comparisonView === view
                            ? "border-[#6249ef] bg-[#5b3cf0] text-white"
                            : "border-[#37373b] bg-[#202023] text-[#d0d0d5] hover:bg-[#29292d]"
                        }`}
                      >
                        {view}
                      </button>
                    ))}
                  </div>
                </div>
                {comparisonView === "Flat CV" ? (
                  <div className="rounded-b-[9px] border border-t-0 border-[#343437] bg-[#101012] p-[13px]">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#a0a0a8]">
                      Generic CV Summary
                    </p>
                    <p className="mt-[8px] text-[12px] leading-5 text-[#dedee3]">
                      “Hardworking computer science graduate proficient in React, JavaScript, and
                      teamwork. Seeking a challenging role in software development.”
                    </p>
                    <p className="mt-[10px] border-t border-[#303034] pt-[8px] text-[11px] leading-5 text-[#a9a9b1]">
                      Blends in with hundreds of identical applications—buries real shipped work.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-b-[9px] border border-t-0 border-[#343437] bg-[#101012] p-[13px]">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#b5a8ff]">
                      Distinctive Signal Surfaced
                    </p>
                    <p className="mt-[8px] text-[14px] font-semibold leading-5 text-white">
                      Systems engineer who ships user-facing developer tools
                    </p>
                    <div className="mt-[11px] grid gap-[7px]">
                      <p className="rounded-[8px] border border-[#303034] bg-[#19191c] p-[10px] text-[11px] leading-5 text-[#d0d0d5]">
                        <span className="font-mono font-bold text-[#6cd8b2]">Proof 01 · </span>
                        Maintained open-source CSV parser used by 840+ developers.
                      </p>
                      <p className="rounded-[8px] border border-[#303034] bg-[#19191c] p-[10px] text-[11px] leading-5 text-[#d0d0d5]">
                        <span className="font-mono font-bold text-[#6cd8b2]">Proof 02 · </span>
                        Bridged design systems + SQL query tuning on one squad.
                      </p>
                    </div>
                  </div>
                )}
              </article>
            </div>
          </div>
        </section>

        <section id="optimize" className="px-[24px] py-[96px] sm:px-[40px]">
          <div className="mx-auto grid max-w-[1180px] gap-[48px] lg:grid-cols-[1.25fr_0.75fr]">
            <div className="rounded-[14px] border border-[#e1e6ef] bg-[#f8fafc] p-[20px]">
              <div className="flex justify-between">
                <p className="font-bold">ATS Observer &amp; JD Alignment</p>
                <Status>Coming Soon</Status>
              </div>
              <div className="mt-[12px] flex flex-wrap gap-[7px]">
                {(["Frontend", "Analyst"] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={activeJobDescription === role}
                    onClick={() => setActiveJobDescription(role)}
                    className={`rounded-full border px-[10px] py-[6px] text-[10px] font-semibold ${
                      activeJobDescription === role
                        ? "border-[#c9d2ff] bg-[#eef1ff] text-[#3155c8]"
                        : "border-[#e1e6ef] bg-white text-[#697386]"
                    }`}
                  >
                    {role} JD
                  </button>
                ))}
              </div>
              <div className="mt-[18px] grid gap-[12px] sm:grid-cols-2">
                <div className="rounded-[10px] bg-white p-[14px]">
                  <p className="text-[12px] font-bold">Target Job Description</p>
                  <p className="mt-[6px] text-[10px] font-semibold text-[#3155c8]">
                    {activeJobDescription === "Frontend"
                      ? "Northbeam Software · Product UI Team"
                      : "Harbor Fintech · Product Analytics"}
                  </p>
                  <p className="mt-[8px] text-[12px] leading-5 text-[#697386]">
                    {activeJobDescription === "Frontend"
                      ? "“We are looking for a Frontend Engineer experienced in TypeScript, React, accessible component libraries, and client-side performance tuning for data-heavy web apps.”"
                      : "“We are looking for a Product Data Analyst with SQL, Python, dbt, funnel analysis, experimentation, and clear communication of product metrics.”"}
                  </p>
                </div>
                <div className="rounded-[10px] bg-white p-[14px]">
                  <p className="text-[12px] font-bold">Evident in Resume</p>
                  <div className="mt-[8px] flex flex-wrap gap-[6px] text-[11px]">
                    {(activeJobDescription === "Frontend"
                      ? ["TypeScript", "React", "Accessible components", "Client performance"]
                      : ["SQL", "Python", "Funnel analysis", "Product metrics"]
                    ).map((keyword) => (
                      <span
                        key={keyword}
                        className="inline-flex items-center gap-[3px] rounded-full bg-[#edf7f1] px-[8px] py-[5px] text-[#238261]"
                      >
                        <CheckIcon /> {keyword}
                      </span>
                    ))}
                  </div>
                  <p className="mt-[12px] text-[11px] font-bold">Absent in Current Draft</p>
                  <div className="mt-[6px] flex flex-wrap gap-[6px] text-[10px]">
                    {(activeJobDescription === "Frontend"
                      ? ["Playwright E2E testing", "GraphQL caching"]
                      : ["A/B testing", "dbt models"]
                    ).map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-[#fff4ed] px-[8px] py-[5px] text-[#a65f3b]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-[12px] rounded-[10px] bg-white p-[14px]">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-bold">Structural Parse Observations</p>
                  <Status tone="gray">Coming Soon</Status>
                </div>
                <div className="mt-[10px] grid gap-[8px] md:grid-cols-3">
                  {[
                    [
                      "Single-column parse order",
                      "Headings and dates read linearly with zero floating text boxes.",
                    ],
                    [
                      "Standard section labels",
                      "Experience, Projects, Skills, and Education map directly to parser fields.",
                    ],
                    activeJobDescription === "Frontend"
                      ? [
                          "Testing evidence gap",
                          "Posting mentions E2E testing; consider surfacing your QA or CI work if accurate.",
                        ]
                      : [
                          "Experiment evidence gap",
                          "Posting mentions experimentation; surface your A/B testing work if you have relevant evidence.",
                        ],
                  ].map(([label, explanation], index) => (
                    <div key={label} className="rounded-[7px] bg-[#f7f9fc] p-[9px]">
                      <div className="flex items-center justify-between gap-[6px]">
                        <p className="text-[10px] font-semibold">{label}</p>
                        <span className="text-[9px] text-[#697386]">
                          {index < 2 ? "Readable" : "Review"}
                        </span>
                      </div>
                      <p className="mt-[4px] text-[9px] leading-4 text-[#697386]">{explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <p className="text-[13px] font-semibold text-[#3155c8]">Prepare for Opportunities</p>
              <h2 className="mt-[12px] text-[38px] font-bold leading-[1.12] tracking-[-0.04em] sm:text-[48px]">
                Make every application count.
              </h2>
              <p className="mt-[16px] text-[16px] leading-7 text-[#697386]">
                No arbitrary compatibility percentages or black-box gimmicks. Vizify shows you
                clearly how your resume reads structurally and where your real experience aligns
                with a role.
              </p>
              <div className="mt-[22px] grid gap-[10px]">
                {[
                  [
                    "ATS Observer",
                    "Inspect how applicant tracking parsers extract your headings, dates, and bullets so formatting quirks never hide your background.",
                    "Coming Soon",
                  ],
                  [
                    "Job-Specific Tailoring",
                    "Spin up a targeted resume version from your master career entries—reordering projects and tightening bullets for each specific role.",
                    "In Development",
                  ],
                  [
                    "JD Analysis",
                    "Break down a job description into concrete themes and terminology, highlighting relevant skills you already have and real gaps worth addressing honestly.",
                    "Coming Soon",
                  ],
                ].map(([title, copy, status]) => (
                  <article
                    key={title}
                    className="rounded-[10px] border border-[#e1e6ef] bg-white p-[13px]"
                  >
                    <div className="flex items-center justify-between gap-[8px]">
                      <h3 className="text-[13px] font-bold">{title}</h3>
                      <Status tone={status === "In Development" ? "blue" : "gray"}>{status}</Status>
                    </div>
                    <p className="mt-[6px] text-[11px] leading-5 text-[#697386]">{copy}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          id="data-control"
          className="vizify-dot-field relative overflow-hidden px-[24px] py-[96px] text-[#101827] sm:px-[40px]"
        >
          <div className="relative z-10 mx-auto max-w-[1180px]">
            <SectionHeading
              eyebrow="Write once, tailor everywhere"
              title="Your resume shouldn't be locked into one format."
              status="Available Now"
              copy={
                <>
                  Maintain one master career profile instead of juggling{" "}
                  <code className="rounded-[4px] bg-white/80 px-[4px] py-[1px] font-mono text-[0.9em]">
                    Resume_Final_v7_SWE.pdf
                  </code>{" "}
                  copies. Edit visually when you want simplicity, or work in CSV when you want total
                  portability—without compiling raw code.
                </>
              }
            />
            <div className="mt-[36px] overflow-hidden rounded-[16px] border border-[#e1e6ef] bg-white p-[16px] sm:p-[20px]">
              <div className="grid items-stretch gap-[12px] lg:grid-cols-[0.9fr_auto_1.4fr_auto_0.9fr]">
                <article className="rounded-[12px] border border-[#e1e6ef] bg-white p-[18px]">
                  <p className="text-[12px] font-bold text-[#3155c8]">1. Form Editor</p>
                  <p className="mt-[16px] text-[12px] text-[#697386]">
                    Select a CSV row to inspect it visually:
                  </p>
                  <p className="mt-[12px] text-[11px] text-[#697386]">Role</p>
                  <p className="mt-[3px] text-[14px] font-semibold">
                    {csvCareerRows[selectedCsvRow].role}
                  </p>
                  <p className="mt-[10px] text-[11px] text-[#697386]">Organization</p>
                  <p className="mt-[3px] text-[14px] font-semibold">
                    {csvCareerRows[selectedCsvRow].organization}
                  </p>
                  <p className="mt-[10px] text-[11px] text-[#697386]">Highlight</p>
                  <p className="mt-[3px] text-[12px]">{csvCareerRows[selectedCsvRow].highlight}</p>
                </article>
                <span
                  aria-hidden="true"
                  className="hidden items-center justify-center text-[#8794aa] lg:flex"
                >
                  <ArrowIcon />
                </span>
                <article className="overflow-hidden rounded-[12px] border border-[#e1e6ef] bg-white">
                  <div className="border-b border-[#e1e6ef] p-[14px]">
                    <p className="text-[12px] font-bold text-[#3155c8]">
                      2. Structured CSV Data{" "}
                      <span className="float-right text-[#697386]">master_career.csv</span>
                    </p>
                  </div>
                  <p className="px-[12px] pt-[10px] text-[10px] text-[#697386]">
                    Toggle rows for{" "}
                    <strong className="text-[#1f2837]">
                      {careerVersions[activeCareerVersion].name}
                    </strong>{" "}
                    ({enabledCsvRows.length} selected):
                  </p>
                  <table className="w-full text-left text-[10px]">
                    <thead className="bg-[#f2f5fa] text-[#697386]">
                      <tr>
                        <th className="p-[8px]">use</th>
                        <th className="p-[10px]">role</th>
                        <th className="p-[10px]">org</th>
                        <th className="p-[10px]">highlight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {csvCareerRows.map((row, index) => (
                        <tr
                          key={row.role}
                          className={`border-t border-[#e1e6ef] ${
                            selectedCsvRow === index ? "bg-[#f2f5ff]" : ""
                          }`}
                        >
                          <td className="p-[8px]">
                            <input
                              type="checkbox"
                              aria-label={`Include ${row.role} in version`}
                              checked={enabledCsvRows.includes(row.role)}
                              onChange={(event) => {
                                setSelectedCsvRow(index);
                                setEnabledCsvRows((current) =>
                                  event.target.checked
                                    ? [...current, row.role]
                                    : current.filter((role) => role !== row.role),
                                );
                              }}
                            />
                          </td>
                          <td className="p-[8px]">
                            <button
                              type="button"
                              aria-pressed={selectedCsvRow === index}
                              onClick={() => setSelectedCsvRow(index)}
                              className="text-left font-semibold hover:text-[#3155c8]"
                            >
                              {row.role}
                            </button>
                          </td>
                          <td className="p-[8px]">{row.organization}</td>
                          <td className="p-[8px]">{row.highlight}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </article>
                <span
                  aria-hidden="true"
                  className="hidden items-center justify-center text-[#8794aa] lg:flex"
                >
                  <ArrowIcon />
                </span>
                <article className="rounded-[12px] border border-[#e1e6ef] bg-white p-[18px]">
                  <p className="text-[12px] font-bold text-[#3155c8]">3. Versions</p>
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
                      className={`mt-[10px] block w-full rounded-[8px] border p-[10px] text-left text-[12px] ${
                        activeCareerVersion === index
                          ? "border-[#b9c8ff] bg-[#f3f5ff]"
                          : "border-[#e1e6ef] hover:bg-[#f8f9fc]"
                      }`}
                    >
                      <span className="flex justify-between gap-[6px]">
                        <span className="font-semibold">{version.name}</span>
                        <span className="text-[#697386]">{version.rows.length} rows</span>
                      </span>
                      <span className="mt-[3px] block text-[10px] text-[#697386]">
                        {version.focus}
                      </span>
                      <span className="mt-[5px] block font-mono text-[9px] text-[#697386]">
                        {version.filename}
                      </span>
                    </button>
                  ))}
                  <Link
                    href="/editor"
                    className="mt-[10px] inline-flex items-center gap-[5px] text-[11px] font-bold text-[#3155c8]"
                  >
                    Open CSV <ArrowIcon />
                  </Link>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="px-[24px] py-[96px] sm:px-[40px]">
          <div className="mx-auto max-w-[1180px]">
            <div className="flex flex-col items-end justify-between gap-[20px] sm:flex-row">
              <div>
                <p className="text-[13px] font-semibold text-[#3155c8]">How Vizify Works</p>
                <h2 className="mt-[10px] text-[38px] font-bold leading-[1.12] tracking-[-0.04em] sm:text-[42px]">
                  From blank page to targeted application.
                </h2>
              </div>
              <Link
                href={
                  activeWorkflowStep === 0
                    ? "#create"
                    : activeWorkflowStep === 1
                      ? "#improve"
                      : activeWorkflowStep === 2
                        ? "#optimize"
                        : "/editor"
                }
                className="rounded-[9px] py-[8px] text-[14px] font-semibold transition-colors hover:text-[#3155c8]"
              >
                {activeWorkflowStep === 0
                  ? "Start at Step 01 now →"
                  : `Explore Step ${workflowSteps[activeWorkflowStep].number} →`}
              </Link>
            </div>
            <div className="relative mt-[42px]">
              <span
                aria-hidden="true"
                className="absolute left-[24px] right-[24px] top-[23px] hidden h-px bg-[#d4d4d8] lg:block"
              />
              <div className="grid gap-[12px] md:grid-cols-2 lg:grid-cols-4">
                {workflowSteps.map((step, index) => (
                  <button
                    key={step.number}
                    type="button"
                    aria-pressed={activeWorkflowStep === index}
                    onClick={() => setActiveWorkflowStep(index)}
                    className="group relative min-w-0 text-left"
                  >
                    <div className="relative z-10 flex min-h-[48px] items-center gap-[10px]">
                      <span
                        className={`grid size-[46px] shrink-0 place-items-center rounded-[14px] border font-mono text-[13px] transition-colors ${
                          activeWorkflowStep === index
                            ? "border-[#18181b] bg-[#18181b] font-bold text-white"
                            : "border-[#d4d4d8] bg-white text-[#52525b] group-hover:border-[#18181b]"
                        }`}
                      >
                        {step.number}
                      </span>
                      <span
                        className={`text-[11px] font-mono ${
                          step.status === "Available Now"
                            ? "text-[#31826b]"
                            : step.status === "In Development"
                              ? "text-[#4f67b7]"
                              : "text-[#71717a]"
                        }`}
                      >
                        {step.status}
                      </span>
                    </div>
                    <div
                      className={`mt-[12px] min-h-[184px] rounded-[12px] border px-[18px] py-[22px] transition-colors ${
                        activeWorkflowStep === index
                          ? "border-[#d4d4d8] bg-[#fafafa]"
                          : "border-[#e1e6ef] bg-white group-hover:bg-[#fafbfc]"
                      }`}
                    >
                      <h3 className="text-[18px] font-bold">{step.title}</h3>
                      <p className="mt-[8px] text-[13px] leading-6 text-[#697386]">{step.copy}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="career-stages" className="bg-[#fafafa] px-[24px] py-[96px] sm:px-[40px]">
          <SectionHeading
            eyebrow="Built for Every Career Stage"
            title="Designed for how your career actually evolves."
            copy="Whether you're putting together your first campus resume or distilling a decade of leadership, Vizify adapts section emphasis without forcing you to start over."
          />
          <div
            role="tablist"
            aria-label="Career stages"
            className="mx-auto mt-[32px] flex max-w-[1180px] flex-wrap justify-start gap-[8px]"
          >
            {careerStages.map((stage, index) => (
              <button
                key={stage.label}
                id={`career-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={activeCareerStage === index}
                aria-controls="career-stage-panel"
                onClick={() => {
                  setActiveCareerStage(index);
                  setActiveCareerEntry(0);
                }}
                className={`rounded-full border px-[12px] py-[8px] text-[12px] font-semibold ${
                  activeCareerStage === index
                    ? "border-[#111827] bg-[#111827] text-white"
                    : "border-[#dde4ef] bg-white text-[#697386]"
                }`}
              >
                {stage.label}
              </button>
            ))}
          </div>
          <div
            id="career-stage-panel"
            role="tabpanel"
            aria-labelledby={`career-tab-${activeCareerStage}`}
            className="mx-auto mt-[28px] grid max-w-[1180px] overflow-hidden rounded-[16px] border border-[#e1e6ef] bg-white lg:grid-cols-[1fr_0.8fr]"
          >
            <div className="p-[24px] sm:p-[32px]">
              <p className="text-[12px] font-bold text-[#697386]">
                {careerStages[activeCareerStage].label} · {careerStages[activeCareerStage].layout}
              </p>
              <h3 className="mt-[10px] text-[28px] font-bold">
                {careerStages[activeCareerStage].headline}
              </h3>
              <p className="mt-[10px] text-[14px] leading-6 text-[#697386]">
                {careerStages[activeCareerStage].description}
              </p>
              <ul className="mt-[16px] space-y-[10px] text-[14px] leading-6 text-[#697386]">
                {careerStages[activeCareerStage].points.map((point) => (
                  <li key={point} className="flex items-start gap-[9px]">
                    <span className="mt-[4px] shrink-0 text-[#31826b]">
                      <CheckIcon />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={`/editor?profession=${careerStages[activeCareerStage].presetId}`}
                className="mt-[18px] inline-flex h-[42px] items-center gap-[8px] rounded-[8px] bg-[#111827] px-[13px] text-[12px] font-bold text-white"
              >
                Start with {careerStages[activeCareerStage].label} Preset <ArrowIcon />
              </Link>
            </div>
            <div className="vizify-dot-field border-t border-[#e1e6ef] p-[16px] sm:p-[24px] lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="text-[11px] font-bold text-[#697386]">
                  Click entries to preview role tailoring
                </p>
                <span className="shrink-0 rounded-full bg-white px-[8px] py-[4px] text-[10px] font-semibold text-[#697386]">
                  Live focus card
                </span>
              </div>
              <div className="mt-[12px] rounded-[12px] border border-[#e1e6ef] bg-white p-[16px] sm:p-[20px]">
                <div className="flex items-start justify-between gap-[8px]">
                  <div>
                    <p className="text-[18px] font-bold">{careerStages[activeCareerStage].name}</p>
                    <p className="mt-[5px] text-[12px] text-[#697386]">
                      {careerStages[activeCareerStage].role}
                    </p>
                    <p className="mt-[5px] text-[10px] leading-5 text-[#697386]">
                      {careerStages[activeCareerStage].contact}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-[#3155c8]">
                    {careerStages[activeCareerStage].layout}
                  </span>
                </div>
                <div className="mt-[14px] h-[2px] bg-[#3155c8]" />
                <p className="mt-[14px] text-[11px] font-bold uppercase tracking-[0.08em] text-[#3155c8]">
                  {careerStages[activeCareerStage].section}
                </p>
                <div className="mt-[8px] grid gap-[7px]">
                  {careerStages[activeCareerStage].entries.map((entry, index) => (
                    <button
                      key={entry.title}
                      type="button"
                      aria-pressed={activeCareerEntry === index}
                      onClick={() => setActiveCareerEntry(index)}
                      className={`rounded-[8px] border p-[9px] text-left transition-colors ${
                        activeCareerEntry === index
                          ? "border-[#e1e6ef] bg-[#fafafa]"
                          : "border-transparent bg-white hover:bg-[#f8f9fc]"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-[8px] text-[11px] font-bold">
                        <span className="flex min-w-0 items-center gap-[8px]">
                          <span
                            aria-hidden="true"
                            className="grid size-[17px] shrink-0 place-items-center rounded-[4px] border border-[#2563eb] bg-[#2563eb] text-white"
                          >
                            <CheckIcon />
                          </span>
                          <span>{entry.title}</span>
                        </span>
                        <span className="shrink-0 font-medium text-[#697386]">{entry.date}</span>
                      </span>
                      <span className="mt-[3px] block pl-[25px] text-[10px] text-[#697386]">
                        {entry.organization}
                      </span>
                      <span className="mt-[6px] block pl-[25px] text-[11px] leading-5">
                        {entry.highlight}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="mt-[10px] text-[10px] leading-5 text-[#697386]">
                  Key focus: {careerStages[activeCareerStage].focus}
                </p>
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
                  "Not at all. Vizify opens in a simple, visual form editor where you type your experience, pick a theme, and watch your resume update live. CSV mode is completely optional for users who want direct tabular editing, version control, or portability.",
                ],
                [
                  "What features are available today versus in development?",
                  "The Resume Builder, Live Preview, Curated Themes, Form + CSV Data Foundation, and PDF/HTML Export are available now. AI Tailor Chat, AI Content Improvement, and Resume Differentiator are actively in development, followed by ATS Observer and Job Description Analysis.",
                ],
                [
                  "Why does Vizify use a structured CSV foundation under the hood?",
                  "Traditional resume builders trap your career history inside rigid visual boxes. Keeping your entries structured lets you re-theme layouts instantaneously, maintain separate versions for different roles, and export your raw career data anytime without lock-in.",
                ],
                [
                  "Does Vizify promise a 100% ATS score or guaranteed interviews?",
                  "No. Any tool promising guaranteed ATS scores is misleading you. Instead, Vizify produces clean, selectable, single-column semantic layouts that parsers read accurately, and upcoming ATS Observer tools will surface concrete structural and keyword alignment feedback.",
                ],
                [
                  "Where is my resume data stored?",
                  "Right now, your workspace saves directly in your browser so you can build, customize, and export immediately without creating an account. Optional cloud sync across devices is on our upcoming roadmap.",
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

        <section className="bg-[#fafafa] px-[24px] py-[96px] sm:px-[40px]">
          <SectionHeading eyebrow="Workspace Transparency" title="Built openly, step by step." />
          <div className="mx-auto mt-[36px] grid max-w-[1180px] gap-[14px] md:grid-cols-3">
            {[
              [
                "Core Resume Workspace",
                "Available Now",
                [
                  "Guided Form Editor + Optional CSV Mode",
                  "Live A4 / Letter Preview & Curated Themes",
                  "Clean Print-Ready PDF & HTML Export",
                ],
              ],
              [
                "AI Improvement Layer",
                "In Development",
                [
                  "AI Tailor Chat & Inline Bullet Diffs",
                  "Resume Differentiator Highlights",
                  "Multi-Version Workspace Organization",
                ],
              ],
              [
                "Opportunity Intelligence",
                "Planned",
                [
                  "ATS Observer Structural Readability Checks",
                  "Job Description Theme & Gap Analysis",
                  "Optional Cross-Device Cloud Sync",
                ],
              ],
            ].map(([title, status, items]) => (
              <article
                key={String(title)}
                className="rounded-[12px] border border-[#e1e6ef] bg-white p-[20px]"
              >
                <div className="flex items-start justify-between">
                  <h3 className="text-[16px] font-bold">{title}</h3>
                  <Status
                    tone={
                      status === "Available Now"
                        ? "green"
                        : status === "In Development"
                          ? "blue"
                          : "gray"
                    }
                  >
                    {status}
                  </Status>
                </div>
                <ul className="mt-[16px] space-y-[8px] text-[13px] text-[#697386]">
                  {(items as string[]).map((item) => (
                    <li key={item}>· {item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="relative mx-auto mt-[56px] max-w-[1180px] overflow-hidden rounded-[18px] bg-[#1b2438] px-[24px] py-[58px] text-center text-white sm:px-[56px]">
            <Image
              src="/images/cta-studio-horizon.jpg"
              alt=""
              fill
              sizes="(max-width: 1180px) 100vw, 1180px"
              className="object-cover opacity-30"
            />
            <div className="relative z-10">
              <p className="text-[13px] font-semibold text-[#91a7ff]">
                Build. Improve. Tailor. Get noticed.
              </p>
              <h2 className="mx-auto mt-[12px] max-w-[760px] text-[36px] font-bold tracking-[-0.04em] sm:text-[48px]">
                Start building a resume that grows with your career.
              </h2>
              <p className="mx-auto mt-[16px] max-w-[720px] text-[15px] leading-7 text-[#c1c8d8]">
                Launch the Resume Builder right in your browser—edit visually with forms or explore
                structured CSV control whenever you need it.
              </p>
              <div className="mt-[24px] flex flex-col justify-center gap-[10px] sm:flex-row">
                <Link
                  href="/editor"
                  className="rounded-[9px] bg-white px-[18px] py-[14px] text-[14px] font-bold text-[#111827]"
                >
                  Create Your Resume Free →
                </Link>
                <Link
                  href="#data-control"
                  className="rounded-[9px] border border-[#4c5872] px-[18px] py-[14px] text-[14px] font-bold"
                >
                  Explore CSV Workspace
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#edf0f5] bg-white px-[24px] py-[44px] font-[family-name:var(--font-plus-jakarta)] sm:px-[40px]">
        <div className="mx-auto grid max-w-[1180px] gap-[32px] md:grid-cols-[2fr_repeat(4,1fr)]">
          <div>
            <Link href="#top" aria-label="Vizify home" className="inline-flex">
              <LandingLogo />
            </Link>
            <p className="mt-[12px] max-w-[260px] text-[13px] leading-6 text-[#697386]">
              Career &amp; resume workspace built on structured, portable CSV data.
            </p>
            <p className="mt-[8px] text-[12px] font-semibold text-[#697386]">vizify.dev</p>
          </div>
          {[
            ["Product", ["Resume Builder", "CSV Data Model", "AI Content Tools", "ATS Observer"]],
            ["Workspace", ["Open Editor", "Curated Themes", "CSV Mode", "Career Presets"]],
            ["Resources", ["How It Works", "Explore Workspace", "FAQ"]],
            ["Legal", ["Data Ownership", "Browser-Local Privacy", "Terms of Use"]],
          ].map(([title, links]) => (
            <div key={String(title)}>
              <h3 className="text-[13px] font-bold">{title}</h3>
              <div className="mt-[10px] grid gap-[8px] text-[12px] text-[#697386]">
                {(links as string[]).map((link) => (
                  <Link
                    key={link}
                    href={
                      link === "Resume Builder" || link === "Open Editor"
                        ? "/editor"
                        : (footerTargets[link] ?? "#top")
                    }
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
