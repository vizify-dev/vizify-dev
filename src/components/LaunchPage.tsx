"use client";

import { useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";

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
  const [accent, setAccent] = useState("#3568d4");
  const [applied, setApplied] = useState(false);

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
                ["Full Name", "Ananya Sharma"],
                ["Target Role", "Frontend Software Engineer"],
                ["Company", "Kestrel Analytics"],
                [
                  "Experience Bullet",
                  "Built reusable UI components and fixed frontend bugs for the analytics app.",
                ],
                ["Skills", "TypeScript, React, Tailwind CSS, PostgreSQL, Node.js, Figma"],
              ].map(([label, value]) => (
                <label
                  key={label}
                  className="grid gap-[5px] text-[11px] font-semibold text-[#697386]"
                >
                  {label}
                  <input
                    readOnly
                    value={value}
                    className="h-[34px] rounded-[7px] border border-[#dde4ef] px-[9px] text-[12px] font-medium text-[#273244] outline-none"
                  />
                </label>
              ))}
            </div>
          ) : (
            <pre className="min-h-[260px] overflow-hidden rounded-[8px] bg-[#182033] p-[12px] text-[11px] leading-5 text-[#dbe5ff]">{`section,role,organization,highlight\nexperience,Frontend Engineer,Kestrel Analytics,"Built reusable UI components"\nproject,CampusPulse,React + SQL,"Served 1200+ students"\nskills,Core,"TypeScript, React, PostgreSQL"`}</pre>
          )}
          <div className="mt-[14px] flex justify-between">
            <button className="h-[38px] rounded-[8px] border border-[#dde4ef] px-[12px] text-[12px] font-semibold">
              Copy CSV
            </button>
            <Link
              href="/editor"
              className="flex h-[38px] items-center rounded-[8px] bg-[#111827] px-[12px] text-[12px] font-semibold text-white"
            >
              Open full studio →
            </Link>
          </div>
        </div>

        <div className="p-[18px]">
          <div className="mb-[12px] flex items-center justify-between">
            <p className="text-[13px] font-bold">Live A4 Preview</p>
            <div className="flex items-center gap-[7px] text-[11px] text-[#697386]">
              Theme
              {["#3568d4", "#6554c0", "#159b75", "#273244"].map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Apply ${color} accent`}
                  onClick={() => setAccent(color)}
                  className={`size-[18px] rounded-full border-[3px] ${accent === color ? "border-[#111827]" : "border-white"}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <div className="mx-auto max-w-[680px] bg-[#fbfcff] px-[24px] py-[22px] shadow-[0_8px_28px_rgba(31,40,55,0.09)]">
            <h3 className="text-[27px] font-bold">Ananya Sharma</h3>
            <p className="mt-[4px] font-semibold" style={{ color: accent }}>
              Frontend Software Engineer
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
              <li>Built reusable UI components and fixed frontend bugs for the analytics app.</li>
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
                <p className="mt-[4px] text-[10px]">
                  Built reusable UI components and fixed frontend bugs for the analytics app.
                </p>
              </div>
              <div className="rounded-[7px] border border-[#cfe5da] bg-[#f4fbf8] p-[8px]">
                <p className="text-[9px] font-bold text-[#19865f]">After · Concrete Impact</p>
                <p className="mt-[4px] text-[10px]">
                  Architected a 34-component React + TypeScript UI library adopted across 4 product
                  squads.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setApplied(true)}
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

export default function LaunchPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div id="top" className="relative min-h-screen overflow-hidden bg-paper text-ink">
      <header className="relative z-30 flex h-[64px] items-center justify-between border-b border-[#edf0f5] px-[24px] sm:px-[40px]">
        <Link href="/" aria-label="Vizify home">
          <Logo />
        </Link>

        <button
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-[52px] cursor-pointer place-items-center rounded-[10px] border border-[#dde4ed] bg-white text-ink shadow-[0_2px_5px_rgba(31,40,55,0.05)] transition-colors hover:bg-sunken"
        >
          <MenuIcon />
        </button>

        {menuOpen && (
          <nav
            aria-label="Main navigation"
            className="absolute right-[24px] top-[58px] w-[220px] rounded-[12px] border border-line bg-surface p-[8px] shadow-xl sm:right-[40px]"
          >
            <Link
              href="/editor"
              className="block rounded-[8px] px-[12px] py-[10px] text-[14px] font-semibold hover:bg-sunken"
              onClick={() => setMenuOpen(false)}
            >
              Resume editor
            </Link>
            <Link
              href="/templates"
              className="block rounded-[8px] px-[12px] py-[10px] text-[14px] hover:bg-sunken"
              onClick={() => setMenuOpen(false)}
            >
              Templates
            </Link>
            <Link
              href="/dashboard"
              className="block rounded-[8px] px-[12px] py-[10px] text-[14px] hover:bg-sunken"
              onClick={() => setMenuOpen(false)}
            >
              Dashboard
            </Link>
            <Link
              href="/sign-in"
              className="block rounded-[8px] px-[12px] py-[10px] text-[14px] hover:bg-sunken"
              onClick={() => setMenuOpen(false)}
            >
              Sign in
            </Link>
          </nav>
        )}
      </header>

      <main>
        <section className="relative overflow-hidden px-[24px] pb-[54px] pt-[68px] text-center sm:px-[40px] sm:pt-[88px]">
          <div className="absolute left-[2%] top-[58px] size-[7px] rounded-full bg-[#d9dbff]" />
          <div className="absolute right-[8%] top-[92px] size-[7px] rounded-full bg-[#b9ebff]" />
          <div className="absolute bottom-[110px] left-[6%] size-[7px] rounded-full bg-[#9fcbff]" />
          <p className="text-[17px] font-semibold text-[#3f63ff] sm:text-[20px]">
            Build. Improve. Tailor. Get noticed.
          </p>
          <h1 className="mx-auto mt-[24px] max-w-[820px] text-[47px] font-bold leading-[1.04] tracking-[-0.055em] text-[#101827] sm:text-[58px] lg:text-[64px]">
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

        <section id="experience" className="bg-[#f7f9fc] px-[24px] py-[96px] sm:px-[40px]">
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

        <section id="create" className="bg-[#182034] px-[24px] py-[92px] text-white sm:px-[40px]">
          <div className="mx-auto grid max-w-[1180px] gap-[48px] lg:grid-cols-[0.72fr_1.28fr]">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#a9b8ff]">
                Clean structure that stays intact
              </p>
              <h2 className="mt-[14px] text-[38px] font-bold leading-[1.12] tracking-[-0.04em] sm:text-[52px]">
                Your experience. Your style. Your resume.
              </h2>
              <p className="mt-[18px] text-[17px] leading-7 text-[#b9c1d3]">
                Add a new project or internship and watch spacing reflow automatically—never drag
                fragile text boxes or wrestle with broken margins again.
              </p>
              <Link
                href="/editor"
                className="mt-[26px] inline-flex h-[52px] items-center rounded-[9px] bg-white px-[18px] text-[14px] font-bold text-[#111827]"
              >
                Launch Resume Builder <span className="ml-[10px]">→</span>
              </Link>
            </div>
            <div className="rounded-[14px] border border-[#39445e] bg-[#222b43] p-[18px]">
              <div className="flex flex-wrap gap-[8px]">
                {["Modern Sans", "Editorial Serif"].map((name) => (
                  <button
                    key={name}
                    className="rounded-full border border-[#4b5872] px-[12px] py-[7px] text-[12px]"
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div className="mt-[16px] rounded-[8px] bg-white p-[24px] text-[#111827]">
                <h3 className="text-[20px] font-bold">Dev Patel</h3>
                <p className="mt-[3px] text-[12px] text-[#697386]">
                  Toronto, ON · dev@vizify.dev · github.com/devpatel
                </p>
                <p className="mt-[10px] font-semibold text-[#3155c8]">
                  Full-Stack Software Engineer
                </p>
                <p className="mt-[16px] text-[10px] font-bold tracking-[0.12em] text-[#3155c8]">
                  EXPERIENCE
                </p>
                <div className="mt-[7px] flex justify-between text-[12px] font-bold">
                  <span>Software Engineer · Veridian Labs</span>
                  <span className="text-[10px] font-medium">2024 – Present</span>
                </div>
                <ul className="mt-[8px] list-disc space-y-[5px] pl-[16px] text-[11px] leading-[1.6]">
                  <li>
                    Reduced analytics dashboard query latency by 42% by introducing materialized
                    PostgreSQL rollups and incremental client caching.
                  </li>
                  <li>
                    Built an accessible CSV import pipeline validating 15k+ records in-browser with
                    inline row-level error recovery.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section
          id="improve"
          className="overflow-hidden bg-[#1d263b] px-[24px] py-[96px] text-white sm:px-[40px]"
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
            </div>
            <div className="grid gap-[14px]">
              {[
                [
                  "AI Content Diff",
                  "Turn vague one-liners into concrete, impact-driven bullets with transparent before-and-after diffs.",
                  "Built a web app for college.",
                  "Engineered a full-stack campus event portal in React and PostgreSQL, streamlining registration for 1,200+ students across 14 clubs.",
                ],
                [
                  "AI Tailor Chat",
                  "Issue focused refinement commands to reshape experience entries for a specific target role—without losing your voice.",
                  "Tailor experience bullet for Frontend Engineer JD",
                  "Built 18 accessible React + TypeScript form primitives with keyboard navigation and zero layout shift across mobile viewports.",
                ],
                [
                  "Resume Differentiator",
                  "Surface the shipped work and rare combinations that set you apart.",
                  "Systems engineer who ships user-facing developer tools",
                  "Maintained open-source CSV parser used by 840+ developers. Bridged design systems + SQL query tuning on one squad.",
                ],
              ].map(([title, copy, before, after]) => (
                <article
                  key={title}
                  className="rounded-[12px] border border-[#3d4760] bg-[#252f49] p-[18px]"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[16px] font-bold">{title}</h3>
                    <Status tone="blue">In Development</Status>
                  </div>
                  <p className="mt-[8px] text-[13px] leading-5 text-[#c1c8d8]">{copy}</p>
                  <div className="mt-[12px] grid gap-[8px] md:grid-cols-2">
                    <div className="rounded-[8px] border border-[#46516a] bg-[#202940] p-[10px]">
                      <p className="text-[10px] font-bold text-[#9da8bd]">Before</p>
                      <p className="mt-[5px] text-[12px]">− {before}</p>
                    </div>
                    <div className="rounded-[8px] border border-[#50608d] bg-[#303b58] p-[10px]">
                      <p className="text-[10px] font-bold text-[#aebcff]">Proposed After</p>
                      <p className="mt-[5px] text-[12px]">+ {after}</p>
                    </div>
                  </div>
                </article>
              ))}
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
              <div className="mt-[18px] grid gap-[12px] sm:grid-cols-2">
                <div className="rounded-[10px] bg-white p-[14px]">
                  <p className="text-[12px] font-bold">Target Job Description</p>
                  <p className="mt-[8px] text-[12px] leading-5 text-[#697386]">
                    Frontend Engineer experienced in TypeScript, React, accessible component
                    libraries, and client-side performance tuning.
                  </p>
                </div>
                <div className="rounded-[10px] bg-white p-[14px]">
                  <p className="text-[12px] font-bold">Evident in Resume</p>
                  <div className="mt-[8px] flex flex-wrap gap-[6px] text-[11px]">
                    {["TypeScript", "React", "Accessible components", "Client performance"].map(
                      (x) => (
                        <span
                          key={x}
                          className="rounded-full bg-[#edf7f1] px-[8px] py-[5px] text-[#238261]"
                        >
                          <CheckIcon /> {x}
                        </span>
                      ),
                    )}
                  </div>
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
            </div>
          </div>
        </section>

        <section
          id="data-control"
          className="bg-[#182034] px-[24px] py-[96px] text-white sm:px-[40px]"
        >
          <div className="mx-auto max-w-[1180px]">
            <SectionHeading
              inverse
              eyebrow="Write once, tailor everywhere"
              title="Your resume shouldn't be locked into one format."
              copy="Maintain one master career profile instead of juggling Resume_Final_v7_SWE.pdf copies. Edit visually when you want simplicity, or work in CSV when you want total portability."
            />
            <div className="mt-[48px] grid items-stretch gap-[16px] lg:grid-cols-[0.9fr_1.1fr_0.9fr]">
              <article className="rounded-[12px] border border-[#3b4660] bg-[#222b43] p-[18px]">
                <p className="text-[12px] font-bold text-[#adbaff]">1. Form Editor</p>
                <p className="mt-[16px] text-[12px] text-[#c0c7d7]">Role</p>
                <p className="mt-[3px] text-[15px] font-semibold">Frontend Engineer</p>
                <p className="mt-[12px] text-[12px] text-[#c0c7d7]">Organization</p>
                <p className="mt-[3px] text-[15px] font-semibold">Kestrel Analytics</p>
              </article>
              <article className="overflow-hidden rounded-[12px] border border-[#3b4660] bg-[#222b43]">
                <div className="border-b border-[#3b4660] p-[14px]">
                  <p className="text-[12px] font-bold text-[#adbaff]">2. Structured CSV Data</p>
                </div>
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-[#1d263b] text-[#9da7bb]">
                    <tr>
                      <th className="p-[10px]">role</th>
                      <th className="p-[10px]">org</th>
                      <th className="p-[10px]">highlight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ["Frontend Engineer", "Kestrel", "34 accessible React UI primitives"],
                      ["Product Intern", "Northstar", "SQL and Python cohort reports"],
                      ["Creator", "CampusPulse", "Registration flow for 1,200 students"],
                    ].map((row) => (
                      <tr key={row[0]} className="border-t border-[#39445d]">
                        <td className="p-[10px]">{row[0]}</td>
                        <td className="p-[10px]">{row[1]}</td>
                        <td className="p-[10px]">{row[2]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </article>
              <article className="rounded-[12px] border border-[#3b4660] bg-[#222b43] p-[18px]">
                <p className="text-[12px] font-bold text-[#adbaff]">3. Versions</p>
                {["Software Engineer", "Product & Analytics", "Campus & Projects"].map((name) => (
                  <div
                    key={name}
                    className="mt-[10px] rounded-[8px] border border-[#4a5570] p-[10px] text-[12px]"
                  >
                    {name}
                    <span className="float-right text-[#9da7bb]">3 rows</span>
                  </div>
                ))}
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
                href="/editor"
                className="rounded-[9px] border border-[#dde4ef] px-[16px] py-[12px] text-[13px] font-bold"
              >
                Start at Step 01 now →
              </Link>
            </div>
            <div className="mt-[42px] grid gap-[12px] md:grid-cols-2 lg:grid-cols-4">
              {[
                [
                  "01",
                  "Available Now",
                  "Create your resume",
                  "Build cleanly with guided visual forms or optional CSV entries, curated themes, and instant live A4 preview.",
                ],
                [
                  "02",
                  "In Development",
                  "Improve your content",
                  "Refine weak bullets into concrete impact statements and surface unique projects with inline AI diffs.",
                ],
                [
                  "03",
                  "Coming Soon",
                  "Tailor it to opportunities",
                  "Inspect structural readability with ATS Observer and adjust emphasis cleanly for each job description.",
                ],
                [
                  "04",
                  "Available Now",
                  "Apply with confidence",
                  "Export print-sharp PDF or HTML versions and keep your structured career data ready for the next step.",
                ],
              ].map(([n, status, title, copy]) => (
                <article key={n} className="rounded-[12px] border border-[#e1e6ef] p-[18px]">
                  <div className="flex justify-between">
                    <span className="text-[12px] font-bold text-[#4b62ff]">{n}</span>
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
                  <h3 className="mt-[20px] text-[18px] font-bold">{title}</h3>
                  <p className="mt-[8px] text-[13px] leading-6 text-[#697386]">{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="career-stages" className="bg-[#f7f9fc] px-[24px] py-[96px] sm:px-[40px]">
          <SectionHeading
            eyebrow="Built for Every Career Stage"
            title="Designed for how your career actually evolves."
            copy="Whether you're putting together your first campus resume or distilling a decade of leadership, Vizify adapts section emphasis without forcing you to start over."
          />
          <div className="mx-auto mt-[32px] flex max-w-[1180px] flex-wrap justify-center gap-[8px]">
            {[
              "Students & Freshers",
              "Internship Applicants",
              "Software Engineers",
              "Data Analysts",
              "Business & Product",
              "Experienced",
              "Career Switchers",
            ].map((stage, i) => (
              <button
                key={stage}
                className={`rounded-full border px-[12px] py-[8px] text-[12px] font-semibold ${i === 0 ? "border-[#111827] bg-[#111827] text-white" : "border-[#dde4ef] bg-white text-[#697386]"}`}
              >
                {stage}
              </button>
            ))}
          </div>
          <div className="mx-auto mt-[28px] grid max-w-[1180px] gap-[24px] rounded-[16px] border border-[#e1e6ef] bg-white p-[24px] lg:grid-cols-[1fr_0.8fr]">
            <div>
              <p className="text-[12px] font-bold text-[#697386]">
                Students &amp; Freshers · Campus &amp; Project-First Layout
              </p>
              <h3 className="mt-[10px] text-[28px] font-bold">
                Turn projects, coursework, and campus work into a clear story.
              </h3>
              <ul className="mt-[16px] space-y-[10px] text-[14px] leading-6 text-[#697386]">
                <li>
                  ✓ Project-first section ordering so capstone work and open-source repos lead the
                  page.
                </li>
                <li>
                  ✓ Guided prompts that translate vague academic tasks into concrete outcomes.
                </li>
                <li>
                  ✓ Export print-sharp single-page PDFs formatted cleanly for campus placement
                  portals.
                </li>
              </ul>
            </div>
            <div className="rounded-[12px] bg-[#edf3ff] p-[18px]">
              <p className="text-[11px] font-bold text-[#697386]">Live focus card</p>
              <p className="mt-[12px] text-[18px] font-bold">Rohan Mehta</p>
              <p className="mt-[5px] text-[12px] text-[#697386]">
                Final-Year Computer Science Student
              </p>
              <p className="mt-[14px] text-[11px] font-bold text-[#3155c8]">
                Distributed Quiz Engine
              </p>
              <p className="mt-[5px] text-[12px]">
                Built real-time classroom polling with optimistic updates and CSV gradebook exports
                for 240 concurrent students.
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
                  "Not at all. Vizify opens in a simple, visual form editor where you type your experience, pick a theme, and watch your resume update live. CSV mode is completely optional.",
                ],
                [
                  "What features are available today versus in development?",
                  "The resume builder, CSV workspace, themes, live preview, and exports are available now. AI tailor tools are in development, while ATS Observer and JD analysis are coming soon.",
                ],
                [
                  "Why does Vizify use a structured CSV foundation under the hood?",
                  "Structured data keeps the same career information reusable across form editing, live previews, exports, versions, and future tailoring tools.",
                ],
                [
                  "Does Vizify promise a 100% ATS score or guaranteed interviews?",
                  "No. Vizify provides transparent structural guidance and helps you represent real experience clearly; it does not make false guarantees.",
                ],
                [
                  "Where is my resume data stored?",
                  "Resume data stays in your browser and optional cloud project storage when you choose to save or sign in.",
                ],
              ].map(([question, answer], i) => (
                <details key={question} open={i === 0} className="group py-[18px]">
                  <summary className="cursor-pointer list-none text-[16px] font-bold">
                    {question}
                    <span className="float-right text-[20px] text-[#697386] group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-[12px] max-w-[760px] text-[14px] leading-7 text-[#697386]">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-[#f7f9fc] px-[24px] py-[96px] sm:px-[40px]">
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
                href="/editor"
                className="rounded-[9px] border border-[#4c5872] px-[18px] py-[14px] text-[14px] font-bold"
              >
                Explore CSV Workspace
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#edf0f5] bg-white px-[24px] py-[44px] sm:px-[40px]">
        <div className="mx-auto grid max-w-[1180px] gap-[32px] md:grid-cols-[2fr_repeat(4,1fr)]">
          <div>
            <Link href="#top" className="inline-flex">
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
                    href={link === "Resume Builder" || link === "Open Editor" ? "/editor" : "#top"}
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
