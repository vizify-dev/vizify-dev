"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, CircleHelp, LoaderCircle, Send, X } from "lucide-react";
import TruMascot from "@/components/TruMascot";
import { parseCsv } from "@/lib/csv-parser";
import { MAX_MESSAGES } from "@/lib/ai/tailor/chat";
import type { ChatMessage } from "@/lib/ai/tailor/llm";

type Requirement = { skill: string; status: string; evidence: string };
export type ChatProposal = {
  csv: string;
  diff: { lines: Array<{ type: "same" | "add" | "del"; line: string }> };
};
type ChatResponse = {
  reply?: string;
  proposal?: ChatProposal | null;
  evidenceVerified?: boolean;
  evidence?: Array<{
    change: string;
    postingQuote: string;
    resumeEvidence: string;
    verified: boolean;
  }>;
  proposalRejected?: string;
  creditsLeft?: number;
  balance?: number;
  sessionId?: string;
  messagesRemaining?: number;
  code?: string;
  error?: string;
};

function formatDiffLine(line: string) {
  try {
    return parseCsv(line)[0]?.slice(1).filter(Boolean).join(" · ") || line;
  } catch {
    return line;
  }
}

export default function AskTruDrawer({
  open,
  onClose,
  csv,
  role,
  jobText,
  requirements,
  pinnedLine,
  initialGap,
  onAccept,
  onVerifiedProposal,
  initialSessionId,
  ownApiKey,
  onBalanceChange,
  onNoCredits,
}: {
  open: boolean;
  onClose: () => void;
  csv: string;
  role: string;
  jobText: string;
  requirements: Requirement[];
  pinnedLine?: string;
  initialGap?: {
    id: number;
    skill: string;
    level: "Yes" | "A little" | "No";
    description: string;
  } | null;
  onAccept: (csv: string) => void;
  onVerifiedProposal?: (proposal: ChatProposal, reply: string) => void;
  initialSessionId?: string;
  ownApiKey?: string;
  onBalanceChange?: (balance: number) => void;
  onNoCredits?: () => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeRequirement, setActiveRequirement] = useState("");
  const [answerLevel, setAnswerLevel] = useState<"Yes" | "A little" | "No" | "">("");
  const [answerText, setAnswerText] = useState("");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<{
    proposal: ChatProposal;
    reply: string;
    evidence: ChatResponse["evidence"];
  } | null>(null);
  const [creditsLeft, setCreditsLeft] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState(initialSessionId ?? "");
  const [messagesRemaining, setMessagesRemaining] = useState(10);
  const [confirmExtra, setConfirmExtra] = useState(false);
  const requestKey = useRef("");
  const [accepted, setAccepted] = useState(false);
  const [focusedProof, setFocusedProof] = useState("");
  const [cannotAdd, setCannotAdd] = useState(false);
  const processedGapId = useRef<number | null>(null);
  const missing = useMemo(
    () => requirements.filter((item) => item.status === "missing").slice(0, 3),
    [requirements],
  );

  useEffect(() => {
    if (!open || !initialSessionId) return;
    void fetch(`/api/ai/chat?sessionId=${encodeURIComponent(initialSessionId)}`)
      .then(async (response) =>
        response.ok
          ? ((await response.json()) as { balance?: number; messagesRemaining?: number })
          : null,
      )
      .then((data) => {
        if (!data) return;
        if (typeof data.messagesRemaining === "number")
          setMessagesRemaining(data.messagesRemaining);
        if (typeof data.balance === "number") setCreditsLeft(data.balance);
        if (data.messagesRemaining === 0 && data.balance === 0 && !ownApiKey) onNoCredits?.();
        else if (data.messagesRemaining === 0 && (data.balance ?? 0) > 0 && !ownApiKey)
          setConfirmExtra(true);
      })
      .catch(() => undefined);
  }, [initialSessionId, onNoCredits, open, ownApiKey]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  const sendMessage = useCallback(
    async (content: string, trustedEvidence: string[] = [], reuseLast = false) => {
      const text = content.trim();
      if (!text || busy) return;
      const last = messages.at(-1);
      const nextMessages: ChatMessage[] =
        reuseLast && last?.role === "user" && last.content === text
          ? messages
          : [...messages, { role: "user", content: text }];
      setMessages(nextMessages);
      setDraft("");
      setError("");
      setBusy(true);
      try {
        if (!requestKey.current) requestKey.current = crypto.randomUUID();
        const response = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            csv,
            messages: nextMessages.length > MAX_MESSAGES ? nextMessages.slice(-19) : nextMessages,
            jobText,
            title: role,
            trustedEvidence,
            ...(sessionId ? { sessionId } : {}),
            idempotencyKey: requestKey.current,
            confirmExtraCredit: confirmExtra,
            ...(ownApiKey ? { apiKey: ownApiKey } : {}),
          }),
        });
        const body = (await response.json()) as ChatResponse;
        if (body.code === "NEED_MESSAGE_CREDIT") {
          setConfirmExtra(true);
          setError("You used the 10 included messages. Use 1 credit for 10 more messages?");
          return;
        }
        if (response.status === 402 && body.code === "NO_CREDITS") {
          requestKey.current = "";
          onNoCredits?.();
          return;
        }
        if (response.status === 409 && body.code === "SESSION_UNAVAILABLE") {
          requestKey.current = "";
          setSessionId("");
          try {
            window.sessionStorage.removeItem("vizify:tailor:session");
          } catch {
            /* optional */
          }
          setMessages(messages);
          setDraft(text);
          setError("This saved chat session has expired. Send again to start a new one.");
          return;
        }
        if (!response.ok) requestKey.current = "";
        if (!response.ok)
          throw new Error(body.error ?? "Tru couldn’t answer right now. Try again.");
        requestKey.current = "";
        setConfirmExtra(false);
        if (body.sessionId) {
          setSessionId(body.sessionId);
          try {
            window.sessionStorage.setItem("vizify:tailor:session", body.sessionId);
          } catch {
            /* optional */
          }
        }
        if (typeof body.messagesRemaining === "number")
          setMessagesRemaining(body.messagesRemaining);
        if (typeof body.balance === "number") {
          setCreditsLeft(body.balance);
          onBalanceChange?.(body.balance);
        }
        if (body.messagesRemaining === 0 && !ownApiKey) {
          if ((body.balance ?? 0) > 0) setConfirmExtra(true);
          else onNoCredits?.();
        }
        const reply =
          body.reply?.trim() ||
          "I couldn’t verify a resume change from that request. Tell me more about the experience you want to describe.";
        setMessages([...nextMessages, { role: "assistant", content: reply }]);
        setCannotAdd(Boolean(body.proposalRejected || (body.proposal && !body.evidenceVerified)));
        if (body.proposal && body.evidenceVerified) {
          if (onVerifiedProposal) onVerifiedProposal(body.proposal, reply);
          else setPending({ proposal: body.proposal, reply, evidence: body.evidence });
        } else if (body.proposal) {
          setPending(null);
          setError(
            "I couldn’t verify the evidence for that edit, so it won’t be added. Try describing the experience you actually have.",
          );
        } else if (body.proposalRejected) {
          setError(
            "I can’t add a claim without evidence. I suggested a truthful alternative in my reply.",
          );
        } else {
          setPending(null);
        }
      } catch (cause) {
        setMessages(messages);
        setDraft(text);
        setError(
          cause instanceof Error ? cause.message : "Tru couldn’t answer right now. Try again.",
        );
      } finally {
        setBusy(false);
      }
    },
    [
      busy,
      confirmExtra,
      csv,
      jobText,
      messages,
      onBalanceChange,
      onNoCredits,
      onVerifiedProposal,
      ownApiKey,
      role,
      sessionId,
    ],
  );

  useEffect(() => {
    if (!open) {
      processedGapId.current = null;
      return;
    }
    if (!initialGap || processedGapId.current === initialGap.id) return;
    processedGapId.current = initialGap.id;
    const timer = window.setTimeout(() => {
      setActiveRequirement(initialGap.skill);
      setAnswerLevel(initialGap.level);
      setAnswerText(initialGap.description);
      if (initialGap.level === "No") {
        void sendMessage(
          `For the missing requirement “${initialGap.skill}”, I do not have experience with it. Please explain the gap and suggest a truthful alternative without adding it to my resume.`,
        );
        return;
      }
      const evidence = initialGap.description.trim();
      void sendMessage(
        `For the missing requirement “${initialGap.skill}”, my experience level is “${initialGap.level}”. Here is what I have actually done: ${evidence}. Draft a resume bullet using only these details and existing resume facts.`,
        [`Requirement: ${initialGap.skill}. User-provided experience: ${evidence}`],
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialGap, open, sendMessage]);

  function answerGap() {
    if (!activeRequirement || !answerLevel) return;
    if (answerLevel === "No") {
      void sendMessage(
        `For the missing requirement “${activeRequirement}”, I do not have experience with it. Please explain the gap and suggest a truthful alternative without adding it to my resume.`,
      );
      setAnswerLevel("");
      setActiveRequirement("");
      return;
    }
    if (answerText.trim().length < 5) return;
    const evidence = answerText.trim();
    void sendMessage(
      `For the missing requirement “${activeRequirement}”, my experience level is “${answerLevel}”. Here is what I have actually done: ${evidence}. Draft a resume bullet using only these details and existing resume facts.`,
      [`Requirement: ${activeRequirement}. User-provided experience: ${evidence}`],
    );
    setAnswerLevel("");
    setAnswerText("");
    setActiveRequirement("");
  }

  function acceptProposal() {
    if (!pending) return;
    setAccepted(true);
    onAccept(pending.proposal.csv);
    setPending(null);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-[#0b1220]/35 sm:justify-end"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="ask-tru-title"
        className="flex max-h-[92vh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:h-full sm:max-h-none sm:rounded-none"
      >
        <header className="flex items-center justify-between border-b border-[#e1e8e5] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <TruMascot className="h-11 w-10 shrink-0" pose={busy ? "thinking" : "asking"} />
            <div className="min-w-0">
              <h2 id="ask-tru-title" className="text-lg font-semibold text-[#0b1220]">
                Ask Tru
              </h2>
              <p className="text-xs text-[#526077]">
                Evidence-led help for {role || "your resume"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask Tru"
            className="grid size-9 shrink-0 place-items-center rounded-full text-[#526077] hover:bg-[#f1f5f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#277083]"
          >
            <X className="size-5" />
          </button>
        </header>

        <div className="flex items-center justify-between border-b border-[#edf1ef] px-5 py-2.5">
          <span className="text-[13px] font-medium text-[#344b56]">No invented facts</span>
          <span className="text-xs text-[#617581]">
            {ownApiKey
              ? "Your API key · no credits used"
              : `${messagesRemaining} of 10 messages left`}
            {creditsLeft === null ? "" : ` · ${creditsLeft} credits`}
          </span>
        </div>

        {pinnedLine || focusedProof ? (
          <aside
            className="mx-5 mt-4 rounded-xl border-l-2 border-[#277083] bg-[#f3f7f5] px-3.5 py-3"
            aria-label="Pinned source line"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#277083]">
              {focusedProof ? "Selected proof" : "Pinned resume line"}
            </p>
            <p className="mt-1 line-clamp-3 text-sm leading-5 text-[#344b56]">
              {focusedProof || pinnedLine}
            </p>
          </aside>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {accepted ? (
            <div className="flex items-start gap-3 rounded-2xl bg-[#f1f8f3] p-4">
              <TruMascot className="h-12 w-11 shrink-0" pose="success" />
              <div>
                <p className="font-semibold text-[#145c3a]">Change accepted</p>
                <p className="mt-1 text-sm leading-5 text-[#435b4c]">
                  The verified proposal is ready for your final review.
                </p>
              </div>
            </div>
          ) : null}

          {messages.length === 0 && !accepted ? (
            <>
              {missing.length ? (
                <div>
                  <div className="space-y-2">
                    {missing.map((item) => (
                      <button
                        key={item.skill}
                        type="button"
                        onClick={() => {
                          setActiveRequirement(item.skill);
                          setAnswerLevel("");
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#f5f8f6] px-4 py-3 text-left text-sm font-medium text-[#263b45] hover:bg-[#eaf2ee] focus-visible:outline-2 focus-visible:outline-[#277083]"
                      >
                        <span className="min-w-0">{item.skill}</span>
                        <CircleHelp className="size-4 shrink-0 text-[#277083]" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#f5f8f6] p-4 text-sm leading-6 text-[#526077]">
                  Select a resume line to ask about it.
                </div>
              )}
              {activeRequirement ? (
                <section className="mt-4 rounded-2xl border border-[#dce7e1] p-4">
                  <p className="text-sm font-semibold text-[#0b1220]">
                    Have you used {activeRequirement}?
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(["Yes", "A little", "No"] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setAnswerLevel(level)}
                        className={`rounded-full border px-3.5 py-2 text-sm font-medium ${answerLevel === level ? "border-[#277083] bg-[#eaf3f0] text-[#194f5b]" : "border-[#d3dfdc] text-[#526077]"}`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                  {answerLevel && answerLevel !== "No" ? (
                    <>
                      <label
                        htmlFor="tru-gap-answer"
                        className="mt-4 block text-xs font-semibold text-[#344b56]"
                      >
                        What did you do? Add a concrete example.
                      </label>
                      <textarea
                        id="tru-gap-answer"
                        value={answerText}
                        onChange={(event) => setAnswerText(event.target.value)}
                        rows={3}
                        maxLength={1200}
                        className="mt-2 w-full resize-y rounded-xl border border-[#cbd8d2] p-3 text-sm leading-5 outline-none focus:border-[#277083]"
                        placeholder="Describe your own experience in your words"
                      />
                    </>
                  ) : null}
                  <button
                    type="button"
                    disabled={
                      !answerLevel || (answerLevel !== "No" && answerText.trim().length < 5) || busy
                    }
                    onClick={answerGap}
                    className="mt-3 rounded-full bg-[#0b1220] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-45"
                  >
                    Continue
                  </button>
                </section>
              ) : null}
            </>
          ) : null}

          {messages.map((message, index) => (
            <article
              key={`${message.role}-${index}`}
              className="mb-3 rounded-2xl border border-[#e7ece9] bg-white p-3.5"
            >
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#60727a]">
                {message.role === "assistant" ? "Tru" : "You"}
              </p>
              <p className="whitespace-pre-wrap text-sm leading-6 text-[#263b45]">
                {message.content}
              </p>
            </article>
          ))}

          {pending ? (
            <article className="mt-4 rounded-2xl border border-[#dce7e1] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <Check className="size-4 text-emerald-700" />
                <h3 className="text-sm font-semibold text-[#0b1220]">Pending resume edit</h3>
              </div>
              <p className="mt-2 text-sm leading-5 text-[#526077]">{pending.reply}</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {(["del", "add"] as const).map((type) => {
                  const lines = pending.proposal.diff.lines
                    .filter((line) => line.type === type)
                    .slice(0, 3);
                  return (
                    <div
                      key={type}
                      className={`rounded-xl p-3 ${type === "del" ? "bg-rose-50" : "bg-emerald-50"}`}
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#526077]">
                        {type === "del" ? "Before" : "After"}
                      </p>
                      {lines.length ? (
                        lines.map((line, index) => (
                          <p
                            key={`${line.line}-${index}`}
                            className={`mt-1 text-xs leading-5 ${type === "del" ? "text-rose-900 line-through decoration-rose-500" : "text-emerald-900"}`}
                          >
                            {formatDiffLine(line.line)}
                          </p>
                        ))
                      ) : (
                        <p className="mt-1 text-xs text-[#617581]">No text</p>
                      )}
                    </div>
                  );
                })}
              </div>
              {pending.evidence?.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {pending.evidence.slice(0, 2).flatMap((item, index) => [
                    <button
                      key={`jd-${index}`}
                      type="button"
                      onClick={() => setFocusedProof(item.postingQuote)}
                      className="rounded-full bg-[#edf4f8] px-2.5 py-1 text-left text-[11px] text-[#35586a]"
                    >
                      JD proof: {item.postingQuote}
                    </button>,
                    <button
                      key={`resume-${index}`}
                      type="button"
                      onClick={() => setFocusedProof(item.resumeEvidence)}
                      className="rounded-full bg-[#f2f5e9] px-2.5 py-1 text-left text-[11px] text-[#4e6033]"
                    >
                      Resume proof: {item.resumeEvidence}
                    </button>,
                  ])}
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={acceptProposal}
                  className="rounded-full bg-[#0b1220] px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => setDraft("Please revise this proposed edit: ")}
                  className="rounded-full border border-[#cbd8d2] px-4 py-2.5 text-xs font-semibold text-[#344b56]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setPending(null)}
                  className="rounded-full border border-[#cbd8d2] px-4 py-2.5 text-xs font-semibold text-[#526077]"
                >
                  Skip
                </button>
              </div>
              {cannotAdd ? (
                <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#fff5f2] p-3 text-xs leading-5 text-[#7c3430]">
                  <TruMascot className="h-8 w-7 shrink-0" pose="cannot-add" />
                  Tru couldn’t verify that claim, so it won’t be added. Try a truthful alternative.
                </div>
              ) : null}
            </article>
          ) : null}

          {busy ? (
            <div
              className="flex items-center gap-3 rounded-2xl bg-[#f4f8f6] p-4"
              aria-live="polite"
            >
              <TruMascot className="h-11 w-10 shrink-0 animate-pulse" pose="thinking" />
              <div>
                <p className="text-sm font-semibold text-[#344b56]">Tru is thinking</p>
                <p className="text-xs text-[#617581]">Checking your resume and the job posting.</p>
              </div>
              <LoaderCircle className="ml-auto size-4 animate-spin text-[#277083]" />
            </div>
          ) : null}
          {error ? (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-sm leading-5 text-rose-800"
            >
              {cannotAdd ? <TruMascot className="h-8 w-7 shrink-0" pose="cannot-add" /> : null}
              <p>{error}</p>
            </div>
          ) : null}
        </div>

        {!accepted ? (
          <footer className="border-t border-[#e1e8e5] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
            <div className="mb-3 flex flex-wrap gap-2">
              {(activeRequirement
                ? [
                    "Why is this missing?",
                    "What proof would count?",
                    "Help me describe my experience",
                  ]
                : [
                    "Why this change?",
                    "Shorten my summary",
                    "What am I missing?",
                    "Draft a cover letter",
                  ]
              ).map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void sendMessage(
                      activeRequirement
                        ? `${prompt} The requirement is ${activeRequirement}.`
                        : prompt,
                    )
                  }
                  className="rounded-full bg-[#f2f6f4] px-3 py-2 text-[11px] font-medium text-[#40565f] hover:bg-[#e5efeb] disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void sendMessage(draft);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="ask-tru-message" className="sr-only">
                Message Tru
              </label>
              <textarea
                id="ask-tru-message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={2}
                maxLength={4000}
                placeholder="Ask about your resume or this job…"
                className="min-h-12 min-w-0 flex-1 resize-none rounded-xl border border-[#cbd8d2] px-3.5 py-3 text-sm outline-none focus:border-[#277083]"
              />
              <button
                type="submit"
                disabled={
                  busy || !draft.trim() || (messagesRemaining === 0 && !confirmExtra && !ownApiKey)
                }
                aria-label="Send message"
                className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#0b1220] text-white disabled:opacity-40"
              >
                <Send className="size-4" />
              </button>
            </form>
            {confirmExtra ? (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#eef6f3] p-3 text-xs text-[#245b6c]">
                <span>Use 1 credit for 10 more messages?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      requestKey.current = "";
                      setConfirmExtra(false);
                      setError("");
                      onClose();
                    }}
                    className="rounded-full border border-[#b9ccc7] px-3 py-1.5"
                  >
                    Not now
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void sendMessage(messages.at(-1)?.content ?? "Continue", [], true)
                    }
                    className="rounded-full bg-[#0f6b68] px-3 py-1.5 font-semibold text-white disabled:opacity-50"
                  >
                    Use 1 credit
                  </button>
                </div>
              </div>
            ) : null}
            <p className="mt-2 text-[11px] text-[#708087]">
              Replies are short. Edits stay pending until you accept them.
            </p>
          </footer>
        ) : null}
      </section>
    </div>
  );
}
