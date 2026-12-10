"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import type { ProfessionPresetId } from "@/lib/resume/presets";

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
  inverse = false,
}: {
  eyebrow: string;
  title: string;
  copy?: string;
  inverse?: boolean;
}) {
  return (
    <div className="mx-auto max-w-[760px] text-center">
      <p
        className={`text-[12px] font-bold uppercase tracking-[0.16em] ${inverse ? "text-[#a9b8ff]" : "text-[#4b62ff]"}`}
      >
        {eyebrow}
      </p>
      <h2
        className={`mt-[12px] text-[36px] font-bold leading-[1.12] tracking-[-0.04em] sm:text-[48px] ${inverse ? "text-white" : "text-[#101827]"}`}
      >
        {title}
      </h2>
      {copy && (
        <p
          className={`mt-[18px] text-[16px] leading-7 sm:text-[18px] ${inverse ? "text-[#bbc3d4]" : "text-[#697386]"}`}
        >
          {copy}
        </p>
      )}
    </div>
  );
}

function WorkspaceDemo() {
  const [tab, setTab] = useState<"Form" | "CSV">("Form");
  const [accent, setAccent] = useState("#2563eb");
  const [applied, setApplied] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [profile, setProfile] = useState({
    name: "Ananya Sharma",
    role: "Frontend Software Engineer",
    company: "Kestrel Analytics",
    experience: "Built reusable UI components and fixed frontend bugs for the analytics app.",
    skills: "TypeScript, React, Tailwind CSS, PostgreSQL, Node.js, Figma",
  });
  const csv = [
    "section,role,organization,highlight",
    `experience,${profile.role},${profile.company},"${profile.experience.replaceAll('"', '""')}"`,
    `skills,Core,,"${profile.skills.replaceAll('"', '""')}"`,
  ].join("\n");

  return (
    <div className="mx-auto mt-[34px] max-w-[1180px] overflow-hidden rounded-[18px] border border-[#dde4ef] bg-white text-left shadow-[0_24px_70px_rgba(31,40,55,0.11)]">
      <div className="flex h-[48px] items-center justify-between border-b border-[#e7ebf2] px-[18px]">
        <span className="text-[11px] font-semibold text-[#697386]">
          vizify.dev / workspace / ananya_swe.csv
        </span>
        <div className="flex gap-[6px]">
          {(["Form", "CSV"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`rounded-[7px] px-[10px] py-[6px] text-[12px] font-semibold ${tab === item ? "bg-[#eef3ff] text-[#3155c8]" : "text-[#697386]"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[0.72fr_1.28fr]">
        <div className="border-b border-[#e7ebf2] p-[18px] lg:border-b-0 lg:border-r">
          <div className="mb-[14px] flex items-center justify-between">
            <div>
              <p className="text-[14px] font-bold">Career Profile Editor</p>
              <p className="mt-[2px] text-[11px] text-[#697386]">Live sync</p>
            </div>
            <span className="size-[8px] rounded-full bg-[#2bc59d]" />
          </div>
          {tab === "Form" ? (
            <div className="grid gap-[10px]">
              {[
                ["Full Name", "name"],
                ["Target Role", "role"],
                ["Company", "company"],
                ["Experience Bullet", "experience"],
                ["Skills (comma-separated)", "skills"],
              ].map(([label, value]) => (
                <label
                  key={label}
                  className="grid gap-[5px] text-[11px] font-semibold text-[#697386]"
                >
                  {label}
                  <input
                    value={profile[value as keyof typeof profile]}
                    onChange={(event) =>
                      setProfile((current) => ({ ...current, [value]: event.target.value }))
                    }
                    className="h-[34px] rounded-[7px] border border-[#dde4ef] px-[9px] text-[12px] font-medium text-[#273244] outline-none"
                  />
                </label>
              ))}
            </div>
          ) : (
            <pre className="min-h-[260px] overflow-hidden rounded-[8px] bg-[#18181b] p-[12px] text-[11px] leading-5 text-[#e4e4e7]">
              {csv}
            </pre>
          )}
          <div className="mt-[14px] flex justify-between">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(csv);
                  setCopyStatus("CSV copied");
                } catch {
                  setCopyStatus("Could not copy CSV. Check clipboard permissions and try again.");
                }
              }}
              className="h-[38px] rounded-[8px] border border-[#dde4ef] px-[12px] text-[12px] font-semibold"
            >
              {copyStatus === "CSV copied" ? "Copied!" : "Copy CSV"}
            </button>
            <Link
              href="/editor"
              className="flex h-[38px] items-center rounded-[8px] bg-[#111827] px-[12px] text-[12px] font-semibold text-white"
            >
              Open full studio →
            </Link>
          </div>
          {copyStatus && copyStatus !== "CSV copied" && (
            <p role="alert" className="mt-[8px] text-[11px] text-red-700">
              {copyStatus}
            </p>
          )}
        </div>

        <div className="p-[18px]">
          <div className="mb-[12px] flex items-center justify-between">
            <p className="text-[13px] font-bold">Live A4 Preview</p>
            <div className="flex items-center gap-[7px] text-[11px] text-[#697386]">
              Theme
              {[
                ["Linear Blue", "#2563eb"],
                ["Studio Indigo", "#4f46e5"],
                ["Forest Emerald", "#059669"],
                ["Obsidian Slate", "#334155"],
              ].map(([name, color]) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`Apply ${name} accent`}
                  onClick={() => setAccent(color)}
                  className={`size-[18px] rounded-full border-[3px] ${accent === color ? "border-[#111827]" : "border-white"}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <div className="mx-auto max-w-[680px] bg-[#fbfcff] px-[24px] py-[22px] shadow-[0_8px_28px_rgba(31,40,55,0.09)]">
            <h3 className="text-[27px] font-bold">{profile.name}</h3>
            <p className="mt-[4px] font-semibold" style={{ color: accent }}>
              {profile.role}
            </p>
            <p className="mt-[5px] text-[10px] text-[#697386]">
              Bengaluru, IN · ananya@vizify.dev · github.com/ananya-dev
            </p>
            <div className="mt-[14px] h-px" style={{ backgroundColor: accent }} />
            <p
              className="mt-[14px] text-[10px] font-bold tracking-[0.12em]"
              style={{ color: accent }}
            >
              EXPERIENCE
            </p>
            <div className="mt-[8px] flex justify-between text-[12px] font-bold">
              <span>Software Engineer — Design Systems</span>
              <span className="text-[10px] font-medium text-[#697386]">2024 – Present</span>
            </div>
            <p className="mt-[3px] text-[10px] text-[#697386]">Kestrel Analytics · Bengaluru</p>
            <ul className="mt-[8px] list-disc space-y-[5px] pl-[16px] text-[10px] leading-4">
              <li>{profile.experience}</li>
              <li>
                Migrated client-side CSV exports to streaming workers, keeping table views
                responsive across 50k+ row datasets.
              </li>
            </ul>
            <p
              className="mt-[14px] text-[10px] font-bold tracking-[0.12em]"
              style={{ color: accent }}
            >
              SELECTED PROJECT
            </p>
            <p className="mt-[7px] text-[11px] font-bold">
              CampusPulse Event Portal{" "}
              <span className="font-medium text-[#697386]">React · PostgreSQL · TypeScript</span>
            </p>
            <p className="mt-[4px] text-[10px]">
              Built a unified event registration portal used by 14 student clubs with instant
              check-in QR passes.
            </p>
          </div>

          <div className="mt-[12px] rounded-[10px] border border-[#e1e5ef] bg-[#f8f9fc] p-[12px]">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-bold">AI Tailor Chat</p>
              <Status tone="blue">In Development</Status>
            </div>
            <p className="mt-[8px] text-[11px] text-[#697386]">
              “Suggested clarity upgrade for Kestrel Analytics bullet:”
            </p>
            <div className="mt-[8px] grid gap-[8px] md:grid-cols-2">
              <div className="rounded-[7px] border border-[#e3e6ec] bg-white p-[8px]">
                <p className="text-[9px] font-bold text-[#697386]">Before</p>
                <p className="mt-[4px] text-[10px]">{profile.experience}</p>
              </div>
              <div className="rounded-[7px] border border-[#cfe5da] bg-[#f4fbf8] p-[8px]">
                <p className="text-[9px] font-bold text-[#19865f]">After · Concrete Impact</p>
                <p className="mt-[4px] text-[10px]">
                  Architected a 34-component React + TypeScript UI library adopted across 4 product
                  squads, cutting duplicate CSS and front-end defects.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setProfile((current) => ({
                  ...current,
                  experience:
                    "Architected a 34-component React + TypeScript UI library adopted across 4 product squads, cutting duplicate CSS and front-end defects.",
                }));
                setApplied(true);
              }}
              className="mt-[8px] h-[34px] rounded-[7px] border border-[#dde4ef] px-[10px] text-[11px] font-semibold"
            >
              {applied ? "Suggestion applied" : "Apply suggestion"}
            </button>
          </div>
        </div>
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
              className={`rounded-[10px] border p-[13px] text-left transition-colors ${
                activeFeature === index
                  ? "border-[#cfd8ff] bg-[#f2f5ff]"
                  : "border-[#e1e6ef] bg-white hover:bg-[#f8f9fc]"
              }`}
            >
              <span className="block text-[14px] font-bold text-[#1f2837]">{feature.title}</span>
              <span className="mt-[4px] block text-[12px] leading-[1.55] text-[#697386]">
                {feature.description}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-[14px] rounded-[9px] bg-[#f5f7fb] px-[14px] py-[12px] text-[12px] leading-5 text-[#596579]">
          <strong className="text-[#1f2837]">Zero coding required:</strong> You never have to touch
          CSV or code unless you want to. Visual forms handle every section cleanly.
        </p>
      </div>

      <div className="rounded-[14px] border border-[#e1e6ef] bg-[#f7f9fc] p-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-[10px]">
          <div className="flex flex-wrap items-center gap-[7px]">
            <span className="text-[11px] font-semibold text-[#697386]">Theme:</span>
            {[
              ["Blue", "#2563eb"],
              ["Indigo", "#4f46e5"],
              ["Emerald", "#059669"],
              ["Crimson", "#dc2626"],
              ["Obsidian", "#334155"],
            ].map(([label, color]) => (
              <button
                key={label}
                type="button"
                aria-label={`Apply ${label} theme`}
                onClick={() => setAccent(color)}
                className={`size-[20px] rounded-full border-[3px] ${accent === color ? "border-[#1f2837]" : "border-white"}`}
                style={{ backgroundColor: color }}
              />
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

        <p
          role="status"
          aria-live="polite"
          className="mt-[10px] rounded-[8px] bg-white px-[10px] py-[8px] text-[10px] leading-5 text-[#697386]"
        >
          <strong className="text-[#1f2837]">{resumeFeatures[activeFeature].title}:</strong>{" "}
          {resumeFeatures[activeFeature].description}
        </p>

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
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeCareerStage, setActiveCareerStage] = useState(0);
  const [activeCareerEntry, setActiveCareerEntry] = useState(0);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [activeImprovement, setActiveImprovement] = useState(0);
  const [activeTailorTarget, setActiveTailorTarget] = useState<"Frontend SWE" | "Data Analyst">(
    "Frontend SWE",
  );
  const [isBulletTrimmed, setIsBulletTrimmed] = useState(false);
  const [comparisonView, setComparisonView] = useState<"Flat CV" | "Elevated">("Flat CV");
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
    function updateProgress() {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0);
    }

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  return (
    <div id="top" className="relative min-h-screen overflow-x-clip bg-paper text-ink">
      <header className="sticky top-0 z-30 flex h-[64px] items-center justify-between border-b border-[#edf0f5] bg-white/80 px-[16px] font-[family-name:var(--font-plus-jakarta)] backdrop-blur-md sm:px-[40px]">
        <Link href="/" aria-label="Vizify home" className="font-[family-name:var(--font-geist)]">
          <Logo />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-[14px] text-[12px] font-medium text-[#3d4656] md:flex"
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
          <Link href="/sign-in" className="ml-[4px]">
            Sign in
          </Link>
          <Link
            href="/editor"
            className="rounded-[8px] bg-[#18181b] px-[13px] py-[9px] font-semibold text-white"
          >
            Get Started
          </Link>
        </nav>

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
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-[#3f63ff]"
          style={{ transform: `scaleX(${scrollProgress / 100})` }}
        />
      </header>

      <main className="font-[family-name:var(--font-plus-jakarta)]">
        <section
          className="relative overflow-hidden bg-[#fafafa] px-[16px] pb-[96px] pt-[80px] text-center font-[family-name:var(--font-plus-jakarta)] sm:px-[40px]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 8% 23%, rgba(114,142,232,.28) 2px, transparent 3px), radial-gradient(circle at 94% 8%, rgba(114,142,232,.3) 2px, transparent 3px), radial-gradient(circle at 76% 37%, rgba(114,142,232,.24) 2px, transparent 3px), linear-gradient(32deg, transparent 20%, rgba(125,142,205,.08) 20.1%, transparent 20.35%), linear-gradient(144deg, transparent 43%, rgba(125,142,205,.07) 43.1%, transparent 43.3%), linear-gradient(118deg, transparent 71%, rgba(125,142,205,.08) 71.1%, transparent 71.3%)",
          }}
        >
          <div className="absolute left-[2%] top-[58px] size-[7px] rounded-full bg-[#d9dbff]" />
          <div className="absolute right-[8%] top-[92px] size-[7px] rounded-full bg-[#b9ebff]" />
          <div className="absolute bottom-[110px] left-[6%] size-[7px] rounded-full bg-[#9fcbff]" />
          <p className="text-[17px] font-semibold text-[#3f63ff] sm:text-[20px]">
            Build. Improve. Tailor. Get noticed.
          </p>
          <h1 className="mx-auto mt-[24px] max-w-[820px] text-[36px] font-bold leading-[1.04] tracking-[-0.055em] text-[#101827] sm:text-[58px] lg:text-[64px]">
            Your career deserves
            <br />
            more than a resume.
          </h1>
          <p className="mx-auto mt-[28px] max-w-[920px] text-[17px] leading-[1.55] text-[#657087] sm:text-[20px]">
            From creating your first resume to preparing it for your next opportunity,
            <br className="hidden lg:block" /> Vizify brings resume creation, AI-powered
            improvements, job-specific tailoring and smart career tools together in one workspace.
          </p>
          <div className="mt-[38px] flex flex-col items-center justify-center gap-[14px] sm:flex-row">
            <Link
              href="/editor"
              className="flex h-[68px] w-full items-center justify-center gap-[18px] rounded-[10px] bg-[#111827] px-[28px] text-[18px] font-semibold text-white shadow-[0_12px_24px_rgba(17,24,39,0.12)] sm:w-auto sm:min-w-[300px]"
            >
              Start Building Free <ArrowIcon />
            </Link>
            <Link
              href="#data-control"
              className="flex h-[68px] w-full items-center justify-center rounded-[10px] border border-[#dfe4ec] bg-white px-[28px] text-[18px] font-semibold text-[#111827] shadow-[0_8px_18px_rgba(31,40,55,0.05)] sm:w-auto sm:min-w-[340px]"
            >
              See How CSV Sync Works
            </Link>
          </div>
          <div className="mt-[40px] flex flex-wrap items-center justify-center gap-x-[30px] gap-y-[12px] text-[14px] text-[#657087] sm:text-[16px]">
            <p>
              <span className="mr-[8px] inline-block size-[9px] rounded-full bg-[#25d5a4]" />
              Resume Builder &amp; CSV Sync:{" "}
              <strong className="ml-[5px] text-[#353d50]">Available Now</strong>
            </p>
            <p>
              <span className="mr-[8px] inline-block size-[9px] rounded-full bg-[#5ba9ff]" />
              AI Tailor Chat: <strong className="ml-[5px] text-[#353d50]">In Development</strong>
            </p>
            <p>
              <span className="mr-[8px] inline-block size-[9px] rounded-full bg-[#8e9aa8]" />
              ATS Observer: <strong className="ml-[5px] text-[#353d50]">Coming Soon</strong>
            </p>
          </div>
          <WorkspaceDemo />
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
                <div className="flex items-start justify-between">
                  <h3 className="text-[24px] font-bold">{title}</h3>
                  <Status tone={tone as "green" | "blue" | "gray"}>{status}</Status>
                </div>
                <p className="mt-[14px] max-w-[520px] text-[15px] leading-6 text-[#697386]">
                  {copy}
                </p>
                <p className="mt-[12px] text-[12px] font-semibold text-[#4d5669]">{tags}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="create" className="bg-white px-[24px] py-[96px] text-[#101827] sm:px-[40px]">
          <div className="mx-auto max-w-[1180px]">
            <div className="flex flex-col items-start justify-between gap-[24px] sm:flex-row sm:items-end">
              <div>
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#4b62ff]">
                  Clean structure that stays intact
                </p>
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
          className="overflow-hidden bg-[#18181b] px-[24px] py-[112px] text-white sm:px-[40px]"
        >
          <div className="mx-auto grid max-w-[1180px] gap-[48px] lg:grid-cols-[0.72fr_1.28fr]">
            <div>
              <div className="flex items-center gap-[10px]">
                <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#839cff]">
                  AI-Powered Improvement
                </span>
                <Status tone="blue">In Development</Status>
              </div>
              <h2 className="mt-[16px] text-[42px] font-bold leading-[1.08] tracking-[-0.04em] sm:text-[54px]">
                Don&apos;t just write your resume. Make it stronger.
              </h2>
              <p className="mt-[20px] text-[17px] leading-7 text-[#bbc3d4]">
                No generic chatbot bubbles. Vizify&apos;s upcoming AI tools run like Raycast-speed
                command diffs—sharpening what you actually built while keeping every fact
                verifiable.
              </p>
              <button
                type="button"
                aria-pressed={demoPlaying}
                onClick={() => setDemoPlaying((playing) => !playing)}
                className="mt-[22px] rounded-[8px] border border-[#56617a] px-[13px] py-[9px] text-[12px] font-semibold text-white hover:bg-[#252f49]"
              >
                {demoPlaying ? "Pause Live Demo" : "Play Live Demo"}
              </button>
            </div>
            <div className="grid gap-[14px]">
              <article className="rounded-[12px] border border-[#3d4760] bg-[#252f49] p-[18px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <div>
                    <h3 className="text-[16px] font-bold">AI Content Diff</h3>
                    <p className="mt-[5px] text-[12px] leading-5 text-[#c1c8d8]">
                      Turn vague one-liners into concrete, impact-driven bullets with transparent
                      before-and-after diffs.
                    </p>
                  </div>
                  <Status tone="blue">In Development</Status>
                </div>
                <div className="mt-[12px] flex flex-wrap gap-[6px]">
                  {improvementExamples.map((example, index) => (
                    <button
                      key={example.label}
                      type="button"
                      aria-pressed={activeImprovement === index}
                      onClick={() => setActiveImprovement(index)}
                      className={`rounded-full border px-[10px] py-[6px] text-[10px] font-semibold ${
                        activeImprovement === index
                          ? "border-[#9eafff] bg-[#dfe5ff] text-[#202940]"
                          : "border-[#59647c] text-[#e2e7f2]"
                      }`}
                    >
                      {example.label}
                    </button>
                  ))}
                </div>
                <div className="mt-[10px] grid gap-[8px] md:grid-cols-2">
                  <div className="rounded-[8px] border border-[#46516a] bg-[#202940] p-[10px]">
                    <p className="text-[10px] font-bold text-[#9da8bd]">Before</p>
                    <p className="mt-[5px] text-[12px]">
                      − {improvementExamples[activeImprovement].before}
                    </p>
                  </div>
                  <div className="rounded-[8px] border border-[#50608d] bg-[#303b58] p-[10px]">
                    <p className="text-[10px] font-bold text-[#aebcff]">Proposed After</p>
                    <p className="mt-[5px] text-[12px]">
                      + {improvementExamples[activeImprovement].after}
                    </p>
                    <p className="mt-[5px] text-[10px] text-[#c1c8d8]">
                      {improvementExamples[activeImprovement].reason}
                    </p>
                  </div>
                </div>
              </article>

              <article className="rounded-[12px] border border-[#3d4760] bg-[#252f49] p-[18px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <h3 className="text-[16px] font-bold">AI Tailor Chat</h3>
                  <Status tone="blue">In Development</Status>
                </div>
                <p className="mt-[8px] text-[12px] leading-5 text-[#c1c8d8]">
                  Issue focused refinement commands to reshape experience entries for a specific
                  target role—without losing your voice.
                </p>
                <div className="mt-[10px] flex flex-wrap items-center gap-[6px]">
                  <span className="mr-[2px] text-[10px] text-[#aeb8ca]">Target role:</span>
                  {(["Frontend SWE", "Data Analyst"] as const).map((target) => (
                    <button
                      key={target}
                      type="button"
                      aria-pressed={activeTailorTarget === target}
                      onClick={() => {
                        setActiveTailorTarget(target);
                        setIsBulletTrimmed(false);
                      }}
                      className={`rounded-full border px-[10px] py-[6px] text-[10px] font-semibold ${
                        activeTailorTarget === target
                          ? "border-[#9eafff] bg-[#dfe5ff] text-[#202940]"
                          : "border-[#59647c] text-[#e2e7f2]"
                      }`}
                    >
                      {target}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={isBulletTrimmed}
                    onClick={() => setIsBulletTrimmed((trimmed) => !trimmed)}
                    className={`rounded-full border px-[10px] py-[6px] text-[10px] font-semibold ${
                      isBulletTrimmed
                        ? "border-[#9eafff] bg-[#dfe5ff] text-[#202940]"
                        : "border-[#59647c] text-[#e2e7f2]"
                    }`}
                  >
                    One-Line Trim
                  </button>
                </div>
                <p className="mt-[10px] text-[10px] text-[#aeb8ca]">
                  {activeTailorTarget === "Frontend SWE"
                    ? "Tailor experience bullet for Frontend Engineer JD"
                    : "Reframe project highlight for Product Data Analyst role"}
                </p>
                <div className="mt-[6px] rounded-[8px] border border-[#50608d] bg-[#303b58] p-[10px]">
                  <p className="text-[10px] font-bold text-[#aebcff]">Proposed Entry Output</p>
                  <p className="mt-[5px] text-[12px]">
                    {activeTailorTarget === "Frontend SWE"
                      ? isBulletTrimmed
                        ? "Built 18 accessible React + TypeScript form primitives, reducing mobile layout shift."
                        : "Built 18 accessible React + TypeScript form primitives with keyboard navigation and zero layout shift across mobile viewports."
                      : isBulletTrimmed
                        ? "Instrumented SQL cohorts across 1,200+ signups to find 28% checkout drop-off."
                        : "Instrumented event tracking and SQL cohort queries across 1,200+ student signups to identify a 28% drop-off at ticket checkout."}
                  </p>
                  <p className="mt-[5px] text-[10px] text-[#c1c8d8]">
                    {activeTailorTarget === "Frontend SWE"
                      ? "Prioritizes React, TypeScript, and accessibility signals from the posting."
                      : "Elevates SQL instrumentation and funnel insight over UI implementation."}
                  </p>
                </div>
              </article>

              <article className="rounded-[12px] border border-[#3d4760] bg-[#252f49] p-[18px]">
                <div className="flex items-center justify-between gap-[8px]">
                  <div>
                    <h3 className="text-[16px] font-bold">Resume Differentiator</h3>
                    <p className="mt-[5px] text-[12px] leading-5 text-[#c1c8d8]">
                      A flat list of job titles hides what makes you worth interviewing. Surface the
                      shipped work and rare combinations that set you apart.
                    </p>
                  </div>
                  <Status tone="blue">In Development</Status>
                </div>
                <div className="mt-[10px] flex items-center gap-[6px]">
                  <span className="mr-[2px] text-[10px] text-[#aeb8ca]">Compare View</span>
                  {(["Flat CV", "Elevated"] as const).map((view) => (
                    <button
                      key={view}
                      type="button"
                      aria-pressed={comparisonView === view}
                      onClick={() => setComparisonView(view)}
                      className={`rounded-full border px-[10px] py-[6px] text-[10px] font-semibold ${
                        comparisonView === view
                          ? "border-[#9eafff] bg-[#dfe5ff] text-[#202940]"
                          : "border-[#59647c] text-[#e2e7f2]"
                      }`}
                    >
                      {view}
                    </button>
                  ))}
                </div>
                {comparisonView === "Flat CV" ? (
                  <div className="mt-[8px] rounded-[8px] border border-[#46516a] bg-[#202940] p-[10px]">
                    <p className="text-[10px] font-bold text-[#9da8bd]">Generic CV Summary</p>
                    <p className="mt-[5px] text-[12px]">
                      “Hardworking computer science graduate proficient in React, JavaScript, and
                      teamwork. Seeking a challenging role in software development.”
                    </p>
                    <p className="mt-[5px] text-[10px] text-[#c1c8d8]">
                      Blends in with hundreds of identical applications—buries real shipped work.
                    </p>
                  </div>
                ) : (
                  <div className="mt-[8px] rounded-[8px] border border-[#50608d] bg-[#303b58] p-[10px]">
                    <p className="text-[10px] font-bold text-[#aebcff]">
                      Distinctive Signal Surfaced
                    </p>
                    <p className="mt-[5px] text-[13px] font-semibold">
                      Systems engineer who ships user-facing developer tools
                    </p>
                    <p className="mt-[5px] text-[11px]">
                      Proof 01 · Maintained open-source CSV parser used by 840+ developers.
                    </p>
                    <p className="mt-[3px] text-[11px]">
                      Proof 02 · Bridged design systems + SQL query tuning on one squad.
                    </p>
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
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#4b62ff]">
                Prepare for Opportunities
              </p>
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
          className="bg-[#fafafa] px-[24px] py-[96px] text-[#101827] sm:px-[40px]"
        >
          <div className="mx-auto max-w-[1180px]">
            <SectionHeading
              eyebrow="Write once, tailor everywhere"
              title="Your resume shouldn't be locked into one format."
              copy="Maintain one master career profile instead of juggling Resume_Final_v7_SWE.pdf copies. Edit visually when you want simplicity, or work in CSV when you want total portability—without compiling raw code."
            />
            <div className="mt-[48px] grid items-stretch gap-[16px] lg:grid-cols-[0.9fr_1.1fr_0.9fr]">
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
        </section>

        <section id="how-it-works" className="px-[24px] py-[96px] sm:px-[40px]">
          <div className="mx-auto max-w-[1180px]">
            <div className="flex flex-col items-end justify-between gap-[20px] sm:flex-row">
              <div>
                <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#4b62ff]">
                  How Vizify Works
                </p>
                <h2 className="mt-[10px] text-[38px] font-bold tracking-[-0.04em] sm:text-[48px]">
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
                className="rounded-[9px] border border-[#dde4ef] px-[16px] py-[12px] text-[13px] font-bold"
              >
                {activeWorkflowStep === 0
                  ? "Start at Step 01 now →"
                  : `Explore Step ${workflowSteps[activeWorkflowStep].number} →`}
              </Link>
            </div>
            <div className="mt-[42px] grid gap-[12px] md:grid-cols-2 lg:grid-cols-4">
              {workflowSteps.map((step, index) => (
                <button
                  key={step.number}
                  type="button"
                  aria-pressed={activeWorkflowStep === index}
                  onClick={() => setActiveWorkflowStep(index)}
                  className={`rounded-[12px] border p-[18px] text-left transition-colors ${
                    activeWorkflowStep === index
                      ? "border-[#bdcaff] bg-[#f5f7ff]"
                      : "border-[#e1e6ef] hover:bg-[#fafbfc]"
                  }`}
                >
                  <div className="flex justify-between">
                    <span className="text-[12px] font-bold text-[#4b62ff]">{step.number}</span>
                    <Status
                      tone={
                        step.status === "Available Now"
                          ? "green"
                          : step.status === "In Development"
                            ? "blue"
                            : "gray"
                      }
                    >
                      {step.status}
                    </Status>
                  </div>
                  <h3 className="mt-[20px] text-[18px] font-bold">{step.title}</h3>
                  <p className="mt-[8px] text-[13px] leading-6 text-[#697386]">{step.copy}</p>
                </button>
              ))}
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
            className="mx-auto mt-[32px] flex max-w-[1180px] flex-wrap justify-center gap-[8px]"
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
            className="mx-auto mt-[28px] grid max-w-[1180px] gap-[24px] rounded-[16px] border border-[#e1e6ef] bg-white p-[24px] lg:grid-cols-[1fr_0.8fr]"
          >
            <div>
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
                  <li key={point}>✓ {point}</li>
                ))}
              </ul>
              <Link
                href={`/editor?profession=${careerStages[activeCareerStage].presetId}`}
                className="mt-[18px] inline-flex h-[42px] items-center gap-[8px] rounded-[8px] bg-[#111827] px-[13px] text-[12px] font-bold text-white"
              >
                Start with {careerStages[activeCareerStage].label} Preset <ArrowIcon />
              </Link>
            </div>
            <div className="rounded-[12px] bg-[#edf3ff] p-[18px]">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="text-[11px] font-bold text-[#697386]">
                  Click entries to preview role tailoring
                </p>
                <span className="shrink-0 rounded-full bg-white px-[8px] py-[4px] text-[10px] font-semibold text-[#697386]">
                  Live focus card
                </span>
              </div>
              <p className="mt-[12px] text-[18px] font-bold">
                {careerStages[activeCareerStage].name}
              </p>
              <p className="mt-[5px] text-[12px] text-[#697386]">
                {careerStages[activeCareerStage].role}
              </p>
              <p className="mt-[5px] text-[10px] leading-5 text-[#697386]">
                {careerStages[activeCareerStage].contact}
              </p>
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
                    className={`rounded-[8px] border p-[9px] text-left ${
                      activeCareerEntry === index
                        ? "border-[#a9bdf1] bg-white"
                        : "border-transparent bg-white/60 hover:bg-white"
                    }`}
                  >
                    <span className="flex justify-between gap-[8px] text-[11px] font-bold">
                      <span>{entry.title}</span>
                      <span className="shrink-0 font-medium text-[#697386]">{entry.date}</span>
                    </span>
                    <span className="mt-[3px] block text-[10px] text-[#697386]">
                      {entry.organization}
                    </span>
                    {activeCareerEntry === index && (
                      <span className="mt-[6px] block text-[11px] leading-5">
                        {entry.highlight}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <p className="mt-[10px] text-[10px] leading-5 text-[#697386]">
                Key focus: {careerStages[activeCareerStage].focus}
              </p>
            </div>
          </div>
        </section>

        <section id="faq" className="px-[24px] py-[96px] sm:px-[40px]">
          <div className="mx-auto max-w-[1180px]">
            <SectionHeading eyebrow="Questions & Answers" title="Straight answers about Vizify." />
            <div className="mx-auto mt-[36px] max-w-[820px] divide-y divide-[#e1e6ef] border-y border-[#e1e6ef]">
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
                <div key={question} className="py-[18px]">
                  <button
                    type="button"
                    aria-expanded={activeFaq === i}
                    onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                    className="w-full cursor-pointer text-left text-[16px] font-bold"
                  >
                    {question}
                    <span
                      aria-hidden="true"
                      className={`float-right text-[20px] text-[#697386] transition-transform ${activeFaq === i ? "rotate-45" : ""}`}
                    >
                      +
                    </span>
                  </button>
                  {activeFaq === i && (
                    <p className="mt-[12px] max-w-[760px] text-[14px] leading-7 text-[#697386]">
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
          <div className="mx-auto mt-[56px] max-w-[1180px] rounded-[18px] bg-[#1b2438] px-[24px] py-[58px] text-center text-white sm:px-[56px]">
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
        </section>
      </main>

      <footer className="border-t border-[#edf0f5] bg-white px-[24px] py-[44px] font-[family-name:var(--font-plus-jakarta)] sm:px-[40px]">
        <div className="mx-auto grid max-w-[1180px] gap-[32px] md:grid-cols-[2fr_repeat(4,1fr)]">
          <div>
            <Link href="#top" className="inline-flex font-[family-name:var(--font-geist)]">
              <Logo />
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
