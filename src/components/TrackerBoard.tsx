"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Mail,
  MessageSquareText,
  MoveRight,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { VizifyTopBar } from "@/components/VizifyTopBar";
import { getReplyRateByResumeVersion } from "@/lib/tracker-reply-rate";
import {
  FREE_TRACKED_JOB_LIMIT,
  type TrackedJob,
  type TrackedJobStatus,
} from "@/lib/tracker-types";

type FollowUpFilter = "all" | "due" | "upcoming" | "interviews" | "done";
type DraftMode = "email" | "linkedin" | "thank-you";
type Draft = { mode: DraftMode; subject: string; body: string; loading?: boolean; error?: string };
type TrackerPatch = Partial<
  Pick<
    TrackedJob,
    | "status"
    | "interviewRound"
    | "interviewDate"
    | "rejectionReason"
    | "nextFollowUpDate"
    | "contactName"
    | "notes"
  >
> & { action?: "mark_sent" | "snooze"; snoozeDays?: number };

const COLUMNS: Array<{
  id: TrackedJobStatus;
  label: string;
  description: string;
  color: string;
  bg: string;
}> = [
  {
    id: "saved",
    label: "Saved",
    description: "Roles saved to tailor",
    color: "text-[#426274]",
    bg: "bg-[#eaf2f5]",
  },
  {
    id: "applied",
    label: "Applied",
    description: "Drag here once applied",
    color: "text-[#246273]",
    bg: "bg-[#e5f2f1]",
  },
  {
    id: "interviewing",
    label: "Interview",
    description: "Scheduled interviews",
    color: "text-[#7258a8]",
    bg: "bg-[#f1edfa]",
  },
  {
    id: "offer",
    label: "Offer",
    description: "Final offers",
    color: "text-[#16764b]",
    bg: "bg-[#e8f5ed]",
  },
  {
    id: "rejected",
    label: "Rejected",
    description: "Closed applications",
    color: "text-[#a4513b]",
    bg: "bg-[#fbefeb]",
  },
];
const REJECTION_REASONS = ["No reply", "Skills gap", "Experience", "Unknown"] as const;
const INTERVIEW_ROUNDS = ["HR", "Technical", "Final"] as const;
const FILTERS: Array<{ id: FollowUpFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "due", label: "Due" },
  { id: "upcoming", label: "Upcoming" },
  { id: "interviews", label: "Interviews" },
  { id: "done", label: "Done" },
];

function dateOnly(value: string | null | undefined) {
  if (!value) return null;
  return value.slice(0, 10);
}

function addDays(value: string, count: number) {
  const next = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + count);
  return next.toISOString().slice(0, 10);
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value: string | null | undefined) {
  const date = dateOnly(value);
  if (!date) return "Not set";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

function followUpDate(job: TrackedJob) {
  if (job.nextFollowUpDate) return dateOnly(job.nextFollowUpDate);
  if (job.status === "interviewing" && job.interviewDate) return addDays(job.interviewDate, 1);
  if (job.status === "applied") return addDays(job.appliedOn ?? job.createdAt, 7);
  return null;
}

function followUpState(job: TrackedJob): "due" | "upcoming" | "sent" {
  const date = followUpDate(job);
  if (date && date <= todayUtc()) return "due";
  if (job.followUpSent > 0 && job.lastFollowUpAt && date && date > todayUtc()) return "sent";
  return "upcoming";
}

function isRealUrl(value: string | null) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function weekStartUtc() {
  const today = new Date(`${todayUtc()}T00:00:00Z`);
  const day = (today.getUTCDay() + 6) % 7;
  today.setUTCDate(today.getUTCDate() - day);
  return today.toISOString().slice(0, 10);
}

export default function TrackerBoard({
  initialJobs,
  initialError = "",
  isPro = false,
}: {
  initialJobs: TrackedJob[];
  initialError?: string;
  isPro?: boolean;
}) {
  const router = useRouter();
  const [jobs, setJobs] = useState(initialJobs);
  const [error, setError] = useState(initialError);
  const [activeTab, setActiveTab] = useState<"pipeline" | "followups">("pipeline");
  const [followUpFilter, setFollowUpFilter] = useState<FollowUpFilter>("all");
  const [updating, setUpdating] = useState("");
  const [draggedId, setDraggedId] = useState("");
  const [dropTarget, setDropTarget] = useState<TrackedJobStatus | "">("");
  const [editingInterviewId, setEditingInterviewId] = useState("");
  const [reasonJobId, setReasonJobId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [openDraftId, setOpenDraftId] = useState("");
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [quota, setQuota] = useState<{ totalUsed: number } | null>(null);
  const [skillPlanOpen, setSkillPlanOpen] = useState(false);
  const [feedbackRating, setFeedbackRating] = useState<"up" | "down" | null>(null);
  const [feedbackNote, setFeedbackNote] = useState("");
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [detailsJobId, setDetailsJobId] = useState("");
  const detailsJob = jobs.find((job) => job.id === detailsJobId) ?? null;

  useEffect(() => {
    void fetch("/api/tailor/quota")
      .then(async (response) => {
        const body = (await response.json()) as { totalUsed?: number };
        if (response.ok) setQuota({ totalUsed: body.totalUsed ?? 0 });
      })
      .catch(() => {});
  }, []);

  const activeJobs = jobs.filter((job) => job.status !== "rejected");
  const followUpJobs = jobs.filter(
    (job) => job.status === "applied" || job.status === "interviewing" || job.status === "offer",
  );
  const dueJobs = followUpJobs.filter((job) => followUpState(job) === "due");
  const weeklyApps = jobs.filter((job) => {
    const appliedOn = dateOnly(job.appliedOn);
    return appliedOn !== null && appliedOn >= weekStartUtc() && appliedOn <= todayUtc();
  }).length;
  const rejectedSkill = jobs
    .filter((job) => job.status === "rejected")
    .flatMap((job) => job.missingSkills)
    .find(Boolean);
  const interviewJobs = jobs.filter(
    (job) => job.status === "interviewing" || job.status === "offer",
  );
  const repliesByVersion = useMemo(() => getReplyRateByResumeVersion(jobs), [jobs]);

  async function patchJob(id: string, patch: TrackerPatch) {
    setError("");
    setUpdating(id);
    try {
      const response = await fetch(`/api/tracker/jobs/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = (await response.json()) as Partial<TrackedJob> & {
        error?: string;
        code?: string;
      };
      if (response.status === 402 && body.code === "TRACKER_LIMIT") {
        setShowUpgrade(true);
        return null;
      }
      if (!response.ok) throw new Error(body.error ?? "Could not update this application.");
      setJobs((current) =>
        current.map((job) =>
          job.id === id
            ? { ...job, ...body, updatedAt: body.updatedAt ?? new Date().toISOString() }
            : job,
        ),
      );
      return body;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this application.");
      return null;
    } finally {
      setUpdating("");
    }
  }

  async function moveCardTo(job: TrackedJob, status: TrackedJobStatus) {
    if (job.status === status) return;
    const changed = await patchJob(job.id, { status });
    if (!changed) return;
    if (status === "interviewing") {
      setActiveTab("pipeline");
      setEditingInterviewId(job.id);
      setReasonJobId("");
    } else if (status === "rejected") {
      setActiveTab("pipeline");
      setReasonJobId(job.id);
      setEditingInterviewId("");
    } else {
      setReasonJobId("");
      setEditingInterviewId("");
    }
  }

  function loadDraft(job: TrackedJob, mode: DraftMode) {
    setDrafts((current) => ({
      ...current,
      [job.id]: { mode, subject: "", body: "", loading: true },
    }));
    void fetch(`/api/tracker/jobs/${encodeURIComponent(job.id)}/draft?mode=${mode}`)
      .then(async (response) => {
        const body = (await response.json()) as { subject?: string; body?: string; error?: string };
        if (!response.ok || !body.body)
          throw new Error(body.error ?? "Could not prepare the draft.");
        setDrafts((current) => ({
          ...current,
          [job.id]: { mode, subject: body.subject ?? "", body: body.body ?? "" },
        }));
      })
      .catch((cause) =>
        setDrafts((current) => ({
          ...current,
          [job.id]: {
            mode,
            subject: "",
            body: "",
            error: cause instanceof Error ? cause.message : "Could not prepare the draft.",
          },
        })),
      );
  }

  function openFollowUp(job: TrackedJob) {
    const mode: DraftMode = job.status === "interviewing" ? "thank-you" : "email";
    setOpenDraftId(job.id);
    loadDraft(job, mode);
  }

  async function saveFeedback() {
    if (!feedbackRating) return;
    setSavingFeedback(true);
    setFeedbackError("");
    try {
      const response = await fetch("/api/tailor/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating: feedbackRating, note: feedbackNote }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Could not save feedback.");
      setFeedbackSaved(true);
    } catch (cause) {
      setFeedbackError(cause instanceof Error ? cause.message : "Could not save feedback.");
    } finally {
      setSavingFeedback(false);
    }
  }

  async function saveInterview(job: TrackedJob) {
    const round = job.interviewRound ?? "HR";
    const date = job.interviewDate ?? "";
    const saved = await patchJob(job.id, { interviewRound: round, interviewDate: date || null });
    if (saved) setEditingInterviewId("");
  }

  const filteredFollowUps = followUpJobs
    .filter((job) => {
      const state = followUpState(job);
      if (followUpFilter === "due") return state === "due";
      if (followUpFilter === "upcoming") return state === "upcoming";
      if (followUpFilter === "interviews") return job.status === "interviewing";
      if (followUpFilter === "done") return state === "sent";
      return true;
    })
    .sort((a, b) =>
      (followUpDate(a) ?? "9999-12-31").localeCompare(followUpDate(b) ?? "9999-12-31"),
    );

  return (
    <main className="min-h-screen bg-[#f4f7f8] text-[#0b1220]">
      <VizifyTopBar
        activeView="board"
        onNavigate={(view) => {
          if (view === "home") router.push("/");
          else if (view === "resume") router.push("/dashboard");
          else router.push("/tracker");
        }}
      />
      <div className="mx-auto max-w-[1480px] px-4 py-7 sm:px-7 lg:px-10 lg:py-10">
        <header className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#277083]">
              Your job search
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
              Applications
            </h1>
            <p className="mt-2 text-sm text-[#617581]">
              {activeJobs.length} active <span className="mx-1.5 text-[#9aa9a5]">·</span>
              {dueJobs.length} follow-up{dueJobs.length === 1 ? "" : "s"} due{" "}
              <span className="mx-1.5 text-[#9aa9a5]">·</span>
              {weeklyApps} applied this week
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {!isPro ? (
              <p className="text-xs text-[#617581]">
                {jobs.length} of {FREE_TRACKED_JOB_LIMIT} free slots used
              </p>
            ) : (
              <p className="text-xs font-semibold text-[#277083]">Unlimited tracking</p>
            )}
            <Link
              href="/tailor"
              className="inline-flex items-center gap-2 rounded-full bg-[#0b1220] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#223447]"
            >
              <span aria-hidden="true">+</span> Tailor new job <ArrowRight className="size-4" />
            </Link>
          </div>
        </header>

        {error ? (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        ) : null}

        <nav
          aria-label="Applications views"
          className="mt-7 flex w-full max-w-full rounded-full border border-[#d3dfdc] bg-white p-1 shadow-sm sm:w-fit"
        >
          <button
            type="button"
            aria-current={activeTab === "pipeline" ? "page" : undefined}
            onClick={() => setActiveTab("pipeline")}
            className={`min-w-0 flex-1 whitespace-nowrap rounded-full px-2.5 py-2.5 text-[12px] font-semibold sm:flex-none sm:px-4 sm:text-sm ${activeTab === "pipeline" ? "bg-[#e7f0ed] text-[#173747]" : "text-[#617581] hover:text-[#0b1220]"}`}
          >
            Pipeline ({jobs.length})
          </button>
          <button
            type="button"
            aria-current={activeTab === "followups" ? "page" : undefined}
            onClick={() => setActiveTab("followups")}
            className={`min-w-0 flex-1 whitespace-nowrap rounded-full px-2.5 py-2.5 text-[12px] font-semibold sm:flex-none sm:px-4 sm:text-sm ${activeTab === "followups" ? "bg-[#e7f0ed] text-[#173747]" : "text-[#617581] hover:text-[#0b1220]"}`}
          >
            Follow-ups ({dueJobs.length} due)
          </button>
        </nav>

        {jobs.length === 0 ? (
          <section className="mt-8 rounded-3xl border border-[#d3dfdc] bg-white px-6 py-14 text-center shadow-[0_18px_50px_-40px_rgba(11,18,32,.45)] sm:py-16">
            <span className="mx-auto grid size-16 place-items-center rounded-[22px] bg-[#eaf3f7] text-[#245b6c]">
              <BriefcaseBusiness className="size-7" />
            </span>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.17em] text-[#277083]">
              Your pipeline is ready
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              No applications tracked yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#617581]">
              Start with a role you’re considering. Tailor your resume, then save the job here to
              track each step.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/tailor"
                className="rounded-full bg-[#0b1220] px-5 py-3 text-sm font-semibold text-white"
              >
                Tailor first job
              </Link>
              <a
                href="https://www.indeed.com/"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-[#b9ccc7] px-5 py-3 text-sm font-semibold text-[#344b56]"
              >
                Browse jobs <ExternalLink className="ml-1 inline size-3.5" />
              </a>
            </div>
          </section>
        ) : activeTab === "pipeline" ? (
          <>
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {COLUMNS.map((column) => {
                const columnJobs = jobs.filter((job) => job.status === column.id);
                return (
                  <section
                    key={column.id}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDropTarget(column.id);
                    }}
                    onDragLeave={() =>
                      setDropTarget((target) => (target === column.id ? "" : target))
                    }
                    onDrop={(event) => {
                      event.preventDefault();
                      const job = jobs.find((item) => item.id === draggedId);
                      if (job) void moveCardTo(job, column.id);
                      setDraggedId("");
                      setDropTarget("");
                    }}
                    className={`min-w-0 rounded-2xl border p-3 transition ${dropTarget === column.id ? "border-[#277083] bg-[#dcece8] ring-2 ring-[#277083]/20" : columnJobs.length ? "border-[#d3dfdc] bg-[#eaf1ee]" : "border-dashed border-[#dce5e2] bg-[#f8faf9]"}`}
                  >
                    <div className="flex items-start justify-between gap-2 px-1 pb-3">
                      <div>
                        <h2 className={`text-sm font-semibold ${column.color}`}>{column.label}</h2>
                        <p className="mt-0.5 text-xs leading-4 text-[#617581]">
                          {column.description}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${column.bg} ${column.color}`}
                      >
                        {columnJobs.length}
                      </span>
                    </div>
                    <div className="min-h-32 space-y-3">
                      {columnJobs.map((job) => (
                        <article
                          key={job.id}
                          role="group"
                          tabIndex={0}
                          aria-label={`Open details for ${job.role}`}
                          onClick={(event) => {
                            if (
                              (event.target as HTMLElement).closest(
                                "a,button,input,select,textarea",
                              )
                            )
                              return;
                            setDetailsJobId(job.id);
                          }}
                          onKeyDown={(event) => {
                            if (
                              (event.key === "Enter" || event.key === " ") &&
                              event.target === event.currentTarget
                            ) {
                              event.preventDefault();
                              setDetailsJobId(job.id);
                            }
                          }}
                          draggable
                          onDragStart={(event) => {
                            setDraggedId(job.id);
                            event.dataTransfer.effectAllowed = "move";
                            event.dataTransfer.setData("text/plain", job.id);
                          }}
                          onDragEnd={() => {
                            setDraggedId("");
                            setDropTarget("");
                          }}
                          className={`cursor-pointer rounded-xl border border-[#d3dfdc] bg-white p-3.5 shadow-[0_8px_24px_-24px_rgba(11,18,32,.6)] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#277083] ${draggedId === job.id ? "opacity-50" : ""}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold leading-5 text-[#172737]">
                                {job.role}
                              </h3>
                              <p className="mt-1 truncate text-xs text-[#617581]">
                                {job.company || "Company not listed"}
                                {job.location ? ` · ${job.location}` : ""}
                              </p>
                            </div>
                            {isRealUrl(job.jobUrl) ? (
                              <a
                                href={job.jobUrl!}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Open job posting for ${job.role}`}
                                title="Open job posting"
                                className="shrink-0 rounded-lg p-1.5 text-[#617581] hover:bg-[#f1f6f3] hover:text-[#245b6c]"
                              >
                                <ExternalLink className="size-4" />
                              </a>
                            ) : null}
                          </div>
                          <p className="mt-3 text-xs text-[#617581]">
                            {formatDate(job.appliedOn ?? job.createdAt)}{" "}
                            <span className="mx-1">·</span>{" "}
                            {job.resumeProjectId ? (
                              <>
                                Tailored resume <span aria-hidden="true">&#10003;</span>
                              </>
                            ) : (
                              job.resumeVersion || "Resume not linked"
                            )}
                          </p>
                          <div
                            className={`mt-2 rounded-lg px-2.5 py-2 text-xs font-medium ${column.bg} ${column.color}`}
                          >
                            <span className="mr-1.5 inline-block size-1.5 rounded-full bg-current align-middle" />
                            {job.nextStep}
                          </div>
                          {job.status === "rejected" && job.rejectionReason ? (
                            <p className="mt-2 text-xs text-[#8e4c3a]">
                              Reason: {job.rejectionReason}
                            </p>
                          ) : null}
                          <div className="mt-2 flex items-center justify-between border-y border-[#edf1ef] py-2">
                            <span className="text-xs text-[#617581]">
                              {job.resumeProjectId ? "Tailored match" : "Resume match"}
                            </span>
                            <span className="text-sm font-semibold text-[#277083]">
                              {job.matchScore}%
                            </span>
                          </div>
                          {job.missingSkills.length ? (
                            <p
                              className="mt-2 line-clamp-2 text-xs leading-5 text-[#78521f]"
                              title={`Missing from resume: ${job.missingSkills.join(", ")}`}
                            >
                              Missing from resume: {job.missingSkills.slice(0, 2).join(", ")}
                              {job.missingSkills.length > 2
                                ? ` +${job.missingSkills.length - 2}`
                                : ""}
                            </p>
                          ) : null}

                          {editingInterviewId === job.id ? (
                            <div className="mt-3 rounded-lg border border-[#dfd7f1] bg-[#f8f5fd] p-2.5">
                              <label className="block text-xs font-semibold uppercase tracking-wide text-[#7258a8]">
                                Interview round
                                <select
                                  value={job.interviewRound ?? "HR"}
                                  onChange={(event) =>
                                    setJobs((current) =>
                                      current.map((item) =>
                                        item.id === job.id
                                          ? {
                                              ...item,
                                              interviewRound: event.target
                                                .value as TrackedJob["interviewRound"],
                                            }
                                          : item,
                                      ),
                                    )
                                  }
                                  className="mt-1 w-full rounded-md border border-[#d8d0ea] bg-white px-2 py-2 text-xs text-[#172737]"
                                >
                                  {INTERVIEW_ROUNDS.map((round) => (
                                    <option key={round}>{round}</option>
                                  ))}
                                </select>
                              </label>
                              <label className="mt-2 block text-xs font-semibold uppercase tracking-wide text-[#7258a8]">
                                Date
                                <input
                                  type="date"
                                  value={job.interviewDate ?? ""}
                                  onChange={(event) =>
                                    setJobs((current) =>
                                      current.map((item) =>
                                        item.id === job.id
                                          ? { ...item, interviewDate: event.target.value || null }
                                          : item,
                                      ),
                                    )
                                  }
                                  className="mt-1 w-full rounded-md border border-[#d8d0ea] bg-white px-2 py-2 text-xs text-[#172737]"
                                />
                              </label>
                              <div className="mt-2 flex gap-2">
                                <button
                                  type="button"
                                  disabled={updating === job.id}
                                  onClick={() => void saveInterview(job)}
                                  className="rounded-full bg-[#7258a8] px-3 py-1.5 text-xs font-semibold text-white"
                                >
                                  Save details
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingInterviewId("")}
                                  className="rounded-full border border-[#d8d0ea] px-3 py-1.5 text-xs text-[#526077]"
                                >
                                  Close
                                </button>
                              </div>
                            </div>
                          ) : null}
                          {reasonJobId === job.id ? (
                            <div className="mt-3 rounded-lg border border-[#f1d5cc] bg-[#fff8f5] p-2.5">
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#a4513b]">
                                Optional reason
                              </p>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {REJECTION_REASONS.map((reason) => (
                                  <button
                                    key={reason}
                                    type="button"
                                    onClick={() => {
                                      void patchJob(job.id, { rejectionReason: reason });
                                      setReasonJobId("");
                                    }}
                                    className={`rounded-full border px-2.5 py-1 text-xs ${job.rejectionReason === reason ? "border-[#a4513b] bg-[#a4513b] text-white" : "border-[#e4c9c0] bg-white text-[#77483d]"}`}
                                  >
                                    {reason}
                                  </button>
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() => setReasonJobId("")}
                                className="mt-2 text-xs text-[#526077] underline"
                              >
                                Skip reason
                              </button>
                            </div>
                          ) : null}

                          <div className="mt-3 flex items-center justify-between gap-2">
                            {job.resumeProjectId ? (
                              <button
                                type="button"
                                disabled={updating === job.id || job.status !== "saved"}
                                onClick={() => void moveCardTo(job, "applied")}
                                className="rounded-full bg-[#245b6c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#194655] disabled:opacity-50"
                              >
                                Apply
                              </button>
                            ) : (
                              <Link
                                href={`/tailor?${new URLSearchParams({ jobId: job.id }).toString()}`}
                                className="rounded-full bg-[#245b6c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#194655]"
                              >
                                Tailor resume
                              </Link>
                            )}
                            <div className="flex shrink-0 gap-1">
                              {COLUMNS.findIndex((columnItem) => columnItem.id === job.status) >
                              0 ? (
                                <button
                                  type="button"
                                  disabled={updating === job.id}
                                  onClick={() =>
                                    void moveCardTo(
                                      job,
                                      COLUMNS[
                                        COLUMNS.findIndex(
                                          (columnItem) => columnItem.id === job.status,
                                        ) - 1
                                      ]!.id,
                                    )
                                  }
                                  aria-label={`Move ${job.role} to previous stage`}
                                  className="rounded-md border border-[#d3dfdc] p-1.5 text-[#526077] hover:bg-[#f4f8f6] disabled:opacity-40"
                                >
                                  <ChevronLeft className="size-3.5" />
                                </button>
                              ) : null}
                              {COLUMNS.findIndex((columnItem) => columnItem.id === job.status) <
                              COLUMNS.length - 1 ? (
                                <button
                                  type="button"
                                  disabled={updating === job.id}
                                  onClick={() =>
                                    void moveCardTo(
                                      job,
                                      COLUMNS[
                                        COLUMNS.findIndex(
                                          (columnItem) => columnItem.id === job.status,
                                        ) + 1
                                      ]!.id,
                                    )
                                  }
                                  aria-label={`Move ${job.role} to next stage`}
                                  className="rounded-md border border-[#d3dfdc] p-1.5 text-[#526077] hover:bg-[#f4f8f6] disabled:opacity-40"
                                >
                                  <ChevronRight className="size-3.5" />
                                </button>
                              ) : null}
                            </div>
                          </div>
                        </article>
                      ))}
                      {!columnJobs.length ? (
                        <p className="rounded-xl border border-dashed border-[#dce5e2] px-3 py-6 text-center text-xs text-[#617581]">
                          No roles in this stage
                        </p>
                      ) : null}
                    </div>
                  </section>
                );
              })}
            </div>

            {detailsJob ? (
              <div
                className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0b1220]/45 p-4"
                role="presentation"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) setDetailsJobId("");
                }}
              >
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="tracker-job-details-title"
                  className="my-8 max-h-[min(85vh,760px)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#d3dfdc] bg-white p-5 shadow-2xl sm:p-7"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#277083]">
                        Application details
                      </p>
                      <h2
                        id="tracker-job-details-title"
                        className="mt-1 text-2xl font-semibold text-[#172737]"
                      >
                        {detailsJob.role}
                      </h2>
                      <p className="mt-1 text-sm text-[#526077]">
                        {detailsJob.company || "Company not listed"}
                        {detailsJob.location ? ` · ${detailsJob.location}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Close job details"
                      onClick={() => setDetailsJobId("")}
                      className="rounded-lg border border-[#d3dfdc] p-2 text-[#526077] hover:bg-[#f4f8f6]"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <dl className="mt-5 grid gap-3 rounded-xl bg-[#f4f8f6] p-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[#617581]">Stage</dt>
                      <dd className="mt-1 font-medium">
                        {COLUMNS.find((column) => column.id === detailsJob.status)?.label}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#617581]">Resume</dt>
                      <dd className="mt-1 font-medium">
                        {detailsJob.resumeProjectId ? (
                          <>
                            Tailored resume <span aria-hidden="true">&#10003;</span>
                          </>
                        ) : (
                          detailsJob.resumeVersion || "Resume not linked"
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#617581]">Match</dt>
                      <dd className="mt-1 font-medium">{detailsJob.matchScore}%</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#617581]">Applied</dt>
                      <dd className="mt-1 font-medium">{formatDate(detailsJob.appliedOn)}</dd>
                    </div>
                  </dl>
                  {detailsJob.missingSkills.length ? (
                    <p className="mt-4 text-sm leading-6 text-[#78521f]">
                      Missing from resume: {detailsJob.missingSkills.join(", ")}
                    </p>
                  ) : null}
                  <h3 className="mt-5 text-sm font-semibold">Job description</h3>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#344b56]">
                    {detailsJob.jobDescription || "No job description saved."}
                  </p>
                  {detailsJob.notes ? (
                    <>
                      <h3 className="mt-5 text-sm font-semibold">Notes</h3>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#344b56]">
                        {detailsJob.notes}
                      </p>
                    </>
                  ) : null}
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf1ef] pt-4">
                    {detailsJob.resumeProjectId ? (
                      <button
                        type="button"
                        disabled={updating === detailsJob.id || detailsJob.status !== "saved"}
                        onClick={() => void moveCardTo(detailsJob, "applied")}
                        className="rounded-full bg-[#245b6c] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                      >
                        Apply
                      </button>
                    ) : (
                      <Link
                        href={`/tailor?${new URLSearchParams({ jobId: detailsJob.id }).toString()}`}
                        className="rounded-full bg-[#245b6c] px-4 py-2.5 text-sm font-semibold text-white"
                      >
                        Tailor resume
                      </Link>
                    )}
                    <div className="flex items-center gap-3">
                      {isRealUrl(detailsJob.jobUrl) ? (
                        <a
                          href={detailsJob.jobUrl!}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open job posting for ${detailsJob.role}`}
                          title="Open job posting"
                          className="rounded-lg border border-[#d3dfdc] p-2 text-[#245b6c]"
                        >
                          <ExternalLink className="size-4" />
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => setDetailsJobId("")}
                        className="rounded-full border border-[#b9ccc7] px-4 py-2.5 text-sm font-semibold text-[#344b56]"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            ) : null}

            <section aria-label="Job search insights" className="mt-7 grid gap-4 lg:grid-cols-2">
              {repliesByVersion.length ? (
                <article className="rounded-2xl border border-[#d3dfdc] bg-white p-5">
                  <h2 className="text-sm font-semibold">Reply rate by resume version</h2>
                  <p className="mt-1 text-xs text-[#617581]">
                    Interview, Offer, and rejections other than “No reply” count as replies.
                  </p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-xs uppercase tracking-wide text-[#617581]">
                        <tr>
                          <th className="pb-2 font-semibold">Resume version</th>
                          <th className="pb-2 font-semibold">Replies</th>
                          <th className="pb-2 text-right font-semibold">Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {repliesByVersion.map((row) => (
                          <tr key={row.version} className="border-t border-[#edf1ef]">
                            <td className="max-w-48 truncate py-2.5 font-medium text-[#344b56]">
                              {row.version}
                            </td>
                            <td className="py-2.5 text-[#617581]">
                              {row.replies}/{row.total}
                            </td>
                            <td className="py-2.5 text-right font-semibold text-[#277083]">
                              {row.rate}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              ) : null}
              {rejectedSkill ? (
                <article className="rounded-2xl border border-[#d3dfdc] bg-white p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a4513b]">
                    Learning signal
                  </p>
                  <h2 className="mt-2 text-sm font-semibold">Recurring missing skill</h2>
                  <p className="mt-1 text-sm text-[#344b56]">{rejectedSkill}</p>
                  <button
                    type="button"
                    aria-expanded={skillPlanOpen}
                    onClick={() => setSkillPlanOpen((open) => !open)}
                    className="mt-3 text-xs font-semibold text-[#245b6c] underline"
                  >
                    {skillPlanOpen ? "Hide" : "Show"} a 2-week practice plan
                  </button>
                  {skillPlanOpen ? (
                    <ol className="mt-3 space-y-1.5 text-xs leading-5 text-[#617581]">
                      <li>
                        <strong className="text-[#344b56]">Days 1–3:</strong> Review the
                        fundamentals and write down what you already know.
                      </li>
                      <li>
                        <strong className="text-[#344b56]">Days 4–7:</strong> Complete one small
                        guided exercise using {rejectedSkill}.
                      </li>
                      <li>
                        <strong className="text-[#344b56]">Days 8–11:</strong> Apply it in a small
                        project and keep a short work log.
                      </li>
                      <li>
                        <strong className="text-[#344b56]">Days 12–14:</strong> Review the result
                        and add only the experience you can support to your resume.
                      </li>
                    </ol>
                  ) : null}
                </article>
              ) : null}
              {quota?.totalUsed && quota.totalUsed >= 3 ? (
                <article className="rounded-2xl border border-[#d3dfdc] bg-white p-5">
                  <div className="flex items-center gap-2">
                    <MessageSquareText className="size-4 text-[#277083]" />
                    <h2 className="text-sm font-semibold">How is Tailor working for you?</h2>
                  </div>
                  {feedbackSaved ? (
                    <p className="mt-3 text-sm text-[#16764b]">Thanks — your feedback is saved.</p>
                  ) : (
                    <>
                      <p className="mt-1 text-xs text-[#617581]">
                        You’ve tailored at least three resumes. A quick note helps us improve.
                      </p>
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          aria-pressed={feedbackRating === "up"}
                          onClick={() => setFeedbackRating("up")}
                          className={`rounded-full border p-2 ${feedbackRating === "up" ? "border-[#16764b] bg-[#e8f5ed] text-[#16764b]" : "border-[#d3dfdc] text-[#617581]"}`}
                          aria-label="Tailor is working well"
                        >
                          <ThumbsUp className="size-4" />
                        </button>
                        <button
                          type="button"
                          aria-pressed={feedbackRating === "down"}
                          onClick={() => setFeedbackRating("down")}
                          className={`rounded-full border p-2 ${feedbackRating === "down" ? "border-[#a4513b] bg-[#fbefeb] text-[#a4513b]" : "border-[#d3dfdc] text-[#617581]"}`}
                          aria-label="Tailor needs improvement"
                        >
                          <ThumbsDown className="size-4" />
                        </button>
                      </div>
                      {feedbackRating ? (
                        <>
                          <textarea
                            value={feedbackNote}
                            onChange={(event) => setFeedbackNote(event.target.value)}
                            maxLength={1_000}
                            rows={2}
                            placeholder="Optional note"
                            className="mt-3 w-full rounded-lg border border-[#d3dfdc] p-2.5 text-xs outline-none focus:border-[#277083]"
                          />
                          <button
                            type="button"
                            disabled={savingFeedback}
                            onClick={() => void saveFeedback()}
                            className="mt-2 rounded-full bg-[#246273] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            {savingFeedback ? "Saving…" : "Send feedback"}
                          </button>
                        </>
                      ) : null}
                      {feedbackError ? (
                        <p role="alert" className="mt-2 text-xs text-red-700">
                          {feedbackError}
                        </p>
                      ) : null}
                    </>
                  )}
                </article>
              ) : null}
              {interviewJobs.length ? (
                <article className="rounded-2xl border border-[#d3dfdc] bg-white p-5">
                  <h2 className="text-sm font-semibold">Interview notes</h2>
                  <p className="mt-1 text-xs text-[#617581]">
                    Keep role-specific notes beside your resume version.
                  </p>
                  <div className="mt-3 space-y-3">
                    {interviewJobs.map((job) => (
                      <div key={job.id} className="rounded-xl bg-[#f5f8f6] p-3">
                        <p className="text-xs font-semibold">
                          {job.role} · {job.company || "Company not listed"}
                        </p>
                        <textarea
                          value={noteDrafts[job.id] ?? job.notes}
                          onChange={(event) =>
                            setNoteDrafts((current) => ({
                              ...current,
                              [job.id]: event.target.value,
                            }))
                          }
                          maxLength={4_000}
                          rows={2}
                          placeholder="Add an interview note…"
                          className="mt-2 w-full rounded-lg border border-[#d3dfdc] bg-white p-2.5 text-xs outline-none focus:border-[#277083]"
                        />
                        <button
                          type="button"
                          disabled={updating === job.id}
                          onClick={() =>
                            void patchJob(job.id, { notes: noteDrafts[job.id] ?? job.notes })
                          }
                          className="mt-2 rounded-full border border-[#b9ccc7] bg-white px-3 py-1.5 text-xs font-semibold text-[#245b6c]"
                        >
                          Save note
                        </button>
                      </div>
                    ))}
                  </div>
                </article>
              ) : null}
            </section>
          </>
        ) : (
          <section className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold tracking-tight">Follow-ups</h2>
                <p className="mt-1 text-sm text-[#617581]">
                  Keep outreach tied to the resume and experience you actually shared.
                </p>
              </div>
              <div className="flex flex-wrap gap-1 rounded-full bg-[#e7f0ed] p-1">
                {FILTERS.map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={followUpFilter === filter.id}
                    onClick={() => setFollowUpFilter(filter.id)}
                    className={`rounded-full px-3 py-2 text-xs font-semibold ${followUpFilter === filter.id ? "bg-white text-[#173747] shadow-sm" : "text-[#617581]"}`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
            {filteredFollowUps.length ? (
              <div className="mt-4 grid gap-4 xl:grid-cols-2">
                {filteredFollowUps.map((job) => {
                  const state = followUpState(job);
                  const draft = drafts[job.id];
                  return (
                    <article
                      key={job.id}
                      className="rounded-2xl border border-[#d3dfdc] bg-white p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-semibold">{job.role}</h3>
                          <p className="mt-1 text-xs text-[#617581]">
                            {job.company || "Company not listed"}
                            {job.contactName ? ` · ${job.contactName}` : ""}
                          </p>
                          <p className="mt-1 text-xs text-[#617581]">
                            {job.resumeVersion || "Resume version not named"} · next step:{" "}
                            {job.nextStep}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${state === "due" ? "bg-amber-50 text-amber-800" : state === "sent" ? "bg-emerald-50 text-emerald-800" : "bg-[#eff4f2] text-[#526077]"}`}
                        >
                          {state === "due"
                            ? "Due · "
                            : state === "sent"
                              ? "Sent · "
                              : "Upcoming · "}
                          {formatDate(followUpDate(job))}
                        </span>
                      </div>
                      <label className="mt-3 block text-xs font-medium text-[#526077]">
                        Contact name
                        <input
                          value={job.contactName}
                          onChange={(event) =>
                            setJobs((current) =>
                              current.map((item) =>
                                item.id === job.id
                                  ? { ...item, contactName: event.target.value }
                                  : item,
                              ),
                            )
                          }
                          onBlur={() =>
                            void patchJob(job.id, {
                              contactName:
                                jobs.find((item) => item.id === job.id)?.contactName ?? "",
                            })
                          }
                          maxLength={160}
                          placeholder="Recruiter or hiring manager"
                          className="mt-1 w-full rounded-lg border border-[#d3dfdc] bg-[#f8faf9] px-3 py-2 text-xs outline-none focus:border-[#277083]"
                        />
                      </label>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Stage for ${job.role}`}
                          value={job.status}
                          disabled={updating === job.id}
                          onChange={(event) =>
                            void moveCardTo(job, event.target.value as TrackedJobStatus)
                          }
                          className="rounded-lg border border-[#d3dfdc] bg-[#f8faf9] px-2.5 py-2 text-xs"
                        >
                          {COLUMNS.filter((column) => column.id !== "saved").map((column) => (
                            <option key={column.id} value={column.id}>
                              {column.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            openDraftId === job.id ? setOpenDraftId("") : openFollowUp(job)
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#e7f0ed] px-3 py-2 text-xs font-semibold text-[#245b6c]"
                        >
                          <Mail className="size-3.5" />
                          {openDraftId === job.id ? "Close draft" : "Draft follow-up"}
                        </button>
                        <button
                          type="button"
                          disabled={updating === job.id}
                          onClick={() => void patchJob(job.id, { action: "mark_sent" })}
                          className="rounded-full border border-[#b9ccc7] px-3 py-2 text-xs font-semibold text-[#344b56]"
                        >
                          Mark sent
                        </button>
                        <button
                          type="button"
                          disabled={updating === job.id}
                          onClick={() => void patchJob(job.id, { action: "snooze", snoozeDays: 3 })}
                          className="rounded-full border border-[#b9ccc7] px-3 py-2 text-xs text-[#617581]"
                        >
                          Snooze 3 days
                        </button>
                        <button
                          type="button"
                          disabled={updating === job.id}
                          onClick={() => void patchJob(job.id, { action: "snooze", snoozeDays: 7 })}
                          className="rounded-full border border-[#b9ccc7] px-3 py-2 text-xs text-[#617581]"
                        >
                          +7 days
                        </button>
                      </div>
                      {openDraftId === job.id ? (
                        <div className="mt-4 rounded-xl border border-[#d3dfdc] bg-[#f8faf9] p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-[#344b56]">
                              Draft type
                              <select
                                value={
                                  draft?.mode ??
                                  (job.status === "interviewing" ? "thank-you" : "email")
                                }
                                onChange={(event) =>
                                  loadDraft(job, event.target.value as DraftMode)
                                }
                                className="ml-2 rounded-md border border-[#d3dfdc] bg-white px-2 py-1.5 text-xs"
                              >
                                {(["email", "linkedin", "thank-you"] as DraftMode[]).map((mode) => (
                                  <option key={mode} value={mode}>
                                    {mode === "email"
                                      ? "Email"
                                      : mode === "linkedin"
                                        ? "LinkedIn"
                                        : "Thank-you"}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <button
                              type="button"
                              onClick={() => loadDraft(job, draft?.mode ?? "email")}
                              className="text-xs font-medium text-[#245b6c] underline"
                            >
                              Reset draft
                            </button>
                          </div>
                          {draft?.loading ? (
                            <p className="mt-3 text-xs text-[#617581]">
                              Preparing a draft from the linked resume…
                            </p>
                          ) : draft?.error ? (
                            <p role="alert" className="mt-3 text-xs text-red-700">
                              {draft.error}
                            </p>
                          ) : draft ? (
                            <>
                              <label className="mt-3 block text-xs font-semibold text-[#526077]">
                                Subject
                                <input
                                  value={draft.subject}
                                  onChange={(event) =>
                                    setDrafts((current) => ({
                                      ...current,
                                      [job.id]: { ...draft, subject: event.target.value },
                                    }))
                                  }
                                  className="mt-1 w-full rounded-lg border border-[#d3dfdc] bg-white px-3 py-2 text-xs font-normal text-[#172737]"
                                />
                              </label>
                              <label className="mt-2 block text-xs font-semibold text-[#526077]">
                                Message
                                <textarea
                                  value={draft.body}
                                  onChange={(event) =>
                                    setDrafts((current) => ({
                                      ...current,
                                      [job.id]: { ...draft, body: event.target.value },
                                    }))
                                  }
                                  rows={7}
                                  className="mt-1 w-full resize-y rounded-lg border border-[#d3dfdc] bg-white p-3 text-xs font-normal leading-5 text-[#172737]"
                                />
                              </label>
                              <div className="mt-2 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void navigator.clipboard.writeText(
                                      `${draft.subject}\n\n${draft.body}`,
                                    )
                                  }
                                  className="rounded-full bg-[#0b1220] px-3.5 py-2 text-xs font-semibold text-white"
                                >
                                  Copy
                                </button>
                                <a
                                  href={`mailto:?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`}
                                  className="rounded-full border border-[#b9ccc7] bg-white px-3.5 py-2 text-xs font-semibold text-[#245b6c]"
                                >
                                  Open in email
                                </a>
                                <span className="self-center text-xs text-[#617581]">
                                  Review details before sending.
                                </span>
                              </div>
                            </>
                          ) : null}
                        </div>
                      ) : null}
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <Link
                          href={`/tailor?${new URLSearchParams({ ...(job.resumeProjectId ? { projectId: job.resumeProjectId } : {}), jobId: job.id }).toString()}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245b6c] hover:underline"
                        >
                          Re-tailor this resume <MoveRight className="size-3.5" />
                        </Link>
                        {isRealUrl(job.jobUrl) ? (
                          <a
                            href={job.jobUrl!}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#617581] hover:text-[#245b6c]"
                          >
                            View posting <ExternalLink className="size-3" />
                          </a>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 rounded-2xl border border-dashed border-[#c5d4cf] bg-white px-5 py-10 text-center">
                <Check className="mx-auto size-6 text-[#277083]" />
                <h3 className="mt-2 text-sm font-semibold">No follow-ups in this view</h3>
                <p className="mt-1 text-xs text-[#617581]">
                  Applied, Interview, and Offer roles will appear here.
                </p>
              </div>
            )}
          </section>
        )}
      </div>

      {showUpgrade ? (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-[#0b1220]/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowUpgrade(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tracker-upgrade-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#277083]">
                  Applications
                </p>
                <h2 id="tracker-upgrade-title" className="mt-2 text-xl font-semibold">
                  You’ve tracked five jobs
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgrade(false)}
                aria-label="Close upgrade dialog"
                className="rounded-full p-1.5 text-[#617581] hover:bg-[#f1f6f3]"
              >
                <X className="size-5" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#617581]">
              Free accounts can track up to {FREE_TRACKED_JOB_LIMIT} jobs. Upgrade for unlimited
              applications and keep every role in one pipeline.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => router.push("/#pricing")}
                className="rounded-full bg-[#0b1220] px-4 py-2.5 text-sm font-semibold text-white"
              >
                See plans
              </button>
              <button
                type="button"
                onClick={() => setShowUpgrade(false)}
                className="rounded-full border border-[#b9ccc7] px-4 py-2.5 text-sm text-[#526077]"
              >
                Maybe later
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
