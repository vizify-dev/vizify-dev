"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import type { MatchedRequirement } from "@/lib/tailor/match";
import {
  summarizeAtsReadiness,
  type AtsReadinessCheck,
  type AtsReadinessReport,
} from "@/lib/tailor/ats-readiness";

type Group = "matched" | "partial" | "missing" | "pdf";

export default function TailorMatchScoreStrip({
  score,
  baseScore,
  acceptedChangeCount = 0,
  requirements,
  missingCount,
  atsReport,
  onMatched,
  onPartial,
  onMissing,
  onPdf,
  skippedSkills = [],
  onRestoreSkipped,
  activeMissingCount,
  onMissingGroup,
  onStepMissing,
  previewNoticeCount = 0,
  onReviewDiff,
  activeMissingIndex,
  hasActiveMissing = false,
}: {
  score: number;
  baseScore: number;
  acceptedChangeCount?: number;
  requirements: MatchedRequirement[];
  missingCount: number;
  atsReport: AtsReadinessReport | null;
  onMatched: (item: MatchedRequirement) => void;
  onPartial: (item: MatchedRequirement) => void;
  onMissing: (item: MatchedRequirement) => void;
  onPdf: () => void;
  skippedSkills?: string[];
  onRestoreSkipped?: (skill: string) => void;
  activeMissingCount?: number;
  onMissingGroup?: () => void;
  onStepMissing?: (direction: -1 | 1) => void;
  previewNoticeCount?: number;
  onReviewDiff?: () => void;
  activeMissingIndex?: number;
  hasActiveMissing?: boolean;
}) {
  const [open, setOpen] = useState<Group | null>(null);
  const [displayedScore, setDisplayedScore] = useState(0);
  const scoreRef = useRef(0);
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let start = 0;
    const from = scoreRef.current;
    const tick = (time: number) => {
      if (reduce) {
        scoreRef.current = score;
        setDisplayedScore(score);
        return;
      }
      if (!start) start = time;
      const progress = Math.min(1, (time - start) / 420);
      const eased = 1 - (1 - progress) ** 3;
      const value = Math.round(from + (score - from) * eased);
      scoreRef.current = value;
      setDisplayedScore(value);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const groups = {
    matched: requirements.filter((item) => item.status === "matched"),
    partial: requirements.filter((item) => item.status === "learning"),
    missing: requirements.filter((item) => item.status === "missing"),
  };
  const total = requirements.length;
  const matchedPercent = total ? (groups.matched.length / total) * 100 : 0;
  const partialPercent = total ? (groups.partial.length / total) * 100 : 0;
  const missingPercent = total ? (groups.missing.length / total) * 100 : 0;
  const band =
    displayedScore >= 85
      ? { label: "Strong match", color: "#10B981", text: "text-[#047857]" }
      : displayedScore >= 65
        ? { label: "Good match", color: "#0D9488", text: "text-[#0F766E]" }
        : displayedScore >= 45
          ? { label: "Good start", color: "#F59E0B", text: "text-[#B45309]" }
          : { label: "Needs work", color: "#F43F5E", text: "text-[#BE123C]" };
  const atsSummary = summarizeAtsReadiness(atsReport?.checks ?? []);
  const pdfReady = atsSummary.ready;
  const renderAtsCheck = (check: AtsReadinessCheck) => (
    <div key={check.id} className="rounded-xl border border-[#E4E7E3] bg-white p-3">
      <div className="flex items-start gap-2.5">
        {check.status === "pass" ? (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#059669]" />
        ) : check.status === "fail" ? (
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-700" />
        ) : (
          <CircleHelp className="mt-0.5 size-4 shrink-0 text-[#8A949C]" />
        )}
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#252A32]">{check.label}</p>
          <p className="mt-1 text-xs leading-5 text-[#647078]">{check.detail}</p>
          {check.status === "fail" && check.fix ? (
            <p className="mt-1 text-xs font-medium text-[#B45309]">Next: {check.fix}</p>
          ) : null}
        </div>
      </div>
    </div>
  );
  const toggle = (group: Group) => setOpen((current) => (current === group ? null : group));
  const cardStyle = (group: Group) =>
    group === "matched"
      ? "border-[#D1FAE5] bg-[#F4FDF8] text-[#064E3B]"
      : group === "partial"
        ? "border-[#FDE68A] bg-[#FFFCF2] text-[#78350F]"
        : "border-dashed border-[#FDA4AF] bg-[#FFF9FA] text-[#881337]";
  const items = open && open !== "pdf" ? groups[open] : [];
  const activeMissing = groups.missing.filter((item) => !skippedSkills.includes(item.skill));

  return (
    <section
      className="no-print overflow-hidden rounded-2xl border border-[#DFDFD7] bg-white shadow-[0_2px_6px_rgba(20,24,31,0.04),0_12px_28px_-14px_rgba(20,24,31,0.1)]"
      aria-label="Resume match results"
    >
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="relative grid size-[52px] shrink-0 place-items-center rounded-full"
              aria-label={`Match score ${displayedScore} percent`}
            >
              <svg
                className="absolute inset-0 size-full -rotate-90"
                viewBox="0 0 52 52"
                aria-hidden="true"
              >
                <circle cx="26" cy="26" r="22" fill="none" stroke="#ECEEEB" strokeWidth="4" />
                <circle
                  cx="26"
                  cy="26"
                  r="22"
                  fill="none"
                  stroke={band.color}
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 22}`}
                  strokeDashoffset={`${2 * Math.PI * 22 * (1 - displayedScore / 100)}`}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <span
                className={`relative text-sm font-bold tabular-nums ${band.text}`}
                aria-live="polite"
              >
                {displayedScore}%
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-[#14181F]">
                JD keyword match <span className={band.text}>· {band.label}</span>
                {displayedScore !== baseScore ? (
                  <span className="ml-2 inline-flex rounded-full bg-[#ECFDF5] px-2 py-0.5 text-xs font-semibold text-[#047857]">
                    +{Math.max(0, displayedScore - baseScore)}% up
                  </span>
                ) : null}
              </p>
              <p className="mt-1 text-xs text-[#647078] tabular-nums">
                {groups.matched.length} of {total} requirements matched ·{" "}
                {missingCount ? `${missingCount} missing spots to review` : "all gaps reviewed"}
              </p>
              <p className="mt-1 text-xs font-medium text-[#647078] tabular-nums">
                {acceptedChangeCount} accepted change{acceptedChangeCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={open === "pdf"}
              aria-controls="pdf-readiness-details"
              onClick={() => toggle("pdf")}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold tabular-nums ${pdfReady ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]" : "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"}`}
            >
              {pdfReady ? <CheckCircle2 className="size-4" /> : <ShieldCheck className="size-4" />}
              {atsSummary.label}
            </button>
            <span className="group relative">
              <button
                type="button"
                aria-label="About match score and PDF readiness"
                className="grid size-9 place-items-center rounded-lg border border-[#DFDFD7] text-[#647078] hover:bg-[#F6F6F3]"
              >
                <CircleHelp className="size-4" />
              </button>
              <span
                role="tooltip"
                className="pointer-events-none absolute right-0 top-11 z-20 hidden w-64 rounded-lg bg-[#14181F] p-3 text-xs leading-5 text-white shadow-lg group-hover:block group-focus-within:block"
              >
                The score is the weighted share of JD requirements clearly matched in your current
                resume. Explicit must-haves weigh 3; nice-to-haves weigh 1. Accepted changes are
                counted separately and affect the score only when they change a resume match. This
                is an estimate, not an ATS result. Unconfirmed skills do not affect your score or
                PDF.
              </span>
            </span>
          </div>
        </div>
        <div
          className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-[#ECEEEB]"
          role="group"
          aria-label="Requirement match groups"
        >
          <button
            type="button"
            aria-label={`${groups.matched.length} matched requirements`}
            onClick={() => toggle("matched")}
            className="h-full bg-[#10B981] transition-opacity hover:opacity-80"
            style={{ width: `${matchedPercent}%` }}
          />
          <button
            type="button"
            aria-label={`${groups.partial.length} partial requirements`}
            onClick={() => toggle("partial")}
            className="h-full border-l-2 border-white bg-[#F59E0B] transition-opacity hover:opacity-80"
            style={{ width: `${partialPercent}%` }}
          />
          <button
            type="button"
            aria-label={`${groups.missing.length} missing requirements`}
            onClick={() =>
              onMissingGroup
                ? onMissingGroup()
                : activeMissing[0]
                  ? onMissing(activeMissing[0])
                  : toggle("missing")
            }
            className="h-full border-l-2 border-white bg-[#FB7185] transition-opacity hover:opacity-80"
            style={{ width: `${missingPercent}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {(["matched", "partial", "missing"] as const).map((group) => {
            const isMissing = group === "missing";
            const count = groups[group].length;
            const label =
              group === "matched" ? "Matched" : group === "partial" ? "Partial" : "Missing";
            const subtitle =
              group === "matched"
                ? "In your resume"
                : group === "partial"
                  ? "Needs review"
                  : "Click to jump";
            const Icon =
              group === "matched" ? CheckCircle2 : group === "partial" ? AlertCircle : PlusCircle;
            return (
              <button
                key={group}
                type="button"
                aria-expanded={open === group}
                onClick={() =>
                  isMissing
                    ? onMissingGroup
                      ? onMissingGroup()
                      : activeMissing[0]
                        ? onMissing(activeMissing[0])
                        : toggle(group)
                    : toggle(group)
                }
                className={`flex min-h-[60px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${cardStyle(group)} ${open === group ? "ring-2 ring-offset-1" : "hover:brightness-[.99]"}`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-lg ${group === "matched" ? "bg-[#D1FAE5] text-[#059669]" : group === "partial" ? "bg-[#FEF3C7] text-[#B45309]" : "bg-[#FFE4E6] text-[#E11D48]"}`}
                >
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold tabular-nums">
                    {count} {label}
                  </span>
                  <span className="block text-xs opacity-80">
                    {isMissing && activeMissingCount !== undefined
                      ? activeMissingCount
                        ? hasActiveMissing && activeMissingIndex !== undefined
                          ? `Viewing ${activeMissingIndex + 1} of ${activeMissingCount}`
                          : `${activeMissingCount} active · click to jump`
                        : "All gaps reviewed"
                      : subtitle}
                  </span>
                </span>
                {open === group ? (
                  <ChevronUp className="size-4 shrink-0" />
                ) : (
                  <ChevronDown className="size-4 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
        {activeMissingCount !== undefined && activeMissingCount > 1 && onStepMissing ? (
          <div className="mt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => onStepMissing(-1)}
              className="rounded-lg border border-[#FECDD3] bg-white px-2.5 py-1 text-xs font-semibold text-[#BE123C]"
            >
              ‹ Previous missing
            </button>
            <button
              type="button"
              onClick={() => onStepMissing(1)}
              className="rounded-lg border border-[#FECDD3] bg-white px-2.5 py-1 text-xs font-semibold text-[#BE123C]"
            >
              Next missing ›
            </button>
          </div>
        ) : null}
        {open && open !== "pdf" ? (
          <div
            className={`mt-4 max-h-[42vh] overflow-y-auto rounded-xl border p-3 ${open === "matched" ? "border-[#D1FAE5] bg-[#F4FDF8]" : open === "partial" ? "border-[#FDE68A] bg-[#FFFCF2]" : "border-[#FDA4AF] bg-[#FFF9FA]"}`}
          >
            <div className="mb-2 flex items-center justify-between">
              <p
                className={`text-xs font-semibold ${open === "matched" ? "text-[#047857]" : open === "partial" ? "text-[#B45309]" : "text-[#BE123C]"}`}
              >
                {open === "matched"
                  ? "Click any matched skill to highlight where it appears in your resume"
                  : open === "partial"
                    ? "Click any partial match to jump to the suggested edit inside your resume"
                    : "Choose a missing skill to jump to its inline resume prompt"}
              </p>
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="text-xs text-[#526077]"
              >
                Close
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {items
                .filter((item) => item.status !== "missing" || !skippedSkills.includes(item.skill))
                .map((item) => (
                  <div
                    key={item.skill}
                    className="flex min-w-0 items-start gap-2 rounded-xl border border-[#ECEEEB] bg-white p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#252A32]">{item.skill}</p>
                      <p className="mt-1 truncate text-xs text-[#647078]">
                        {item.evidence ||
                          (item.status === "missing" ? "Missing from your resume" : "Needs review")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        item.status === "missing"
                          ? onMissing(item)
                          : item.status === "learning"
                            ? onPartial(item)
                            : onMatched(item)
                      }
                      className="shrink-0 rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 text-xs font-semibold text-[#047857]"
                    >
                      {item.status === "missing" ? "Fix →" : "View →"}
                    </button>
                  </div>
                ))}
            </div>
            {open === "missing" && skippedSkills.length ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {skippedSkills.map((skill) => (
                  <div
                    key={skill}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#ECEEEB] bg-white p-3"
                  >
                    <span className="truncate text-sm text-[#647078] line-through">{skill}</span>
                    {onRestoreSkipped ? (
                      <button
                        type="button"
                        onClick={() => onRestoreSkipped(skill)}
                        className="shrink-0 rounded-lg bg-[#FFF1F2] px-2.5 py-1.5 text-xs font-semibold text-[#BE123C]"
                      >
                        Restore
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
        {open === "pdf" ? (
          <div
            id="pdf-readiness-details"
            className="mt-4 rounded-xl border border-[#DFDFD7] bg-[#FAFAF8] p-3 sm:p-4"
          >
            <div className="mb-1 flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#252A32]">
                ATS readiness · {atsSummary.label}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#647078] hover:text-[#252A32]"
              >
                Close{" "}
                <span aria-hidden="true" className="text-base leading-none">
                  ×
                </span>
              </button>
            </div>
            <p className="mb-3 text-xs text-[#647078]">
              Unconfirmed missing skills are never included in your PDF.
            </p>
            <div className="space-y-2">
              {(atsReport?.checks ?? []).filter((check) => check.status === "fail").length ? (
                (atsReport?.checks ?? [])
                  .filter((check) => check.status === "fail")
                  .map(renderAtsCheck)
              ) : (
                <p className="rounded-xl bg-white px-3 py-2 text-xs text-[#647078]">
                  No content checks are failing.
                </p>
              )}
              {(["pending", "pass", "not_applicable"] as const).map((status) => {
                const checks = (atsReport?.checks ?? []).filter((check) => check.status === status);
                if (!checks.length) return null;
                const title =
                  status === "pending"
                    ? `PDF checks pending (${checks.length})`
                    : status === "pass"
                      ? `Passed checks (${checks.length})`
                      : `Not applicable (${checks.length})`;
                return (
                  <details
                    key={status}
                    className="rounded-xl border border-[#E4E7E3] bg-white px-3 py-2"
                  >
                    <summary className="cursor-pointer text-xs font-medium text-[#344B56]">
                      {title}
                    </summary>
                    <div className="mt-2 space-y-2">{checks.map(renderAtsCheck)}</div>
                  </details>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onPdf}
              className="mt-3 rounded-lg bg-[#0F5C5C] px-3 py-2 text-xs font-semibold text-white"
            >
              Download PDF, then verify it
            </button>
          </div>
        ) : null}
        {previewNoticeCount > 0 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#FECDD3] pt-3 text-xs text-[#BE123C]">
            <span>
              {previewNoticeCount} unconfirmed missing skill
              {previewNoticeCount === 1 ? " is" : "s are"} hidden here and left out of your PDF.
            </span>
            {onReviewDiff ? (
              <button type="button" onClick={onReviewDiff} className="font-semibold underline">
                Review in Diff
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
