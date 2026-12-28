"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { X } from "lucide-react";
import { useCallback, useState } from "react";
import {
  claimGuestResumePdfPrompt,
  completeGuestResumePdfPrompt,
  dismissGuestResumePdfPrompt,
  saveGuestResumePdfFeedback,
  type ResumePdfPromptJobState,
} from "@/lib/resume/pdf-export-prompt";

export type ResumePdfPromptJob = {
  kind: ResumePdfPromptJobState;
  company?: string;
  currentStatus?: string;
  onAddToBoard?: () => Promise<boolean>;
  onMarkApplied?: () => Promise<boolean>;
  onOpenBoard?: () => void;
};

export function useFirstResumePdfPrompt(signedIn: boolean) {
  const [open, setOpen] = useState(false);

  const persistPromptAction = useCallback(
    async (action: "complete" | "dismiss") => {
      if (signedIn) {
        try {
          const response = await fetch("/api/resume-pdf/first-export", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action }),
          });
          if (response.ok) return;
        } catch {
          // Keep the prompt preference in this browser if the profile request fails.
        }
      }
      if (action === "complete") completeGuestResumePdfPrompt(window.localStorage);
      else dismissGuestResumePdfPrompt(window.localStorage);
    },
    [signedIn],
  );

  const afterPrintClosed = useCallback(() => {
    void (async () => {
      if (signedIn) {
        try {
          const response = await fetch("/api/resume-pdf/first-export", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "claim" }),
          });
          if (response.ok) {
            const body = (await response.json()) as { show?: boolean };
            if (body.show) setOpen(true);
            return;
          }
        } catch {
          // Show locally if the profile request is temporarily unavailable.
        }
      }
      if (claimGuestResumePdfPrompt(window.localStorage)) setOpen(true);
    })();
  }, [signedIn]);

  return {
    open,
    close: () => setOpen(false),
    dismiss: () => persistPromptAction("dismiss"),
    complete: () => persistPromptAction("complete"),
    afterPrintClosed,
  };
}

export default function ResumePdfSuccessPrompt({
  open,
  onClose,
  onDismiss,
  onComplete,
  signedIn,
  themeId,
  job,
}: {
  open: boolean;
  onClose: () => void;
  onDismiss: () => Promise<void>;
  onComplete: () => Promise<void>;
  signedIn: boolean;
  themeId: string | null;
  job: ResumePdfPromptJob;
}) {
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [note, setNote] = useState("");
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const saveFeedback = useCallback(async () => {
    if (!rating || savingFeedback) return;
    const feedback = {
      rating,
      note: note.trim(),
      theme: themeId || "custom",
      browser: typeof navigator === "undefined" ? "unknown" : navigator.userAgent.slice(0, 500),
      submittedAt: new Date().toISOString(),
    };
    setSavingFeedback(true);
    setFeedbackError("");
    try {
      if (signedIn) {
        const response = await fetch("/api/resume-pdf/first-export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "feedback",
            rating: feedback.rating,
            note: feedback.note,
            theme: feedback.theme,
            browser: feedback.browser,
          }),
        });
        const body = (await response.json()) as { error?: string };
        if (!response.ok) throw new Error(body.error ?? "Could not save feedback.");
      } else if (!saveGuestResumePdfFeedback(window.localStorage, feedback)) {
        throw new Error("Could not save feedback in this browser.");
      }
      setFeedbackSaved(true);
    } catch (cause) {
      setFeedbackError(cause instanceof Error ? cause.message : "Could not save feedback.");
    } finally {
      setSavingFeedback(false);
    }
  }, [note, rating, savingFeedback, signedIn, themeId]);

  async function runJobAction(action?: () => Promise<boolean>) {
    if (!action) return;
    setActionBusy(true);
    setActionError("");
    try {
      if (await action()) {
        await onComplete();
        onClose();
      } else setActionError("Could not update the Job Board. Please try again.");
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update the Job Board.");
    } finally {
      setActionBusy(false);
    }
  }

  async function dismissPrompt() {
    await onDismiss();
    onClose();
  }

  async function openJobBoard() {
    await onComplete();
    job.onOpenBoard?.();
    onClose();
  }

  async function finishPromptAction() {
    await onComplete();
    onClose();
  }

  return (
    <Dialog open={open} onClose={() => void dismissPrompt()} className="relative z-[90]">
      <div className="fixed inset-0 bg-[#0b1220]/30" aria-hidden="true" />
      <div className="fixed inset-0 flex items-end justify-center p-3 sm:items-center sm:p-5">
        <DialogPanel className="relative max-h-[calc(100dvh-24px)] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-[#d5e3dc] bg-white p-5 text-[#17231e] shadow-[0_24px_80px_-28px_rgba(16,32,43,0.48)] sm:p-6">
          <style>{`
            @keyframes resume-export-confetti {
              0% { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg); }
              100% { opacity: 0; transform: translate3d(var(--confetti-x), 130px, 0) rotate(520deg); }
            }
            @media (prefers-reduced-motion: reduce) {
              .resume-export-confetti { display: none !important; }
            }
          `}</style>
          <div
            className="resume-export-confetti pointer-events-none absolute inset-x-4 top-0 h-36 overflow-hidden"
            aria-hidden="true"
          >
            {Array.from({ length: 14 }, (_, index) => (
              <span
                key={index}
                className="absolute top-1 size-2 rounded-[2px]"
                style={
                  {
                    left: `${5 + ((index * 37) % 90)}%`,
                    backgroundColor: ["#0f8b78", "#2f71e8", "#f2b544", "#ec7389"][index % 4],
                    animation: `resume-export-confetti 1500ms ease-out ${index * 22}ms forwards`,
                    "--confetti-x": `${(index % 2 ? 1 : -1) * (28 + (index % 5) * 12)}px`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => void dismissPrompt()}
            aria-label="Close resume export message"
            className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full text-[#617581] hover:bg-[#f2f6f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
          >
            <X className="size-4" />
          </button>
          <div className="relative pt-1">
            <DialogTitle className="pr-9 text-xl font-semibold tracking-[-0.025em]">
              Resume export
            </DialogTitle>
            <p className="mt-3 text-sm leading-6 text-[#526077]">
              {job.kind === "no_job"
                ? "Track your applications so you know when to follow up."
                : job.kind === "not_on_board"
                  ? `Applying to ${job.company?.trim() || "this role"}? Track it so you know when to follow up.`
                  : job.currentStatus && job.currentStatus !== "saved"
                    ? `This job is already marked ${job.currentStatus}.`
                    : "Did you apply?"}
            </p>

            {job.kind === "no_job" ? (
              <button
                type="button"
                onClick={() => void openJobBoard()}
                className="mt-4 w-full rounded-xl bg-[#0f5c5c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b4c4c]"
              >
                Open Job Board
              </button>
            ) : job.kind === "not_on_board" ? (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void runJobAction(job.onAddToBoard)}
                className="mt-4 w-full rounded-xl bg-[#0f5c5c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b4c4c] disabled:opacity-60"
              >
                {actionBusy ? "Adding…" : "Add to Job Board"}
              </button>
            ) : job.currentStatus && job.currentStatus !== "saved" ? null : (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void runJobAction(job.onMarkApplied)}
                className="mt-4 w-full rounded-xl bg-[#0f5c5c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0b4c4c] disabled:opacity-60"
              >
                {actionBusy ? "Updating…" : "Yes, mark as Applied"}
              </button>
            )}
            {job.kind === "on_board" ? (
              <button
                type="button"
                onClick={() =>
                  job.currentStatus && job.currentStatus !== "saved"
                    ? void finishPromptAction()
                    : void dismissPrompt()
                }
                className="mt-2 w-full rounded-xl border border-[#c9d8d2] px-4 py-2.5 text-sm font-medium text-[#344b56] hover:bg-[#f6f9f7]"
              >
                {job.currentStatus && job.currentStatus !== "saved" ? "Done" : "Not yet"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void dismissPrompt()}
                className="mt-2 w-full rounded-xl border border-[#c9d8d2] px-4 py-2.5 text-sm font-medium text-[#344b56] hover:bg-[#f6f9f7]"
              >
                Not now
              </button>
            )}
            {actionError ? (
              <p role="alert" className="mt-2 text-xs text-rose-700">
                {actionError}
              </p>
            ) : null}

            <div className="mt-4 border-t border-[#e4ebe7] pt-3">
              <p className="flex flex-wrap items-center gap-2 text-xs text-[#526077]">
                <span>Did the print preview look right?</span>
                <button
                  type="button"
                  aria-label="Yes, the print preview looked right"
                  aria-pressed={rating === "up"}
                  disabled={savingFeedback}
                  onClick={() => {
                    setRating("up");
                    setNote("");
                    setFeedbackSaved(false);
                    setFeedbackError("");
                    void (async () => {
                      if (!signedIn) {
                        const saved = saveGuestResumePdfFeedback(window.localStorage, {
                          rating: "up",
                          note: "",
                          theme: themeId || "custom",
                          browser: navigator.userAgent.slice(0, 500),
                          submittedAt: new Date().toISOString(),
                        });
                        setFeedbackSaved(saved);
                        if (!saved) setFeedbackError("Could not save feedback in this browser.");
                        return;
                      }
                      setSavingFeedback(true);
                      setFeedbackError("");
                      try {
                        const response = await fetch("/api/resume-pdf/first-export", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "feedback",
                            rating: "up",
                            note: "",
                            theme: themeId || "custom",
                            browser: navigator.userAgent.slice(0, 500),
                          }),
                        });
                        const body = (await response.json()) as { error?: string };
                        if (!response.ok) throw new Error(body.error ?? "Could not save feedback.");
                        setFeedbackSaved(true);
                      } catch (cause) {
                        setFeedbackError(
                          cause instanceof Error ? cause.message : "Could not save feedback.",
                        );
                      } finally {
                        setSavingFeedback(false);
                      }
                    })();
                  }}
                  className={`rounded-full border px-2 py-1 text-base leading-none ${rating === "up" ? "border-[#14794b] bg-[#edf8f1]" : "border-[#d5e0db] bg-white"}`}
                >
                  👍
                </button>
                <button
                  type="button"
                  aria-label="No, the print preview did not look right"
                  aria-pressed={rating === "down"}
                  disabled={savingFeedback}
                  onClick={() => {
                    setRating("down");
                    setFeedbackSaved(false);
                    setFeedbackError("");
                  }}
                  className={`rounded-full border px-2 py-1 text-base leading-none ${rating === "down" ? "border-[#a4513b] bg-[#fbefeb]" : "border-[#d5e0db] bg-white"}`}
                >
                  👎
                </button>
              </p>
              {rating === "down" ? (
                <div className="mt-2 space-y-2">
                  <label className="block text-xs text-[#526077]">
                    What looked off? (optional)
                    <textarea
                      value={note}
                      maxLength={500}
                      placeholder="For example, spacing or page breaks"
                      onChange={(event) => setNote(event.target.value)}
                      rows={2}
                      className="mt-1 w-full resize-y rounded-lg border border-[#c9d8d2] px-3 py-2 text-sm text-[#17231e] outline-none focus:border-[#0f5c5c]"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={savingFeedback || feedbackSaved}
                    onClick={() => void saveFeedback()}
                    className="rounded-lg border border-[#b9ccc7] px-3 py-1.5 text-xs font-semibold text-[#0f5c5c] disabled:opacity-50"
                  >
                    {savingFeedback
                      ? "Saving…"
                      : feedbackSaved
                        ? "Feedback saved"
                        : "Send feedback"}
                  </button>
                </div>
              ) : null}
              {feedbackSaved ? (
                <p className="mt-2 text-xs text-[#14794b]">Thanks for the feedback.</p>
              ) : null}
              {feedbackError ? (
                <p role="alert" className="mt-2 text-xs text-rose-700">
                  {feedbackError}
                </p>
              ) : null}
            </div>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
