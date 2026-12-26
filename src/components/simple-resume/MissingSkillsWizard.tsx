"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle, X } from "lucide-react";

export type MissingSkillLevel = "Yes" | "A little" | "No" | "";
export type MissingSkillProgress = {
  level: MissingSkillLevel;
  proof: string;
  draft: string;
  proposalCsv: string;
  status: "pending" | "added" | "skipped";
};
export type MissingSkillItem = { skill: string; mustHave: boolean };

export default function MissingSkillsWizard({
  open,
  suspended = false,
  skills,
  currentIndex,
  progress,
  addedCount,
  skippedCount,
  newScore,
  generatingSkill,
  onClose,
  onIndexChange,
  onLevelChange,
  onProofChange,
  onDraftChange,
  onDraft,
  onSaveEdit,
  onAccept,
  onSkip,
  onApply,
}: {
  open: boolean;
  suspended?: boolean;
  skills: MissingSkillItem[];
  currentIndex: number;
  progress: Record<string, MissingSkillProgress>;
  addedCount: number;
  skippedCount: number;
  newScore: number;
  generatingSkill: string;
  onClose: () => void;
  onIndexChange: (index: number) => void;
  onLevelChange: (skill: string, level: MissingSkillLevel) => void;
  onProofChange: (skill: string, proof: string) => void;
  onDraftChange: (skill: string, draft: string) => void;
  onDraft: (skill: string) => void;
  onSaveEdit: (skill: string, draft: string) => void;
  onAccept: (skill: string) => void;
  onSkip: (skill: string) => void;
  onApply: () => void;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [editingSkill, setEditingSkill] = useState("");
  const summary = currentIndex >= skills.length;
  const item = skills[currentIndex];
  const saved = item ? progress[item.skill] : undefined;
  const editing = item?.skill === editingSkill;

  useEffect(() => {
    if (!open) return;
    if (!previousFocus.current)
      previousFocus.current = document.activeElement as HTMLElement | null;
    if (!suspended) {
      dialogRef.current?.querySelector<HTMLElement>("button:not([disabled]), textarea")?.focus();
    }
  }, [open, suspended, currentIndex]);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus.current?.focus();
      previousFocus.current = null;
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !suspended) {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab" || suspended) return;
      const nodes = dialogRef.current?.querySelectorAll<HTMLElement>(
        "button:not([disabled]), textarea:not([disabled]), input:not([disabled])",
      );
      if (!nodes?.length) return;
      const first = nodes[0]!;
      const last = nodes[nodes.length - 1]!;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, suspended]);
  if (!open) return null;
  const progressPercent = summary ? 100 : ((currentIndex + 1) / Math.max(skills.length, 1)) * 100;
  const next = () => onIndexChange(Math.min(skills.length, currentIndex + 1));
  const back = () => onIndexChange(Math.max(0, currentIndex - 1));

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0b1220]/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !suspended) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="missing-skills-title"
        tabIndex={-1}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[26px] border border-[#d9e6e1] bg-white shadow-[0_28px_90px_-32px_rgba(11,18,32,.55)] outline-none sm:max-h-[min(820px,90dvh)] sm:rounded-[26px]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#e5ece8] px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#277083]">
              Skills check
            </p>
            <h2 id="missing-skills-title" className="mt-1.5 text-lg font-semibold text-[#0b1220]">
              {summary ? "Your skills check" : (item?.skill ?? "Missing skills")}
            </h2>
            {!summary && item?.mustHave ? (
              <p className="mt-1 text-xs font-semibold text-[#0f5c5c]">Must-have requirement</p>
            ) : null}
          </div>
          <button
            type="button"
            aria-label="Close missing skills check"
            onClick={onClose}
            className="grid size-9 shrink-0 place-items-center rounded-full text-[#526077] hover:bg-[#f1f5f3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {summary ? (
            <div>
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#f1f8f3] p-3 text-center">
                  <p className="text-xl font-semibold text-[#17683f]">{addedCount}</p>
                  <p className="text-xs text-[#526b62]">Added</p>
                </div>
                <div className="rounded-xl bg-[#f7f8f6] p-3 text-center">
                  <p className="text-xl font-semibold text-[#526077]">{skippedCount}</p>
                  <p className="text-xs text-[#526077]">Skipped</p>
                </div>
                <div className="rounded-xl bg-[#edf5f3] p-3 text-center">
                  <p className="text-xl font-semibold text-[#0f5c5c]">{newScore}%</p>
                  <p className="text-xs text-[#526b62]">New score</p>
                </div>
              </div>
              <p className="mt-5 text-sm leading-6 text-[#526077]">
                Accepted, verified drafts are ready to apply. Skipped skills stay out of your
                resume.
              </p>
              {addedCount ? (
                <ul className="mt-3 space-y-1 text-sm text-[#263b34]">
                  {skills
                    .filter(({ skill }) => progress[skill]?.status === "added")
                    .map(({ skill }) => (
                      <li key={skill} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#16845d]" />
                        {skill}
                      </li>
                    ))}
                </ul>
              ) : null}
            </div>
          ) : item ? (
            <>
              <div className="flex items-center justify-between gap-3 text-sm text-[#526077]">
                <span>
                  {currentIndex + 1} of {skills.length}
                </span>
                {item.mustHave ? (
                  <span className="rounded-full bg-[#eaf3f0] px-2.5 py-1 text-xs font-semibold text-[#0f5c5c]">
                    Must-have first
                  </span>
                ) : null}
              </div>
              <div
                className="mt-2 h-2 overflow-hidden rounded-full bg-[#e7eeeb]"
                role="progressbar"
                aria-label="Missing skills progress"
                aria-valuemin={0}
                aria-valuemax={skills.length}
                aria-valuenow={currentIndex + 1}
              >
                <div
                  className="h-full rounded-full bg-[#0f7a69] transition-all"
                  style={{ width: String(progressPercent) + "%" }}
                />
              </div>
              <fieldset className="mt-6">
                <legend className="text-base font-semibold text-[#172737]">
                  Have you used {item.skill}?
                </legend>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(["Yes", "A little", "No"] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={saved?.level === level}
                      onClick={() => onLevelChange(item.skill, level)}
                      className={[
                        "rounded-xl border px-3 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]",
                        saved?.level === level
                          ? "border-[#0f5c5c] bg-[#eaf3f0] text-[#0f5c5c]"
                          : "border-[#d3dfdc] bg-white text-[#526077] hover:border-[#91b9a9]",
                      ].join(" ")}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </fieldset>
              {saved?.level && saved.level !== "No" ? (
                <label className="mt-5 block text-sm font-medium text-[#344b56]">
                  What did you actually do with {item.skill}?
                  <textarea
                    value={saved.proof}
                    maxLength={1200}
                    rows={4}
                    onChange={(event) => onProofChange(item.skill, event.target.value)}
                    placeholder="Describe a real task or project. Tru will use only the details you confirm."
                    className="mt-2 w-full resize-y rounded-xl border border-[#cbd8d2] bg-white p-3 text-sm font-normal leading-5 outline-none focus:border-[#0f5c5c] focus:ring-2 focus:ring-[#0f5c5c]/10"
                  />
                </label>
              ) : null}
              {saved?.proposalCsv ? (
                <section
                  className="mt-5 rounded-2xl border border-[#cfe3d7] bg-[#f5faf7] p-4"
                  aria-live="polite"
                >
                  <p className="text-sm font-semibold text-[#17683f]">Verified draft</p>
                  {editing ? (
                    <label className="mt-3 block text-xs font-semibold text-[#344b56]">
                      Edit the draft. Tru will verify it again before it can be added.
                      <textarea
                        value={saved.draft}
                        onChange={(event) => onDraftChange(item.skill, event.target.value)}
                        maxLength={1200}
                        rows={4}
                        className="mt-1.5 w-full resize-y rounded-xl border border-[#cbd8d2] bg-white p-3 text-sm font-normal leading-5 outline-none focus:border-[#0f5c5c]"
                      />
                    </label>
                  ) : (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#263b34]">
                      {saved.draft}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {editing ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSaveEdit(item.skill, saved.draft);
                          setEditingSkill("");
                        }}
                        className="rounded-full bg-[#0f5c5c] px-3.5 py-2 text-xs font-semibold text-white"
                      >
                        Save edit
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onAccept(item.skill)}
                          className="rounded-full bg-[#0f5c5c] px-3.5 py-2 text-xs font-semibold text-white"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSkill(item.skill)}
                          className="rounded-full border border-[#b9ccc7] bg-white px-3.5 py-2 text-xs font-semibold text-[#344b56]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onSkip(item.skill)}
                          className="rounded-full border border-[#b9ccc7] bg-white px-3.5 py-2 text-xs font-semibold text-[#526077]"
                        >
                          Skip
                        </button>
                      </>
                    )}
                  </div>
                </section>
              ) : saved?.level && saved.level !== "No" ? (
                <button
                  type="button"
                  disabled={saved.proof.trim().length < 5 || generatingSkill === item.skill}
                  onClick={() => onDraft(item.skill)}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#0f5c5c] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b4c4c] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {generatingSkill === item.skill ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : null}
                  {generatingSkill === item.skill ? "Drafting with Ask Tru…" : "Draft with Ask Tru"}
                </button>
              ) : null}
            </>
          ) : (
            <p>No missing skills to check.</p>
          )}
        </div>

        <footer className="flex items-center justify-between gap-2 border-t border-[#e5ece8] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-6">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={back}
              disabled={currentIndex <= 0}
              className="inline-flex items-center gap-1 rounded-full border border-[#cbd8d2] px-3 py-2 text-sm font-medium text-[#344b56] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft className="size-4" />
              Back
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-3 py-2 text-sm font-medium text-[#526077] hover:bg-[#f1f5f3]"
            >
              Close
            </button>
          </div>
          {summary ? (
            <button
              type="button"
              onClick={onApply}
              className="inline-flex items-center gap-1 rounded-full bg-[#0f5c5c] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Apply accepted skills <ArrowRight className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={next}
              className="inline-flex items-center gap-1 rounded-full bg-[#0f5c5c] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Next <ArrowRight className="size-4" />
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
