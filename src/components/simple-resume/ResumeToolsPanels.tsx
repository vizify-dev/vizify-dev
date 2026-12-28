"use client";

import Link from "next/link";
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { parseCsv } from "@/lib/csv-parser";
import { analyzeResumeAts } from "@/lib/resume/ats-observer";
import { parseResume, toCsv, type ResumeStyleSettings } from "@/lib/resume/form";

const SAMPLE_JOB_POSTINGS = [
  {
    label: "Acme Labs · Full-Stack Product Engineer",
    text: "Acme Labs — Full-Stack Product Engineer (San Francisco / Hybrid)\n\nAbout the role: We build internal workflow products used by engineering and operations teams. You will own features end-to-end across React, TypeScript, and Node.js.\n\nWhat you'll do:\n- Design and maintain REST APIs backed by PostgreSQL with clean data modeling.\n- Optimize front-end performance, caching strategies, and data-fetching latency across high-traffic dashboards.\n- Partner closely with product designers to ship accessible, reusable UI components.\n- Containerize services with Docker for reproducible local environments and staging deploys.\n\nWhat we look for:\n- 3+ years shipping production TypeScript, React, and Node.js web applications.\n- Strong experience with relational schemas (PostgreSQL) and automated testing.",
  },
  {
    label: "Northstar Financial · Senior Design Systems Engineer",
    text: "Northstar Financial — Senior Design Systems Engineer\n\nBuild and maintain a shared component library for a suite of financial products. Partner with product design and engineering teams to deliver accessible, tested components. Required experience includes React, TypeScript, design systems, accessibility, visual regression testing, and cross-functional collaboration.",
  },
  {
    label: "Beacon Cloud · Senior Analytics Engineer",
    text: "Beacon Cloud — Senior Analytics Engineer\n\nDevelop reliable analytics workflows for product and operations teams. Design data models, maintain ELT pipelines, improve data quality, and communicate insights. Required experience includes SQL, Python, dbt, cloud data warehouses, stakeholder communication, and measurable business impact.",
  },
] as const;

export type TailorResponse = {
  reply?: string;
  changes?: string[];
  evidenceVerified?: boolean;
  creditRefunded?: boolean;
  evidence?: Array<{
    change: string;
    postingQuote: string;
    resumeEvidence: string;
    quoteVerified: boolean;
    sourceVerified: boolean;
    verified: boolean;
  }>;
  proposal?: {
    csv: string;
    diff: {
      added: number;
      removed: number;
      lines: Array<{ type: "same" | "add" | "del"; line: string }>;
    };
  } | null;
  error?: string | { code?: string; message?: string };
  message?: string;
};

export function AiTailorPanel({
  csv,
  signedIn,
  onApply,
}: {
  csv: string;
  signedIn: boolean;
  onApply: (csv: string) => void;
}) {
  const [jobText, setJobText] = useState<string>(SAMPLE_JOB_POSTINGS[0].text);
  const [result, setResult] = useState<TailorResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function tailorResume() {
    if (!signedIn) {
      setError("Sign in to use AI Tailor.");
      return;
    }
    if (!jobText.trim()) {
      setError("Paste a job description before tailoring your resume.");
      return;
    }
    setError("");
    setResult(null);
    setLoading(true);
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csv,
          jobText: jobText.trim(),
          messages: [
            {
              role: "user",
              content:
                "Tailor my resume to this job posting. Keep every claim truthful and grounded in my existing resume. Provide a concise summary of proposed changes.",
            },
          ],
        }),
      });
      const body = (await response.json()) as TailorResponse;
      if (!response.ok) {
        const apiError = typeof body.error === "string" ? body.error : body.error?.message;
        setError(apiError ?? body.message ?? `AI Tailor failed (${response.status}).`);
      } else {
        setResult(body);
        if (body.proposal && body.evidenceVerified === false) {
          setError(
            "The job quote or resume evidence could not be verified. Please generate a fresh suggestion.",
          );
        }
      }
    } catch {
      setError("Could not reach AI Tailor. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="m-4 min-h-0 overflow-y-auto rounded-xl border border-[#e1e6dc] bg-white p-5 sm:p-6">
      <div className="rounded-lg border border-[#e2e2e2] bg-[#eff3fe] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#276ef1]">
          Truth lock active
        </p>
        <p className="mt-2 text-sm leading-6 text-ink3">
          AI suggestions are instructed to use facts already in your resume. Review the proposed
          changes before applying them; nothing changes automatically.
        </p>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
        <label className="text-sm font-semibold text-ink" htmlFor="tailor-job-description">
          Job description
        </label>
        <span className="text-xs text-ink3">Or try a sample role</span>
      </div>
      <div className="mt-2 flex flex-col gap-2">
        {SAMPLE_JOB_POSTINGS.map(({ label, text }) => (
          <button
            key={label}
            type="button"
            onClick={() => setJobText(text)}
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-left text-xs font-medium text-ink3 hover:border-[#276ef1] hover:bg-[#f6f6f6]"
          >
            {label}
          </button>
        ))}
      </div>
      <textarea
        id="tailor-job-description"
        value={jobText}
        onChange={(event) => setJobText(event.target.value)}
        rows={8}
        maxLength={20_000}
        placeholder="Paste the full job posting here..."
        className="mt-3 w-full resize-y rounded-lg border border-line bg-white p-3 text-sm leading-6 text-ink outline-none focus:border-[#276ef1] focus:ring-2 focus:ring-[#276ef1]/15"
      />
      <p className="mt-2 text-xs text-ink3">
        AI tailoring uses one credit. Your original content stays unchanged until you approve the
        rewrite.
      </p>
      {!signedIn && (
        <p className="mt-3 text-sm text-ink3">
          <Link
            className="font-semibold text-[#276ef1] underline"
            href="/sign-in?next=%2Feditor&returnTo=%2Feditor"
          >
            Sign in
          </Link>{" "}
          to use AI Tailor and your available credits.
        </p>
      )}
      <button
        type="button"
        disabled={loading || !jobText.trim()}
        onClick={() => void tailorResume()}
        className="mt-4 rounded-lg bg-[#276ef1] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1d5ad1] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Finding relevant experience..." : "Tailor resume with receipts"}
      </button>
      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
      {result && (
        <div className="mt-5 rounded-lg border border-line bg-[#f6f6f6] p-4">
          <h3 className="text-sm font-semibold text-ink">Review</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink3">
            {result.reply || "The review completed."}
          </p>
          {result.changes && result.changes.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-ink3">
              {result.changes.map((change, index) => (
                <li key={`${index}-${change}`}>{change}</li>
              ))}
            </ul>
          )}
          {result.proposal && result.evidenceVerified !== false && (
            <div className="mt-4 border-t border-line pt-4">
              <p className="text-xs font-semibold text-ink">Review the changed rows</p>
              <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto font-mono text-[11px] leading-5">
                {result.proposal.diff.lines
                  .filter(({ type }) => type !== "same")
                  .map(({ type, line }, index) => (
                    <li
                      key={`${type}-${index}-${line}`}
                      className={
                        type === "add"
                          ? "rounded bg-green-50 px-2 py-1 text-green-900"
                          : "rounded bg-red-50 px-2 py-1 text-red-900 line-through"
                      }
                    >
                      <span aria-hidden="true">{type === "add" ? "+ " : "− "}</span>
                      {line}
                    </li>
                  ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-ink3">
                  {result.proposal.diff.added} row(s) added · {result.proposal.diff.removed} row(s)
                  removed
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onApply(result.proposal!.csv);
                    setResult(null);
                  }}
                  className="rounded-lg bg-[#276ef1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1d5ad1]"
                >
                  Approve and apply rewrite
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function AiResumeHelper({
  csv,
  signedIn,
  enabled,
  onApply,
}: {
  csv: string;
  signedIn: boolean;
  enabled: boolean;
  onApply: (csv: string) => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<TailorResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = prompt.trim();
    if (!enabled || loading || !message) return;
    if (!signedIn) {
      setError("Sign in to use the AI helper.");
      return;
    }

    setError("");
    setResult(null);
    setLoading(true);
    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csv,
          messages: [{ role: "user", content: message }],
        }),
      });
      const body = (await response.json()) as TailorResponse;
      if (!response.ok) {
        const apiError = typeof body.error === "string" ? body.error : body.error?.message;
        setError(apiError ?? body.message ?? `AI helper failed (${response.status}).`);
      } else {
        setResult(body);
      }
    } catch {
      setError("Could not reach the AI helper. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-3 left-1/2 z-30 w-[min(420px,calc(100vw-24px))] -translate-x-1/2">
      {(error || result) && (
        <section
          aria-live="polite"
          className="mb-2 max-h-[45dvh] overflow-y-auto rounded-xl border border-[#e2e2e2] bg-white p-4 text-sm shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              {error ? (
                <>
                  <p role="alert" className="text-red-700">
                    {error}
                  </p>
                  {!signedIn && (
                    <Link
                      href="/sign-in?next=%2Feditor&returnTo=%2Feditor"
                      className="mt-2 inline-flex font-semibold text-[#276ef1] underline"
                    >
                      Sign in
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <p className="font-medium text-[#111111]">
                    {result?.reply || "Here is the suggestion."}
                  </p>
                  {result?.changes && result.changes.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#545454]">
                      {result.changes.map((change, index) => (
                        <li key={`${index}-${change}`}>{change}</li>
                      ))}
                    </ul>
                  )}
                  {result?.proposal && result.evidenceVerified !== false && (
                    <div className="mt-3 border-t border-[#e2e2e2] pt-3">
                      <p className="text-xs font-semibold text-[#111111]">
                        Review suggested changes
                      </p>
                      <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto font-mono text-[10px] leading-4">
                        {result.proposal.diff.lines
                          .filter(({ type }) => type !== "same")
                          .map(({ type, line }, index) => (
                            <li
                              key={`${type}-${index}-${line}`}
                              className={
                                type === "add"
                                  ? "rounded bg-green-50 px-2 py-1 text-green-900"
                                  : "rounded bg-red-50 px-2 py-1 text-red-900 line-through"
                              }
                            >
                              <span aria-hidden="true">{type === "add" ? "+ " : "− "}</span>
                              {line}
                            </li>
                          ))}
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          onApply(result.proposal!.csv);
                          setPrompt("");
                          setResult(null);
                        }}
                        className="mt-3 rounded-md bg-[#111111] px-3 py-2 text-xs font-semibold text-white hover:bg-[#333333]"
                      >
                        Apply to resume
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss AI helper response"
              onClick={() => {
                setError("");
                setResult(null);
              }}
              className="shrink-0 rounded px-1 text-lg leading-none text-[#757575] hover:bg-[#f1f1f1]"
            >
              ×
            </button>
          </div>
        </section>
      )}
      <form
        onSubmit={(event) => void submitPrompt(event)}
        className="flex h-11 items-center gap-2 rounded-full border border-[#e2e2e2] bg-white px-3 shadow-lg"
      >
        <svg
          aria-hidden="true"
          className="size-4 shrink-0 text-[#757575]"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 2.5 11.6 7l4.5 1.6L11.6 10 10 14.5 8.4 10 3.9 8.6 8.4 7 10 2.5Z" />
          <path d="m15.4 12.6.7 2 .7.3-.7.3-.7 2-.7-2-.7-.3.7-.3.7-2Z" />
        </svg>
        <label className="sr-only" htmlFor="resume-ai-helper-prompt">
          Optional AI helper
        </label>
        <input
          id="resume-ai-helper-prompt"
          aria-label="Optional AI helper"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          maxLength={4000}
          disabled={!enabled || loading}
          placeholder={
            enabled
              ? 'Optional AI helper… e.g. "Change name to Rohan" or "Add Docker"'
              : "AI helper is disabled for this deployment"
          }
          className="min-w-0 flex-1 bg-transparent text-xs text-[#111111] outline-none placeholder:text-[#858585] disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          aria-label="Send AI request"
          disabled={!enabled || loading || !prompt.trim()}
          className="grid size-8 shrink-0 place-items-center rounded-full bg-[#111111] text-white transition-colors hover:bg-[#333333] disabled:cursor-not-allowed disabled:bg-[#a0a0a0]"
        >
          {loading ? (
            <span className="size-3 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <svg
              aria-hidden="true"
              className="size-4"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 10h11M10 5l5 5-5 5" />
            </svg>
          )}
        </button>
      </form>
      <p className="mt-1 text-center text-[10px] text-[#757575]">
        {enabled
          ? "Uses one AI credit · Suggested changes are only applied after review"
          : "Enable the AI Tailor feature to use this helper"}
      </p>
    </div>
  );
}

const commonWords = new Set(
  "about after again against all also an and any are as at be because been before being between both but by can did do does during each few for from further had has have he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your role work team company position experience responsibilities requirements candidate".split(
    " ",
  ),
);

function extractKeywords(text: string) {
  const counts = new Map<string, { count: number; display: string }>();
  for (const word of text.match(/[a-z][a-z+#.-]{2,}/gi) ?? []) {
    const normalized = word.toLowerCase();
    if (commonWords.has(normalized) || /^\d+$/.test(normalized)) continue;
    const current = counts.get(normalized);
    counts.set(normalized, {
      count: (current?.count ?? 0) + 1,
      display: current?.display ?? word,
    });
  }
  return [...counts.entries()]
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
    .slice(0, 15)
    .map(([, { display }]) => display);
}

export function AtsObserverPanel({
  csv,
  style,
  aiEnabled,
  onCsvChange,
  onOpenAITailor,
}: {
  csv: string;
  style: ResumeStyleSettings;
  aiEnabled: boolean;
  onCsvChange: (csv: string) => void;
  onOpenAITailor: () => void;
}) {
  const [jobText, setJobText] = useState<string>(SAMPLE_JOB_POSTINGS[0].text);
  const [jobFileNotice, setJobFileNotice] = useState("");
  const jobFileInput = useRef<HTMLInputElement>(null);
  const keywordCandidates = useMemo(() => extractKeywords(jobText), [jobText]);
  const report = useMemo(() => {
    try {
      const resume = parseResume(csv);
      const rows = parseCsv(csv);
      const text = rows.slice(1).flat().join("\n");
      const headings = rows
        .slice(1)
        .map((row) => row[resume.columns.section] ?? "")
        .filter(Boolean);
      const hasContact = Boolean(resume.profile.name && resume.profile.email);
      const analysis = analyzeResumeAts({
        resumeText: text,
        impactText: [
          ...resume.jobs.flatMap((job) => job.achievements),
          ...resume.projects.map((project) => project.description),
        ].join("\n"),
        jobDescription: jobText,
        additionalKeywords: keywordCandidates,
        sectionHeadings: headings,
        hasEmail: Boolean(resume.profile.email),
        hasPhone: Boolean(resume.profile.phone),
        hasTwoColumns: style.columns === "two",
      });
      const pageMargin = style.pageMargin ?? 20;
      const lineHeight = style.lineHeight ?? 1.45;
      const checks = [
        {
          label: "Single-column linear parse order",
          detail: "Text flows top-to-bottom so dates and bullets stay aligned.",
          passed: style.columns !== "two",
        },
        {
          label: "Standard ATS section headings",
          detail: "Experience, Skills, and Education use parser-friendly labels.",
          passed:
            analysis.detectedSections.includes("Experience") &&
            analysis.detectedSections.includes("Skills") &&
            analysis.detectedSections.includes("Education"),
        },
        {
          label: "Quantified impact evidence",
          detail:
            analysis.metricCount > 1
              ? `${analysis.metricCount} quantities found in your resume text.`
              : `Only ${analysis.metricCount} quantity detected. Add measurable outcomes where they accurately describe your work.`,
          passed: analysis.metricCount > 1,
        },
        {
          label: "Selectable header & contact fields",
          detail: hasContact
            ? "Name and email are available as real text, not embedded images."
            : "Add a name and email address so parsers can identify your contact details.",
          passed: hasContact,
        },
        {
          label: "Print-safe margins & line spacing",
          detail:
            pageMargin <= 25 && lineHeight >= 1.3 && lineHeight <= 1.6
              ? `Current ${pageMargin}mm margin and ${lineHeight} line spacing are within common print bounds.`
              : "Adjust margins or line spacing to keep text inside common print bounds.",
          passed: pageMargin <= 25 && lineHeight >= 1.3 && lineHeight <= 1.6,
        },
      ];
      return { checks, text, error: "", resume, analysis };
    } catch (reason) {
      return {
        checks: [],
        text: "",
        error: reason instanceof Error ? reason.message : "The resume could not be analyzed.",
        resume: null,
        analysis: analyzeResumeAts({
          resumeText: "",
          jobDescription: jobText,
          additionalKeywords: keywordCandidates,
          sectionHeadings: [],
          hasEmail: false,
          hasPhone: false,
          hasTwoColumns: style.columns === "two",
        }),
      };
    }
  }, [csv, jobText, keywordCandidates, style.columns, style.lineHeight, style.pageMargin]);
  const matches = report.analysis.matchedKeywords;
  const missing = report.analysis.missingKeywords;
  const checksPassed = report.checks.filter(({ passed }) => passed).length;
  const score = report.analysis.score;

  async function loadJobDescription(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = (await file.text()).trim();
      if (!text) {
        setJobFileNotice("That file does not contain readable job description text.");
        return;
      }
      const maxLength = 20_000;
      setJobText(text.slice(0, maxLength));
      setJobFileNotice(
        text.length > maxLength
          ? "Loaded the first 20,000 characters from the job description."
          : `Loaded ${file.name}.`,
      );
    } catch {
      setJobFileNotice("Could not read that file. Try a plain text or Markdown file.");
    }
  }

  function addKeyword(keyword: string) {
    const resume = report.resume;
    if (!resume || resume.skills.some((skill) => skill.toLowerCase() === keyword.toLowerCase()))
      return;
    onCsvChange(toCsv({ ...resume, skills: [...resume.skills, keyword] }));
  }

  return (
    <section className="m-4 min-h-0 overflow-y-auto rounded-xl border border-[#e1e6dc] bg-white p-5 sm:p-6">
      {report.error ? (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {report.error}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-[520px]">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#276ef1]">
                ATS Observer · Live Parse &amp; Keyword Check
              </p>
              <p className="mt-2 text-sm leading-6 text-ink3">
                Evaluates your resume structure and checks keyword alignment against a job
                description locally in your browser. The score is a heuristic, not a guarantee of
                how a specific employer&apos;s ATS will parse or rank your resume.
              </p>
            </div>
            <div aria-live="polite" className="rounded-xl bg-[#eff3fe] px-4 py-3 text-center">
              <p className="text-2xl font-semibold text-[#276ef1]">{score}%</p>
              <p className="mt-1 text-[11px] text-ink3">
                Local signal estimate · {report.analysis.grade}
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-[#f6f6f6] px-4 py-3 text-xs text-ink3">
            <span>
              <strong className="text-ink">{report.analysis.wordCount}</strong> words
            </span>
            <span>
              <strong className="text-ink">{report.analysis.metricCount}</strong> quantified results
            </span>
            <span>
              <strong className="text-ink">{report.analysis.actionVerbCount}</strong> action verbs
            </span>
            <span>
              <strong className="text-ink">
                {checksPassed}/{report.checks.length}
              </strong>{" "}
              structural checks
            </span>
          </div>
          {report.analysis.weakPhrases.length > 0 && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
              Vague phrasing found: {report.analysis.weakPhrases.join(", ")}. Rewrite these only
              when you can describe your own contribution accurately.
            </p>
          )}
          <div className="mt-5 rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Structural parser checks</h3>
              <span className="text-xs text-ink3">
                {checksPassed} of {report.checks.length} passed
              </span>
            </div>
            <ul className="mt-3 space-y-2">
              {report.checks.map(({ label, detail, passed }) => (
                <li
                  key={label}
                  className="flex items-start justify-between gap-3 rounded-lg bg-[#f6f6f6] p-3"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <span
                      aria-hidden="true"
                      className={passed ? "font-bold text-[#276ef1]" : "font-bold text-amber-700"}
                    >
                      {passed ? "✓" : "!"}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink">{label}</p>
                      <p className="mt-1 text-xs leading-5 text-ink3">{detail}</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-ink3">
                    {passed ? "Readable" : "Review"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-5 rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">Job description keyword check</h3>
              <span className="text-xs text-ink3">Paste a posting or pick a sample</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                ref={jobFileInput}
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                aria-label="Upload job description file"
                className="sr-only"
                onChange={(event) => void loadJobDescription(event)}
              />
              <button
                type="button"
                onClick={() => jobFileInput.current?.click()}
                className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink3 hover:border-[#276ef1] hover:text-[#276ef1]"
              >
                Upload job description
              </button>
              {SAMPLE_JOB_POSTINGS.map(({ label, text }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setJobText(text)}
                  className="rounded-full border border-line px-3 py-1.5 text-xs font-medium text-ink3 hover:border-[#276ef1] hover:text-[#276ef1]"
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="ats-job-description">
              Job description keyword check
            </label>
            <textarea
              id="ats-job-description"
              value={jobText}
              onChange={(event) => setJobText(event.target.value)}
              rows={5}
              maxLength={20_000}
              placeholder="Paste a job description here to compare keywords against your live resume..."
              className="mt-3 w-full resize-y rounded-lg border border-line bg-white p-3 text-sm leading-6 text-ink outline-none focus:border-[#276ef1] focus:ring-2 focus:ring-[#276ef1]/15"
            />
            {jobFileNotice && (
              <p role="status" className="mt-2 text-xs text-ink3">
                {jobFileNotice}
              </p>
            )}
            {jobText.trim() && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-[#f6f6f6] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold text-ink">Matched in your resume</h4>
                    <span className="text-xs font-semibold text-[#276ef1]">{matches.length}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {matches.map((keyword) => (
                      <span
                        key={keyword}
                        className="rounded-full bg-[#eff3fe] px-2.5 py-1 text-xs text-[#276ef1]"
                      >
                        {keyword}
                      </span>
                    ))}
                    {!matches.length && <span className="text-xs text-ink3">No matches yet.</span>}
                  </div>
                </div>
                <div className="rounded-lg bg-[#f6f6f6] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold text-ink">Missing from draft</h4>
                    <span className="text-xs font-semibold text-amber-700">{missing.length}</span>
                  </div>
                  <ul className="mt-2 space-y-2">
                    {missing.map((keyword) => (
                      <li
                        key={keyword}
                        className="flex items-center justify-between gap-2 text-xs text-ink3"
                      >
                        <span>{keyword}</span>
                        <button
                          type="button"
                          onClick={() => addKeyword(keyword)}
                          className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium hover:border-[#276ef1] hover:text-[#276ef1]"
                        >
                          Add
                        </button>
                      </li>
                    ))}
                    {!missing.length && (
                      <li className="text-xs text-ink3">No keywords missing from this check.</li>
                    )}
                  </ul>
                  <p className="mt-3 text-[11px] leading-5 text-ink3">
                    Add a keyword only if it accurately reflects your skills or experience.
                  </p>
                </div>
              </div>
            )}
          </div>
          {aiEnabled && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f6f6f6] p-4">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Want to strengthen bullets for this role?
                </p>
                <p className="mt-1 text-xs leading-5 text-ink3">
                  Open AI Tailor to review possible rewrites against the posting.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAITailor}
                className="rounded-lg bg-[#276ef1] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1d5ad1]"
              >
                Open AI Tailor
              </button>
            </div>
          )}
          <p className="mt-3 text-xs leading-5 text-ink3">
            This score is a local guide, not a guarantee of how any applicant tracking system will
            evaluate your resume.
          </p>
        </>
      )}
    </section>
  );
}
