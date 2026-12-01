"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Button from "@/components/Button";

type Message = { role: "user" | "assistant"; content: string };
type DiffLine = { type: "same" | "add" | "del"; line: string };
type Proposal = {
  csv: string;
  diff: { lines: DiffLine[]; added: number; removed: number };
};
type ChatResponse = {
  reply: string;
  changes: string[];
  proposal: Proposal | null;
  proposalRejected?: string;
  creditsLeft?: number;
};

const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 4000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isProposal(value: unknown): value is Proposal | null {
  if (value === null) return true;
  if (!isRecord(value) || typeof value.csv !== "string" || !isRecord(value.diff)) return false;
  return (
    typeof value.diff.added === "number" &&
    typeof value.diff.removed === "number" &&
    Array.isArray(value.diff.lines) &&
    value.diff.lines.every(
      (line) =>
        isRecord(line) &&
        (line.type === "same" || line.type === "add" || line.type === "del") &&
        typeof line.line === "string",
    )
  );
}

function errorMessage(value: unknown): string | null {
  if (!isRecord(value) || !isRecord(value.error)) return null;
  return typeof value.error.message === "string" ? value.error.message : null;
}

function isChatResponse(value: unknown): value is ChatResponse {
  return (
    isRecord(value) &&
    typeof value.reply === "string" &&
    Array.isArray(value.changes) &&
    value.changes.every((change) => typeof change === "string") &&
    isProposal(value.proposal)
  );
}

function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path d="M10 1.5 12.2 7.8 18.5 10l-6.3 2.2L10 18.5l-2.2-6.3L1.5 10l6.3-2.2L10 1.5Z" />
    </svg>
  );
}

export default function AIChatPanel({
  csv,
  projectName,
  signInHref,
  ensureProjectId,
  onProposalChange,
}: {
  csv: string;
  projectName: string;
  signInHref: string;
  ensureProjectId: () => Promise<string | null>;
  onProposalChange: (csv: string | null) => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState("");
  const [pendingMessage, setPendingMessage] = useState("");
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [proposalSourceCsv, setProposalSourceCsv] = useState<string | null>(null);
  const [proposalWarning, setProposalWarning] = useState("");
  const [error, setError] = useState("");
  const [requiresSignIn, setRequiresSignIn] = useState(false);
  const [jobTextMode, setJobTextMode] = useState(false);
  const [jobUrl, setJobUrl] = useState("");
  const [jobText, setJobText] = useState("");
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [creditsLeft, setCreditsLeft] = useState<number | null>(null);
  const [savedVersionName, setSavedVersionName] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);
  const sourceCsvRef = useRef(csv);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages, pendingMessage, loading]);

  useEffect(() => {
    sourceCsvRef.current = csv;
  }, [csv]);

  useEffect(() => {
    if (proposal && proposalSourceCsv !== csv) onProposalChange(null);
  }, [csv, onProposalChange, proposal, proposalSourceCsv]);

  async function sendMessage(override?: string) {
    const text = (override ?? message).trim();
    if (!text || loading || messages.length >= MAX_MESSAGES) return;

    const requestMessages = [...messages, { role: "user" as const, content: text }];
    const sourceCsv = csv;
    setPendingMessage(text);
    setLoading(true);
    setError("");
    setProposalWarning("");
    setRequiresSignIn(false);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csv: sourceCsv,
          messages: requestMessages,
          ...(jobTextMode
            ? jobText.trim()
              ? { jobText: jobText.trim() }
              : {}
            : jobUrl.trim()
              ? { jobUrl: jobUrl.trim() }
              : {}),
        }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 401) setRequiresSignIn(true);
        throw new Error(errorMessage(result) ?? `Chat request failed (${response.status}).`);
      }
      if (!isChatResponse(result)) throw new Error("The chat response was incomplete. Try again.");
      if (sourceCsvRef.current !== sourceCsv)
        throw new Error(
          "The resume changed while AI was responding. Ask again for an up-to-date proposal.",
        );

      setMessages([...requestMessages, { role: "assistant", content: result.reply }]);
      setMessage((current) => (current === text ? "" : current));
      setProposal(result.proposal);
      setProposalSourceCsv(result.proposal ? sourceCsv : null);
      setProposalWarning(result.proposalRejected ?? "");
      setSavedVersionName("");
      setCreditsLeft(typeof result.creditsLeft === "number" ? result.creditsLeft : null);
      onProposalChange(result.proposal?.csv ?? null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The chat request failed.");
    } finally {
      setPendingMessage("");
      setLoading(false);
    }
  }

  async function saveProposal() {
    if (!proposal || applying || proposalSourceCsv !== csv || savedVersionName) return;

    setApplying(true);
    setError("");
    setRequiresSignIn(false);
    try {
      const projectId = await ensureProjectId();
      if (!projectId) {
        setRequiresSignIn(true);
        throw new Error("Sign in and save this resume before creating a new version.");
      }

      const response = await fetch("/api/ai/chat/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId, csv: proposal.csv }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 401) setRequiresSignIn(true);
        throw new Error(
          errorMessage(result) ?? `Could not save the proposal (${response.status}).`,
        );
      }

      const version =
        isRecord(result) && isRecord(result.version) && typeof result.version.name === "string"
          ? result.version.name
          : "AI revision";
      setSavedVersionName(version);
    } catch (applyError) {
      setError(applyError instanceof Error ? applyError.message : "Could not save the proposal.");
    } finally {
      setApplying(false);
    }
  }

  function startNewChat() {
    setMessages([]);
    setMessage("");
    setPendingMessage("");
    setProposal(null);
    setProposalSourceCsv(null);
    setProposalWarning("");
    setError("");
    setRequiresSignIn(false);
    setSavedVersionName("");
    onProposalChange(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  const conversationFull = messages.length >= MAX_MESSAGES;
  const proposalIsCurrent = proposal !== null && proposalSourceCsv === csv;

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[12px] border border-line bg-surface">
      <header className="shrink-0 border-b border-line px-[20px] py-[16px]">
        <div className="flex items-start justify-between gap-[12px]">
          <div className="flex min-w-0 items-start gap-[12px]">
            <span className="mt-[2px] flex size-[36px] shrink-0 items-center justify-center rounded-[10px] bg-[#e6f9fc] text-[#0085a3]">
              <Sparkle className="size-[18px]" />
            </span>
            <div className="min-w-0">
              <h1 className="text-[20px] font-semibold leading-tight text-ink">
                Your next role starts here.
              </h1>
              <p className="mt-[5px] text-[13px] leading-5 text-ink3">
                Ask for resume feedback or tailor it to a job. Your original stays safe.
              </p>
            </div>
          </div>
          {creditsLeft !== null && (
            <span className="shrink-0 rounded-[8px] border border-line bg-sunken px-[10px] py-[7px] text-[12px] font-medium text-ink3">
              {creditsLeft} {creditsLeft === 1 ? "credit" : "credits"} left
            </span>
          )}
        </div>

        <div className="mt-[16px] rounded-[9px] border border-line bg-sunken px-[12px] py-[10px]">
          <div className="flex items-center gap-[10px]">
            <span className="flex size-[28px] shrink-0 items-center justify-center rounded-[7px] bg-surface text-[14px] text-[#47776d]">
              ▤
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-ink">{projectName}</p>
              <p className="mt-[2px] text-[11px] leading-4 text-ink3">
                Using the resume in your editor. The original won’t be replaced.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-[14px]">
          <div className="mb-[6px] flex items-center justify-between gap-[8px]">
            <label htmlFor="ai-job-context" className="text-[12px] font-semibold text-ink">
              Target job <span className="font-normal text-ink3">· optional</span>
            </label>
            <button
              type="button"
              onClick={() => setJobTextMode((current) => !current)}
              className="cursor-pointer text-[11px] font-medium text-[#007d9b] hover:underline focus-visible:outline-2 focus-visible:outline-[#0098c4]"
            >
              {jobTextMode ? "Use a job link instead" : "Paste job description instead"}
            </button>
          </div>
          {jobTextMode ? (
            <textarea
              id="ai-job-context"
              value={jobText}
              onChange={(event) => setJobText(event.target.value)}
              maxLength={20000}
              rows={2}
              placeholder="Paste the job description"
              className="w-full resize-y rounded-[8px] border border-line bg-surface px-[12px] py-[9px] text-[12px] leading-5 text-ink outline-none placeholder:text-ink3 focus:border-[#00a9c5] focus:ring-2 focus:ring-[#00d2ff]/20"
            />
          ) : (
            <input
              id="ai-job-context"
              type="url"
              value={jobUrl}
              onChange={(event) => setJobUrl(event.target.value)}
              maxLength={2048}
              placeholder="Paste the job posting URL"
              className="h-[40px] w-full rounded-[8px] border border-line bg-surface px-[12px] text-[12px] text-ink outline-none placeholder:text-ink3 focus:border-[#00a9c5] focus:ring-2 focus:ring-[#00d2ff]/20"
            />
          )}
        </div>
      </header>

      <div
        aria-live="polite"
        aria-relevant="additions text"
        className="min-h-0 flex-1 overflow-y-auto px-[20px] py-[16px]"
      >
        {messages.length === 0 && !pendingMessage ? (
          <div className="flex min-h-full flex-col justify-center">
            <p className="text-[14px] font-semibold text-ink">What would you like to improve?</p>
            <p className="mt-[4px] text-[12px] leading-5 text-ink3">
              Every change is reviewed before you save a separate version.
            </p>
            <div className="mt-[14px] flex flex-wrap gap-[8px]">
              {["Tailor my resume to this job", "Make my summary shorter"].map((prompt) => (
                <button
                  type="button"
                  key={prompt}
                  onClick={() => void sendMessage(prompt)}
                  disabled={loading}
                  className="cursor-pointer rounded-[8px] border border-line bg-white px-[10px] py-[8px] text-left text-[12px] font-medium text-ink transition-colors hover:border-[#9ddce8] hover:bg-[#f1fbfd] disabled:cursor-default disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-[16px]">
            {messages.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[92%] whitespace-pre-wrap rounded-[10px] px-[12px] py-[10px] text-[13px] leading-5 ${
                    item.role === "user"
                      ? "bg-[#e6f9fc] text-ink"
                      : "border border-line bg-white text-ink"
                  }`}
                >
                  {item.content}
                </div>
              </div>
            ))}
            {pendingMessage && (
              <div className="flex justify-end">
                <div className="max-w-[92%] whitespace-pre-wrap rounded-[10px] bg-[#e6f9fc] px-[12px] py-[10px] text-[13px] leading-5 text-ink">
                  {pendingMessage}
                </div>
              </div>
            )}
            {loading && (
              <div className="flex items-center gap-[8px] text-[12px] text-ink3">
                <Sparkle className="size-[14px] animate-pulse text-[#0085a3]" />
                Working on your resume…
              </div>
            )}
            <div ref={chatEndRef} />
          </div>
        )}

        {proposalIsCurrent && proposal && (
          <section className="mt-[16px] rounded-[10px] border border-[#c9e6df] bg-[#f7fcfa] p-[14px]">
            <div className="flex items-start justify-between gap-[10px]">
              <div>
                <h2 className="text-[14px] font-semibold text-ink">
                  Your revised version is ready.
                </h2>
                <p className="mt-[3px] text-[11px] text-ink3">
                  {proposal.diff.added} changed or added · {proposal.diff.removed} removed ·
                  original preserved
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#e5f5f0] px-[9px] py-[5px] text-[10px] font-semibold uppercase tracking-wide text-[#397365]">
                Proposal
              </span>
            </div>

            {proposal.diff.lines.length > 0 && (
              <details className="mt-[12px] rounded-[8px] border border-line bg-white">
                <summary className="cursor-pointer px-[10px] py-[8px] text-[11px] font-semibold text-ink3">
                  Review row-level changes
                </summary>
                <div className="max-h-[140px] overflow-auto border-t border-line p-[8px] font-mono text-[10px] leading-4">
                  {proposal.diff.lines.slice(0, 12).map((line, index) => (
                    <p
                      key={`${line.type}-${index}`}
                      className={
                        line.type === "add"
                          ? "whitespace-pre-wrap text-emerald-800"
                          : line.type === "del"
                            ? "whitespace-pre-wrap text-red-700"
                            : "whitespace-pre-wrap text-ink3"
                      }
                    >
                      {line.type === "add" ? "+ " : line.type === "del" ? "− " : "  "}
                      {line.line}
                    </p>
                  ))}
                  {proposal.diff.lines.length > 12 && (
                    <p className="mt-[4px] text-ink3">Showing the first 12 changed rows.</p>
                  )}
                </div>
              </details>
            )}

            {savedVersionName ? (
              <p role="status" className="mt-[12px] text-[12px] font-medium text-[#397365]">
                Saved as “{savedVersionName}”. Your original is unchanged.
              </p>
            ) : (
              <Button
                variant="primary"
                className="mt-[12px] h-[38px] w-full text-[12px]"
                onClick={() => void saveProposal()}
                disabled={applying || proposalSourceCsv !== csv}
              >
                {applying ? "Saving new version…" : "Save as new version"}
              </Button>
            )}
          </section>
        )}

        {proposal && !proposalIsCurrent && (
          <p
            role="status"
            className="mt-[12px] rounded-[8px] bg-amber-50 px-[12px] py-[9px] text-[12px] text-amber-900"
          >
            The resume changed after this proposal. Ask for a fresh revision before saving it.
          </p>
        )}
        {proposalWarning && (
          <p
            role="status"
            className="mt-[12px] rounded-[8px] bg-amber-50 px-[12px] py-[9px] text-[12px] text-amber-900"
          >
            The resume proposal could not be validated: {proposalWarning}
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="mt-[12px] rounded-[8px] border border-red-200 bg-red-50 px-[12px] py-[10px] text-[12px] leading-5 text-red-800"
          >
            {error}{" "}
            {requiresSignIn && (
              <Link href={signInHref} className="font-semibold underline">
                Sign in
              </Link>
            )}
          </div>
        )}
      </div>

      <form onSubmit={submit} className="shrink-0 border-t border-line bg-white p-[12px]">
        <label htmlFor="ai-chat-message" className="sr-only">
          Ask AI to revise or discuss your resume
        </label>
        <div className="flex items-end gap-[8px] rounded-[9px] border border-line bg-surface p-[6px] focus-within:border-[#00a9c5] focus-within:ring-2 focus-within:ring-[#00d2ff]/20">
          <textarea
            id="ai-chat-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            maxLength={MAX_MESSAGE_CHARS}
            rows={2}
            placeholder="Ask for a change, e.g. “Make the summary shorter”"
            className="max-h-[120px] min-h-[44px] min-w-0 flex-1 resize-y bg-transparent px-[8px] py-[7px] text-[12px] leading-5 text-ink outline-none placeholder:text-ink3"
            disabled={loading || conversationFull}
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={loading || conversationFull || !message.trim()}
            className="flex size-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[8px] bg-[#00c5e5] text-[#102b35] transition-colors hover:bg-[#00b8d7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0098c4] disabled:cursor-default disabled:opacity-45"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-[18px]">
              <path
                d="M10 15.5V4.5m0 0L5.5 9m4.5-4.5L14.5 9"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        <div className="mt-[6px] flex items-center justify-between gap-[8px] text-[10px] text-ink3">
          <span>
            {conversationFull
              ? "Start a new chat to continue."
              : "Enter to send · Shift + Enter for a new line"}
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={startNewChat}
              disabled={loading || applying}
              className="cursor-pointer font-medium text-[#007d9b] hover:underline disabled:cursor-default disabled:opacity-50"
            >
              New chat
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
