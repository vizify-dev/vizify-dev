"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Check,
  CircleAlert,
  CircleHelp,
  Briefcase,
  Download,
  KeyRound,
  LoaderCircle,
  MoreHorizontal,
  Sparkles,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { buildResumeDocument } from "@/lib/resume";
import { buildResumePdfFilename, printHtml } from "@/lib/export";
import { parseResume, type ResumeData } from "@/lib/resume/form";
import { getResumeSampleSections } from "@/lib/resume/sample-data";
import { parseCsv } from "@/lib/csv-parser";
import { toCsv } from "@/lib/csv-serialize";
import {
  calculateMatchScore,
  estimateResumeLines,
  isSingleColumnLayout,
  matchRequirements,
} from "@/lib/tailor/match";
import type { JobRequirement } from "@/lib/tailor/job-analysis";
import { inspectExportedPdf } from "@/lib/tailor/exported-pdf";
import type { ExportedPdfMetrics } from "@/lib/tailor/ats-readiness";
import { applyVerifiedTailorChanges } from "@/lib/tailor/apply";
import {
  checkAtsReadiness,
  formatA4PageEstimate,
  identifyMustHaveSkills,
  measureRenderedA4PageCount,
  summarizeAtsReadiness,
} from "@/lib/tailor/ats-readiness";
import type { TailorProposal, TailorRewrite } from "@/lib/tailor/proposal";
import { importResumeFile } from "@/lib/resume/import-file";
import { wakeResumeParser } from "@/lib/resume/resume-parser-client";
import AskTruDrawer, { type ChatProposal } from "./AskTruDrawer";
import SampleDataNotice from "./SampleDataNotice";
import TailorMatchScoreStrip from "./TailorMatchScoreStrip";
import MissingSkillsWizard, {
  type MissingSkillItem,
  type MissingSkillProgress,
} from "./MissingSkillsWizard";
import TruMascot from "@/components/TruMascot";
import { VizifyMark } from "@/components/VizifyMark";
import ResumePdfSuccessPrompt, {
  useFirstResumePdfPrompt,
} from "@/components/ResumePdfSuccessPrompt";
import { getResumePdfPromptJobState } from "@/lib/resume/pdf-export-prompt";

type Step = "job" | "match" | "review" | "final";
type SkillDecision = { used: boolean | null; proof: string };
type QuotaInfo = {
  limit: number;
  used: number;
  remaining: number;
  unlimited: boolean;
  totalUsed: number;
  balance?: number;
};
type ProposalInput = {
  role: string;
  company: string;
  jobText: string;
  requiredSkills: string[];
  missingSkills: Array<{ skill: string; used: boolean; proof: string }>;
};
type ReviewItem = TailorRewrite & {
  initialSuggested: string;
  proof: string;
  edited: boolean;
  editing: boolean;
  editDraft: string;
  proofOpen: boolean;
  decision: "pending" | "accepted" | "rejected";
};
type SkillWizardSession = {
  key: string;
  currentSkill: string;
  summary: boolean;
  csv: string;
  progress: Record<string, MissingSkillProgress>;
};

type ConfirmedMissing = {
  id: string;
  skill: string;
  description: string;
  section: "summary" | "experience" | "skills" | "education";
};

function sectionForMissingSkill(skill: string): ConfirmedMissing["section"] {
  if (/degree|education|graduate|bachelor|master|phd|certification/i.test(skill))
    return "education";
  if (/summary|objective|profile/i.test(skill)) return "summary";
  if (/leadership|mentoring|collaboration|communication|management|project delivery/i.test(skill))
    return "experience";
  return "skills";
}

function appendConfirmedMissing(csv: string, additions: ConfirmedMissing[]) {
  if (!additions.length) return csv;
  const data = parseResume(csv);
  const rows = data.sourceRows.map((row) => [...row]);
  const setDetails = (index: number, value: string) => {
    if (rows[index]) rows[index]![data.columns.details] = value;
  };
  for (const addition of additions) {
    const value =
      addition.section === "skills"
        ? addition.skill
        : `${addition.skill}: ${addition.description.trim()}`;
    if (!value) continue;
    const makeRow = (section: string, details: string) => {
      const row = Array.from({ length: Math.max(5, rows[0]?.length ?? 5) }, () => "");
      row[data.columns.section] = section;
      row[data.columns.details] = details;
      rows.push(row);
    };
    if (addition.section === "skills") {
      if (data.skillRows.length) {
        const rowIndex = data.skillRows[0]!;
        const current = rows[rowIndex]?.[data.columns.details] ?? "";
        setDetails(rowIndex, current ? `${current}|${value}` : value);
      } else {
        makeRow("Technical Skills", value);
      }
    } else if (addition.section === "experience" && data.jobRows.length) {
      const rowIndex = data.jobRows[0]!;
      const current = rows[rowIndex]?.[data.columns.details] ?? "";
      setDetails(rowIndex, current ? `${current}|${value}` : value);
    } else if (addition.section === "summary" && data.profileRows.summary !== undefined) {
      const rowIndex = data.profileRows.summary;
      const current = rows[rowIndex]?.[data.columns.details] ?? "";
      setDetails(rowIndex, current ? `${current} ${value}` : value);
    } else if (addition.section === "education" && data.educationRows.length) {
      const rowIndex = data.educationRows[0]!;
      const current = rows[rowIndex]?.[data.columns.details] ?? "";
      setDetails(rowIndex, current ? `${current} ${value}` : value);
    } else {
      const section =
        addition.section === "summary"
          ? "About Me"
          : addition.section === "education"
            ? "Education"
            : "Work Experience";
      makeRow(section, value);
    }
  }
  return toCsv(rows);
}

function emptySkillProgress(): MissingSkillProgress {
  return { level: "", proof: "", draft: "", proposalCsv: "", status: "pending" };
}

function skillWizardKey(
  projectId: string | undefined,
  jobText: string,
  role: string,
  company: string,
) {
  const value = [projectId ?? "draft", role, company, jobText].join("\n");
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return "vizify:tailor:missing-skills:" + (hash >>> 0).toString(36);
}

function readSkillWizardSession(key: string): SkillWizardSession {
  try {
    const saved = window.localStorage.getItem(key);
    if (saved) {
      const value = JSON.parse(saved) as Partial<SkillWizardSession>;
      if (value.key === key && value.progress && typeof value.progress === "object") {
        return {
          key,
          currentSkill: typeof value.currentSkill === "string" ? value.currentSkill : "",
          summary: value.summary === true,
          csv: typeof value.csv === "string" ? value.csv : "",
          progress: value.progress,
        };
      }
    }
  } catch {
    // The wizard still works when browser storage is unavailable.
  }
  return { key, currentSkill: "", summary: false, csv: "", progress: {} };
}

function normalize(value: string) {
  return value.toLocaleLowerCase().replace(/\s+/g, " ").trim();
}

function containsOnlyExistingWords(sourceCsv: string, proposedCsv: string) {
  try {
    const sourceWords =
      parseCsv(sourceCsv)
        .flat()
        .join(" ")
        .toLocaleLowerCase()
        .match(/[\p{L}\p{N}]+/gu) ?? [];
    const proposedWords =
      parseCsv(proposedCsv)
        .flat()
        .join(" ")
        .toLocaleLowerCase()
        .match(/[\p{L}\p{N}]+/gu) ?? [];
    const available = new Map<string, number>();
    for (const word of sourceWords) available.set(word, (available.get(word) ?? 0) + 1);
    for (const word of proposedWords) {
      const count = available.get(word) ?? 0;
      if (!count) return false;
      available.set(word, count - 1);
    }
    return true;
  } catch {
    return false;
  }
}

function inferJobFields(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const titleLine = lines.find((line) => /^(?:job title|position|role)\s*[:\-]/i.test(line));
  const companyLine = lines.find((line) => /^(?:company|organization)\s*[:\-]/i.test(line));
  const firstLine = lines[0] ?? "";
  const atMatch = firstLine.match(/^(.+?)\s+at\s+([^|,–—]+)(?:\s*[|,–—].*)?$/i);
  const parts = firstLine.split(/\s*[|–—]\s*/);
  return {
    role:
      titleLine?.replace(/^(?:job title|position|role)\s*[:\-]\s*/i, "") ??
      atMatch?.[1]?.trim() ??
      (parts.length > 1 ? parts[0] : ""),
    company:
      companyLine?.replace(/^(?:company|organization)\s*[:\-]\s*/i, "") ??
      atMatch?.[2]?.trim() ??
      (parts.length > 1 ? parts[1] : ""),
  };
}

function rewriteVerified(item: ReviewItem) {
  return (
    item.referenceValid &&
    item.quoteVerified &&
    (item.edited
      ? item.proof.trim().length >= 5
      : item.sourceNoteVerified || item.proof.trim().length >= 5)
  );
}

export default function GuidedTailorPanel({
  csv,
  css,
  layout,
  themeId,
  photo,
  projectName,
  projectId,
  resumeOptions = [],
  initialJob = null,
  signedIn,
  standalone = false,
  onUseSingleColumn,
}: {
  csv: string;
  css: string;
  layout?: "executive" | "ats";
  themeId: string | null;
  photo: string;
  projectName: string;
  projectId?: string;
  resumeOptions?: Array<{ id: string; name: string }>;
  initialJob?: {
    role: string;
    company: string;
    location: string;
    jobUrl: string | null;
    jobDescription: string;
  } | null;
  signedIn: boolean;
  standalone?: boolean;
  onUseSingleColumn?: () => void;
}) {
  const router = useRouter();
  const [baseResume, setBaseResume] = useState<{ id?: string; name: string; csv: string } | null>(
    () => (csv.trim() ? { ...(projectId ? { id: projectId } : {}), name: projectName, csv } : null),
  );
  const [step, setStep] = useState<Step>("job");
  const [source, setSource] = useState<"url" | "text">("text");
  const [jobUrl, setJobUrl] = useState(initialJob?.jobUrl ?? "");
  const [jobText, setJobText] = useState(initialJob?.jobDescription ?? "");
  const [role, setRole] = useState(initialJob?.role ?? "");
  const [company, setCompany] = useState(initialJob?.company ?? "");
  const [location, setLocation] = useState(initialJob?.location ?? "");
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [requirementDetails, setRequirementDetails] = useState<JobRequirement[]>([]);
  const [decisions, setDecisions] = useState<Record<string, SkillDecision>>({});
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [tailorSessionId, setTailorSessionId] = useState("");
  const [quotaLoading, setQuotaLoading] = useState(signedIn);
  const [showTailorUpgrade, setShowTailorUpgrade] = useState(false);
  const [showApiKeyEntry, setShowApiKeyEntry] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [apiKeyError, setApiKeyError] = useState("");
  const [byokApiKey, setByokApiKey] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [processStage, setProcessStage] = useState(1);
  const [analysisRetryAvailable, setAnalysisRetryAvailable] = useState(false);
  const [tailoring, setTailoring] = useState(false);
  const [applying, setApplying] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [savingTracker, setSavingTracker] = useState(false);
  const [error, setError] = useState("");
  const [proposal, setProposal] = useState<TailorProposal | null>(null);
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);
  const [undoReviewItems, setUndoReviewItems] = useState<ReviewItem[] | null>(null);
  const [priorityDecision, setPriorityDecision] = useState<"pending" | "accepted" | "rejected">(
    "pending",
  );
  const [reviewTab, setReviewTab] = useState<"changes" | "posting">("changes");
  const [reviewView, setReviewView] = useState<"diff" | "final" | "original">("diff");
  const [confirmedMissing, setConfirmedMissing] = useState<ConfirmedMissing[]>([]);
  const [skippedMissing, setSkippedMissing] = useState<string[]>([]);
  const [confirmingMissing, setConfirmingMissing] = useState<string | null>(null);
  const [confirmMissingText, setConfirmMissingText] = useState("");
  const [missingUndo, setMissingUndo] = useState<{
    confirmed: ConfirmedMissing[];
    skipped: string[];
  } | null>(null);
  const [missingToast, setMissingToast] = useState<{ message: string; undoId?: string } | null>(
    null,
  );
  const [activeGhostSkill, setActiveGhostSkill] = useState<string | null>(null);
  const [reviewReqTab, setReviewReqTab] = useState<"missing" | "partial" | "matched">("missing");
  const [mobileResultsTab, setMobileResultsTab] = useState<"match" | "resume">("resume");
  const [activeMissingSkill, setActiveMissingSkill] = useState("");
  const [missingExperienceDescription, setMissingExperienceDescription] = useState("");
  const [atsOpen, setAtsOpen] = useState(false);
  const [finalAtsOpen, setFinalAtsOpen] = useState(false);
  const [atsUndoCsv, setAtsUndoCsv] = useState<string | null>(null);
  const [atsPdfResult, setAtsPdfResult] = useState<{
    key: string;
    metrics: ExportedPdfMetrics;
  } | null>(null);
  const [pageEstimate, setPageEstimate] = useState<{
    key: string;
    count: number | null;
  } | null>(null);
  const [atsPdfLoading, setAtsPdfLoading] = useState(false);
  const [atsPdfErrorState, setAtsPdfErrorState] = useState<{
    key: string;
    message: string;
  } | null>(null);
  const [atsContactOpen, setAtsContactOpen] = useState(false);
  const [atsContactField, setAtsContactField] = useState<"phone" | "email">("phone");
  const [atsContactDraft, setAtsContactDraft] = useState("");
  const [resumePdfPromptJob, setResumePdfPromptJob] = useState<{
    kind: "no_job" | "not_on_board" | "on_board";
    id?: string;
    status?: string;
  }>({ kind: "no_job" });
  const resumePdfPrompt = useFirstResumePdfPrompt(signedIn);
  const [atsShortenFlow, setAtsShortenFlow] = useState(false);
  const [atsShortenProposal, setAtsShortenProposal] = useState<{
    csv: string;
    text: string;
  } | null>(null);
  const [mustHaveRetrying, setMustHaveRetrying] = useState(false);
  const [confirmUnverified, setConfirmUnverified] = useState(false);
  const [finalCsv, setFinalCsv] = useState("");
  const [saveName, setSaveName] = useState("");
  const [savedProjectId, setSavedProjectId] = useState("");
  const [trackedJobId, setTrackedJobId] = useState("");
  const [showTrackerUpgrade, setShowTrackerUpgrade] = useState(false);
  const [askTruOpen, setAskTruOpen] = useState(false);
  const [askTruPinnedLine, setAskTruPinnedLine] = useState("");
  const [askTruInitialGap, setAskTruInitialGap] = useState<{
    id: number;
    skill: string;
    level: "Yes" | "A little" | "No";
    description: string;
  } | null>(null);
  const [skillWizardOpen, setSkillWizardOpen] = useState(false);
  const [skillWizardDrafting, setSkillWizardDrafting] = useState("");
  const skillWizardSessionKey = skillWizardKey(projectId, jobText, role, company);
  const [skillWizardSession, setSkillWizardSession] = useState<SkillWizardSession>(() =>
    readSkillWizardSession(
      skillWizardKey(
        projectId,
        initialJob?.jobDescription ?? "",
        initialJob?.role ?? "",
        initialJob?.company ?? "",
      ),
    ),
  );
  const [highlightedLine, setHighlightedLine] = useState("");
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeImportStage, setResumeImportStage] = useState("");
  const [resumeUploadError, setResumeUploadError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [resumeDialogOpen, setResumeDialogOpen] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);
  const resumeFileInput = useRef<HTMLInputElement>(null);
  const atsPdfInput = useRef<HTMLInputElement>(null);
  const jobTextArea = useRef<HTMLTextAreaElement>(null);
  const activeRequest = useRef<AbortController | null>(null);
  const mustHaveRetryFor = useRef("");
  const tailorIdempotencyKey = useRef("");
  const inferredFields = useRef({ role: "", company: "" });
  const activeBaseCsv = baseResume?.csv ?? "";
  const draftKey = "vizify:tailor:jd";
  const noFreeTailors = Boolean(quota && !quota.unlimited && quota.remaining === 0 && !byokApiKey);
  const creditsBlocked = !byokApiKey && (quotaLoading || noFreeTailors);

  useEffect(() => {
    if (!confirmUnverified) return;
    const dialog = document.getElementById("unverified-title")?.parentElement;
    dialog?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "center",
    });
  }, [confirmUnverified]);

  useEffect(() => {
    const timer = window.setTimeout(
      () => setSkillWizardSession(readSkillWizardSession(skillWizardSessionKey)),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [skillWizardSessionKey]);

  useEffect(() => {
    if (skillWizardSession.key !== skillWizardSessionKey) return;
    try {
      window.localStorage.setItem(skillWizardSessionKey, JSON.stringify(skillWizardSession));
    } catch {
      // Keep wizard progress in memory if browser storage is unavailable.
    }
  }, [skillWizardSession, skillWizardSessionKey]);

  useEffect(() => {
    if (!confirmingMissing) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setConfirmingMissing(null);
      setConfirmMissingText("");
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [confirmingMissing]);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    void fetch("/api/tailor/quota")
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as QuotaInfo | null;
        if (response.ok && body && !cancelled)
          setQuota({
            ...body,
            remaining: body.balance ?? body.remaining,
            balance: body.balance ?? body.remaining,
            limit: 3,
            unlimited: false,
          });
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setQuotaLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  useEffect(() => {
    try {
      const stored = window.sessionStorage.getItem("vizify:tailor:session");
      if (stored) window.setTimeout(() => setTailorSessionId(stored), 0);
    } catch {
      /* session storage is optional */
    }
  }, []);

  useEffect(() => {
    let draft: string | null = null;
    try {
      draft = window.localStorage.getItem(draftKey);
    } catch {
      // The form still works when local storage is unavailable.
    }
    const timer = window.setTimeout(() => {
      if (draft !== null) setJobText(draft);
      setDraftLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [draftKey]);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      window.localStorage.setItem(draftKey, jobText);
    } catch {
      // Keep the in-memory draft when storage is full or disabled.
    }
  }, [draftKey, draftLoaded, jobText]);

  useEffect(() => {
    const element = jobTextArea.current;
    if (!element || source !== "text") return;
    element.style.height = "320px";
    element.style.height = `${Math.min(480, Math.max(320, element.scrollHeight))}px`;
  }, [jobText, source]);

  useEffect(() => {
    if (!jobText.trim()) return;
    const inferred = inferJobFields(jobText);
    setRole((value) =>
      inferred.role && (!value || value === inferredFields.current.role) ? inferred.role : value,
    );
    setCompany((value) =>
      inferred.company && (!value || value === inferredFields.current.company)
        ? inferred.company
        : value,
    );
    inferredFields.current = inferred;
  }, [jobText]);

  const hasPriorityChanges = Boolean(
    proposal &&
    (!proposal.priority.verified ||
      proposal.priority.bulletOrder.length > 0 ||
      proposal.priority.skillOrder.some(
        (skill, index) => skill !== parseResume(activeBaseCsv).skills[index],
      )),
  );
  const hasUnverifiedPriority = Boolean(
    proposal && !proposal.priority.verified && priorityDecision !== "rejected",
  );
  const unresolvedUnverified = reviewItems.filter(
    (item) => item.decision !== "rejected" && !rewriteVerified(item),
  );
  const unresolvedCount = unresolvedUnverified.length + Number(hasUnverifiedPriority);
  const reviewPreviewCsv = useMemo(() => {
    if (!proposal) return activeBaseCsv;
    return applyVerifiedTailorChanges({
      baseCsv: activeBaseCsv,
      jobText,
      rewrites: reviewItems
        .filter((item) => item.decision === "accepted" && rewriteVerified(item))
        .map((item) => ({
          experienceId: item.experienceId,
          bulletIndex: item.bulletIndex,
          original: item.original,
          suggested: item.suggested,
          postingQuote: item.postingQuote,
          sourceNote: item.sourceNote,
          proof: item.proof,
          edited: item.edited,
        })),
      bulletOrder:
        priorityDecision === "accepted" && proposal.priority.verified
          ? proposal.priority.bulletOrder
          : [],
      skillOrder:
        priorityDecision === "accepted" &&
        proposal.priority.verified &&
        proposal.priority.skillOrder.some(
          (skill, index) => skill !== parseResume(activeBaseCsv).skills[index],
        )
          ? proposal.priority.skillOrder
          : null,
    });
  }, [activeBaseCsv, jobText, priorityDecision, proposal, reviewItems]);
  const confirmedPreviewCsv = useMemo(
    () => appendConfirmedMissing(reviewPreviewCsv, confirmedMissing),
    [confirmedMissing, reviewPreviewCsv],
  );
  const tailorPreviewCss = `${css}
html body .resume ul.r-skills,
html body .resume ul.r-skills--categorized {
  display: block !important;
  columns: 1 !important;
  column-count: 1 !important;
  column-gap: 0 !important;
  padding: 0 !important;
  list-style: none !important;
}
html body .resume ul.r-skills > li,
html body .resume ul.r-skills--categorized > li {
  display: inline !important;
  width: auto !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
  color: inherit !important;
  list-style: none !important;
  white-space: normal !important;
}
html body .resume ul.r-skills > li:not(:last-child)::after,
html body .resume ul.r-skills--categorized > li:not(:last-child)::after {
  content: " · " !important;
  color: #64748b !important;
}
`;
  const buildTailorDocument = useCallback(
    (resumeCsv: string) => buildResumeDocument(resumeCsv, tailorPreviewCss, photo, layout),
    [layout, photo, tailorPreviewCss],
  );
  const originalPreview = useMemo(
    () => buildTailorDocument(activeBaseCsv),
    [activeBaseCsv, buildTailorDocument],
  );
  const finalReviewPreview = useMemo(
    () => buildTailorDocument(confirmedPreviewCsv),
    [buildTailorDocument, confirmedPreviewCsv],
  );
  const matchCsv = step === "final" ? finalCsv : confirmedPreviewCsv;
  const sampleSections = useMemo(() => getResumeSampleSections(activeBaseCsv), [activeBaseCsv]);
  const sampleDataBlocksTailoring = sampleSections.length > 0;
  const requirements = useMemo(
    () =>
      !sampleDataBlocksTailoring && matchCsv.trim()
        ? matchRequirements(
            requirementDetails.length ? requirementDetails : requiredSkills,
            matchCsv,
          )
        : [],
    [matchCsv, requiredSkills, requirementDetails, sampleDataBlocksTailoring],
  );
  const matched = requirements.filter((item) => item.status === "matched");
  const learningOnly = requirements.filter((item) => item.status === "learning");
  const missing = requirements.filter((item) => item.status === "missing");
  const acceptedChangeCount =
    reviewItems.filter((item) => item.decision === "accepted" && rewriteVerified(item)).length +
    confirmedMissing.length +
    Number(
      priorityDecision === "accepted" && Boolean(proposal?.priority.verified && hasPriorityChanges),
    );
  const matchScore = calculateMatchScore(requirements);
  const baseMatchScore = useMemo(
    () =>
      sampleDataBlocksTailoring
        ? 0
        : calculateMatchScore(
            matchRequirements(
              requirementDetails.length ? requirementDetails : requiredSkills,
              activeBaseCsv,
            ),
          ),
    [activeBaseCsv, requiredSkills, requirementDetails, sampleDataBlocksTailoring],
  );
  const mustHaveSkills = useMemo(
    () =>
      requirementDetails.length
        ? requirementDetails
            .filter((requirement) => requirement.type === "must-have")
            .map((requirement) => requirement.term)
        : identifyMustHaveSkills(requiredSkills, jobText),
    [jobText, requiredSkills, requirementDetails],
  );
  const activeMissing = [
    ...missing.filter(
      (item) => !skippedMissing.includes(item.skill) && mustHaveSkills.includes(item.skill),
    ),
    ...missing.filter(
      (item) => !skippedMissing.includes(item.skill) && !mustHaveSkills.includes(item.skill),
    ),
  ];
  const wizardSkills = useMemo<MissingSkillItem[]>(() => {
    const mustHave = new Set(mustHaveSkills.map(normalize));
    return [...missing]
      .map((item, index) => ({
        skill: item.skill,
        mustHave: mustHave.has(normalize(item.skill)),
        index,
      }))
      .sort((a, b) => Number(b.mustHave) - Number(a.mustHave) || a.index - b.index)
      .map(({ skill, mustHave: isMustHave }) => ({ skill, mustHave: isMustHave }));
  }, [missing, mustHaveSkills]);
  const wizardIndex = skillWizardSession.summary
    ? wizardSkills.length
    : Math.max(
        0,
        wizardSkills.findIndex(({ skill }) => skill === skillWizardSession.currentSkill),
      );
  const wizardCsv = skillWizardSession.csv || reviewPreviewCsv || activeBaseCsv;
  const wizardNewScore = sampleDataBlocksTailoring
    ? 0
    : calculateMatchScore(
        matchRequirements(
          requirementDetails.length ? requirementDetails : requiredSkills,
          wizardCsv,
        ),
      );
  const wizardAddedCount = wizardSkills.filter(
    ({ skill }) => skillWizardSession.progress[skill]?.status === "added",
  ).length;
  const wizardSkippedCount = wizardSkills.filter(
    ({ skill }) => skillWizardSession.progress[skill]?.status === "skipped",
  ).length;
  const currentResumeCsv =
    reviewView === "original" ? activeBaseCsv : step === "final" ? finalCsv : confirmedPreviewCsv;
  const currentResume = useMemo(
    () => (currentResumeCsv.trim() ? parseResume(currentResumeCsv) : null),
    [currentResumeCsv],
  );
  const atsCsvToCheck = step === "final" ? finalCsv : confirmedPreviewCsv;
  const atsVerificationKey = JSON.stringify([atsCsvToCheck, css, photo, layout]);
  const pageEstimateKey = JSON.stringify([currentResumeCsv, css, photo, layout]);
  const estimatedPageCount = pageEstimate?.key === pageEstimateKey ? pageEstimate.count : null;
  const atsPdfError = atsPdfErrorState?.key === atsVerificationKey ? atsPdfErrorState.message : "";
  function setAtsPdfError(message: string) {
    setAtsPdfErrorState(message ? { key: atsVerificationKey, message } : null);
  }
  const checkedPdf = atsPdfResult?.key === atsVerificationKey ? atsPdfResult.metrics : undefined;
  const atsReport = useMemo(() => {
    if (!atsCsvToCheck.trim()) return null;
    const html = buildResumeDocument(atsCsvToCheck, css, photo, layout);
    return checkAtsReadiness({
      csv: atsCsvToCheck,
      css,
      documentHtml: html,
      requiredSkills,
      mustHaveSkills,
      jobText,
      exportedPdf: checkedPdf,
      singleColumnLayout: isSingleColumnLayout(css),
    });
  }, [atsCsvToCheck, checkedPdf, css, jobText, layout, mustHaveSkills, photo, requiredSkills]);
  const atsSummary = useMemo(() => summarizeAtsReadiness(atsReport?.checks ?? []), [atsReport]);
  const singleColumnCheck = atsReport?.checks.find((check) => check.id === "single-column-layout");
  const pdfContactCheck = atsReport?.checks.find((check) => check.id === "contact-details");
  useEffect(() => {
    let current = true;
    if (!currentResumeCsv.trim())
      return () => {
        current = false;
      };
    void measureRenderedA4PageCount(buildTailorDocument(currentResumeCsv))
      .then((pageCount) => {
        if (current) setPageEstimate({ key: pageEstimateKey, count: pageCount });
      })
      .catch(() => {
        if (current) setPageEstimate({ key: pageEstimateKey, count: null });
      });
    return () => {
      current = false;
    };
  }, [buildTailorDocument, currentResumeCsv, pageEstimateKey]);
  useEffect(() => {
    if (!atsOpen || mustHaveSkills.length || !jobText.trim()) return;
    if (mustHaveRetryFor.current === jobText) return;
    mustHaveRetryFor.current = jobText;
    let cancelled = false;
    setMustHaveRetrying(true);
    void fetch("/api/tailor/analyze-job", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobText,
        title: role,
        company,
        jobUrl: jobUrl.trim() || null,
        ...(byokApiKey ? { apiKey: byokApiKey } : {}),
      }),
    })
      .then(async (response) => {
        const body = (await response.json().catch(() => null)) as {
          skills?: unknown;
          requirements?: unknown;
        } | null;
        if (!response.ok || !Array.isArray(body?.skills) || cancelled) return;
        const skills = body.skills.filter(
          (skill): skill is string => typeof skill === "string" && skill.trim().length > 0,
        );
        if (skills.length) setRequiredSkills(skills);
        if (Array.isArray(body.requirements))
          setRequirementDetails(body.requirements as JobRequirement[]);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setMustHaveRetrying(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    atsOpen,
    byokApiKey,
    company,
    jobText,
    jobUrl,
    mustHaveSkills.length,
    requiredSkills.length,
    role,
  ]);
  const upToMatchScore = useMemo(() => {
    if (sampleDataBlocksTailoring) return 0;
    if (!proposal) return matchScore;
    const csv = applyVerifiedTailorChanges({
      baseCsv: activeBaseCsv,
      jobText,
      rewrites: reviewItems.filter(rewriteVerified).map((item) => ({
        experienceId: item.experienceId,
        bulletIndex: item.bulletIndex,
        original: item.original,
        suggested: item.suggested,
        postingQuote: item.postingQuote,
        sourceNote: item.sourceNote,
        proof: item.proof,
        edited: item.edited,
      })),
      bulletOrder: proposal.priority.verified ? proposal.priority.bulletOrder : [],
      skillOrder: proposal.priority.verified ? proposal.priority.skillOrder : null,
    });
    return calculateMatchScore(
      matchRequirements(requirementDetails.length ? requirementDetails : requiredSkills, csv),
    );
  }, [
    activeBaseCsv,
    jobText,
    matchScore,
    proposal,
    requiredSkills,
    requirementDetails,
    reviewItems,
    sampleDataBlocksTailoring,
  ]);
  const unverifiedLeftOut =
    reviewItems.filter((item) => !rewriteVerified(item) && item.decision !== "accepted").length +
    Number(Boolean(proposal && !proposal.priority.verified));
  const stepLabels: Array<{ id: Step; label: string }> = [
    { id: "job", label: "Job posting" },
    { id: "review", label: "Review changes" },
    { id: "final", label: "Final check" },
  ];

  useEffect(() => {
    if (resumeDialogOpen) wakeResumeParser();
  }, [resumeDialogOpen]);

  async function loadBaseResume(value: string) {
    if (value === "upload") {
      resumeFileInput.current?.click();
      return;
    }
    if (!value) return;
    setResumeLoading(true);
    setResumeUploadError("");
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(value)}`);
      const body = (await response.json()) as {
        id?: string;
        name?: string;
        csv?: string;
        error?: string;
      };
      if (!response.ok || !body.id || !body.csv)
        throw new Error(body.error ?? "Could not load this resume.");
      setBaseResume({ id: body.id, name: body.name ?? "Resume", csv: body.csv });
      setFinalCsv("");
      setProposal(null);
      setReviewItems([]);
    } catch (cause) {
      setResumeUploadError(cause instanceof Error ? cause.message : "Could not load this resume.");
    } finally {
      setResumeLoading(false);
    }
  }

  async function importBaseResume(file: File) {
    if (!file) return;
    setResumeUploadError("");
    setResumeImportStage("Preparing upload…");
    setResumeLoading(true);
    try {
      const imported = await importResumeFile(file, {
        includeOriginalDocument: false,
        onProgress: setResumeImportStage,
      });
      let name = file.name.replace(/\.[^.]+$/, "").trim() || "Uploaded Resume";
      try {
        name = parseResume(imported.csv).profile.name.trim() || name;
      } catch {
        // The resume can still be used even when its name is not parseable.
      }
      setBaseResume({ name, csv: imported.csv });
      setResumeDialogOpen(false);
      setFinalCsv("");
      setProposal(null);
      setReviewItems([]);
    } catch (cause) {
      setResumeUploadError(
        cause instanceof Error ? cause.message : "Could not import this resume.",
      );
    } finally {
      setResumeLoading(false);
      setResumeImportStage("");
    }
  }

  async function handleResumeFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) await importBaseResume(file);
  }

  function handleTailorButton() {
    if (noFreeTailors && !byokApiKey) {
      setShowTailorUpgrade(true);
      return;
    }
    void analyzeJob();
  }

  async function analyzeJob() {
    if (sampleDataBlocksTailoring) return;
    if (noFreeTailors && !byokApiKey) {
      setShowTailorUpgrade(true);
      return;
    }
    if (!activeBaseCsv.trim()) {
      setError("Upload or choose a resume before analyzing this job.");
      return;
    }
    setError("");
    setAnalysisRetryAvailable(false);
    setProcessStage(1);
    setAnalyzing(true);
    const controller = new AbortController();
    activeRequest.current = controller;
    let text = source === "text" ? jobText.trim() : "";
    let pageTitle = source === "text" ? role : "";
    let pageCompany = source === "text" ? company : "";
    try {
      if (source === "url") {
        const fetchResponse = await fetch("/api/fetch-job-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: jobUrl.trim() }),
          signal: controller.signal,
        });
        const fetched = (await fetchResponse.json()) as {
          title?: string;
          company?: string;
          text?: string;
          error?: string;
        };
        if (!fetchResponse.ok || !fetched.text)
          throw new Error(fetched.error ?? "Could not import this job posting.");
        text = fetched.text;
        pageTitle = fetched.title ?? "";
        pageCompany = fetched.company ?? "";
        setJobText(text);
        setRole(pageTitle);
        setCompany(pageCompany);
        setSource("text");
      }
      const response = await fetch("/api/tailor/analyze-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobText: text,
          title: pageTitle,
          company: pageCompany,
          jobUrl: jobUrl.trim() || null,
          ...(byokApiKey ? { apiKey: byokApiKey } : {}),
        }),
        signal: controller.signal,
      });
      const body = (await response.json()) as {
        role?: string;
        company?: string;
        skills?: string[];
        requirements?: JobRequirement[];
        location?: string;
        text?: string;
        jobUrl?: string | null;
        error?: string;
      };
      if (!response.ok || !body.text || !body.skills?.length) {
        throw new Error(body.error ?? "Could not analyze this job posting.");
      }
      setProcessStage(2);
      const analyzedRole = body.role ?? "";
      const analyzedCompany = body.company ?? "";
      const analyzedSkills = matchRequirements(body.skills, activeBaseCsv);
      await new Promise((resolve) => window.setTimeout(resolve, 450));
      if (controller.signal.aborted) return;
      setRole(analyzedRole);
      setCompany(analyzedCompany);
      setLocation(body.location ?? "");
      setJobText(body.text);
      setJobUrl(body.jobUrl ?? (jobUrl.trim() || ""));
      setRequiredSkills(body.skills);
      setRequirementDetails(body.requirements ?? []);
      setSource("text");
      setAnalysisRetryAvailable(false);
      await generateProposal({
        role: analyzedRole,
        company: analyzedCompany,
        jobText: body.text,
        requiredSkills: body.skills,
        missingSkills: analyzedSkills
          .filter((item) => item.status === "missing")
          .map(({ skill }) => ({ skill, used: false, proof: "" })),
      });
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      if (text.length >= 20) {
        setJobText(text);
        setRole(pageTitle);
        setCompany(pageCompany);
        setSource("text");
        setAnalysisRetryAvailable(true);
      }
      setError(cause instanceof Error ? cause.message : "Could not analyze this job posting.");
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null;
      setAnalyzing(false);
    }
  }

  async function generateProposal(input?: ProposalInput) {
    if (sampleDataBlocksTailoring) return;
    if (noFreeTailors && !byokApiKey) {
      setShowTailorUpgrade(true);
      return;
    }
    if (!signedIn) {
      const next = projectId ? `/tailor?projectId=${encodeURIComponent(projectId)}` : "/tailor";
      router.push(
        `/sign-in?${new URLSearchParams({ next, returnTo: "/tailor", reason: "tailor_requires_sign_in" })}`,
      );
      return;
    }
    const proposalInput = input ?? {
      role,
      company,
      jobText,
      requiredSkills,
      missingSkills: missing.map(({ skill }) => ({
        skill,
        used: decisions[skill]?.used === true,
        proof: decisions[skill]?.used ? decisions[skill]!.proof.trim() : "",
      })),
    };
    setError("");
    setProcessStage(3);
    setTailoring(true);
    const controller = new AbortController();
    activeRequest.current = controller;
    try {
      if (!tailorIdempotencyKey.current) tailorIdempotencyKey.current = crypto.randomUUID();
      const response = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(baseResume?.id ? { projectId: baseResume.id } : {}),
          csv: activeBaseCsv,
          role: proposalInput.role,
          company: proposalInput.company,
          jobText: proposalInput.jobText,
          requiredSkills: proposalInput.requiredSkills,
          missingSkills: proposalInput.missingSkills,
          idempotencyKey: tailorIdempotencyKey.current,
          ...(byokApiKey ? { apiKey: byokApiKey } : {}),
        }),
        signal: controller.signal,
      });
      const body = (await response.json()) as {
        proposal?: TailorProposal;
        error?: string;
        code?: string;
        balance?: number;
        sessionId?: string;
      };
      if (response.status === 402 && body.code === "NO_CREDITS") {
        tailorIdempotencyKey.current = "";
        if (typeof body.balance === "number")
          setQuota((current) => ({
            limit: 3,
            used: current?.used ?? 0,
            remaining: body.balance!,
            unlimited: false,
            totalUsed: current?.totalUsed ?? 0,
            balance: body.balance,
          }));
        setShowTailorUpgrade(true);
        return;
      }
      if (!response.ok) tailorIdempotencyKey.current = "";
      if (!response.ok || !body.proposal)
        throw new Error(body.error ?? "Could not create a Tailor proposal.");
      tailorIdempotencyKey.current = "";
      if (typeof body.balance === "number")
        setQuota((current) => ({
          limit: 3,
          used: current?.used ?? 0,
          remaining: body.balance!,
          unlimited: false,
          totalUsed: current?.totalUsed ?? 0,
          balance: body.balance,
        }));
      if (body.sessionId) {
        setTailorSessionId(body.sessionId);
        try {
          window.sessionStorage.setItem("vizify:tailor:session", body.sessionId);
        } catch {
          /* optional */
        }
      }
      const nextItems = body.proposal.rewrites.map((item) => ({
        ...item,
        initialSuggested: item.suggested,
        proof: "",
        edited: false,
        editing: false,
        editDraft: item.suggested,
        proofOpen: false,
        decision: "pending" as const,
      }));
      setProposal(body.proposal);
      setReviewItems(nextItems);
      setUndoReviewItems(null);
      setPriorityDecision("pending");
      setReviewTab("changes");
      setReviewView("diff");
      setConfirmUnverified(false);
      setStep("review");
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === "AbortError") return;
      setError(cause instanceof Error ? cause.message : "Could not create a Tailor proposal.");
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null;
      setTailoring(false);
    }
  }

  function updateReviewItem(id: string, patch: Partial<ReviewItem>) {
    setUndoReviewItems(reviewItems);
    setReviewItems((items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function acceptAllVerified() {
    setUndoReviewItems(reviewItems);
    setReviewItems((items) =>
      items.map((item) => (rewriteVerified(item) ? { ...item, decision: "accepted" } : item)),
    );
  }

  function jumpToGhost(skill: string) {
    setReviewView("diff");
    setActiveGhostSkill(skill);
    window.setTimeout(() => {
      document.getElementById(`ghost-${encodeURIComponent(skill)}`)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center",
      });
    }, 40);
  }

  function stepMissing(direction: -1 | 1) {
    const active = missing
      .filter((item) => !skippedMissing.includes(item.skill))
      .sort(
        (a, b) =>
          Number(mustHaveSkills.includes(b.skill)) - Number(mustHaveSkills.includes(a.skill)),
      );
    if (!active.length) return;
    const current = active.findIndex((item) => item.skill === activeGhostSkill);
    const next =
      current < 0
        ? direction > 0
          ? 0
          : active.length - 1
        : (current + direction + active.length) % active.length;
    jumpToGhost(active[next]!.skill);
  }

  function confirmMissingSkill(skill: string, description: string) {
    const next = [
      ...confirmedMissing,
      { id: `user-${Date.now()}`, skill, description, section: sectionForMissingSkill(skill) },
    ];
    setMissingUndo({ confirmed: confirmedMissing, skipped: skippedMissing });
    setUndoReviewItems(null);
    setConfirmedMissing(next);
    setSkippedMissing((items) => items.filter((item) => item !== skill));
    setConfirmingMissing(null);
    setConfirmMissingText("");
    setMissingToast({ message: `Added ${skill} to your resume & PDF` });
    window.setTimeout(() => setMissingToast((current) => (current?.undoId ? current : null)), 4800);
    const remaining = missing
      .filter((item) => item.skill !== skill && !skippedMissing.includes(item.skill))
      .sort(
        (a, b) =>
          Number(mustHaveSkills.includes(b.skill)) - Number(mustHaveSkills.includes(a.skill)),
      );
    if (remaining[0]) jumpToGhost(remaining[0].skill);
    else {
      setActiveGhostSkill(null);
      window.setTimeout(() => {
        const target = [
          ...document.querySelectorAll<HTMLElement>(".tailor-resume-sheet [data-resume-line]"),
        ].find((element) => (element.textContent ?? "").includes(skill));
        target?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    }
  }

  function skipMissingSkill(skill: string) {
    setMissingUndo({ confirmed: confirmedMissing, skipped: skippedMissing });
    setUndoReviewItems(null);
    const next = [...skippedMissing, skill];
    setSkippedMissing(next);
    setConfirmingMissing(null);
    setConfirmMissingText("");
    setMissingToast({ message: `Skipped ${skill} — left off resume & PDF`, undoId: skill });
    window.setTimeout(
      () => setMissingToast((current) => (current?.undoId === skill ? null : current)),
      4800,
    );
    const remaining = missing
      .filter((item) => item.skill !== skill && !next.includes(item.skill))
      .sort(
        (a, b) =>
          Number(mustHaveSkills.includes(b.skill)) - Number(mustHaveSkills.includes(a.skill)),
      );
    if (remaining[0]) jumpToGhost(remaining[0].skill);
    else setActiveGhostSkill(null);
  }

  function removeConfirmedMissing(id: string) {
    setMissingUndo({ confirmed: confirmedMissing, skipped: skippedMissing });
    setUndoReviewItems(null);
    const removed = confirmedMissing.find((item) => item.id === id);
    setConfirmedMissing((items) => items.filter((item) => item.id !== id));
    if (removed) {
      setMissingToast({ message: `Removed ${removed.skill} from your resume & PDF` });
      jumpToGhost(removed.skill);
    }
  }

  function undoMissingAction() {
    if (missingToast?.undoId) {
      const skill = missingToast.undoId;
      setSkippedMissing((items) => items.filter((item) => item !== skill));
      setMissingUndo(null);
      setMissingToast(null);
      jumpToGhost(skill);
      return;
    }
    if (!missingUndo) return;
    setConfirmedMissing(missingUndo.confirmed);
    setSkippedMissing(missingUndo.skipped);
    setMissingUndo(null);
    setMissingToast({ message: "Undid last action" });
  }

  function undoReviewChange() {
    if (!undoReviewItems) return;
    setReviewItems(undoReviewItems);
    setUndoReviewItems(null);
  }

  async function continueToFinal() {
    if (sampleDataBlocksTailoring) return;
    if (unresolvedCount && !confirmUnverified) {
      setConfirmUnverified(true);
      return;
    }
    const acceptedRewrites = reviewItems.filter(
      (item) => item.decision === "accepted" && rewriteVerified(item),
    );
    const applyBody = {
      ...(baseResume?.id ? { projectId: baseResume.id } : {}),
      baseCsv: activeBaseCsv,
      jobText,
      rewrites: acceptedRewrites.map((item) => ({
        experienceId: item.experienceId,
        bulletIndex: item.bulletIndex,
        original: item.original,
        suggested: item.suggested,
        postingQuote: item.postingQuote,
        sourceNote: item.sourceNote,
        proof: item.proof,
        edited: item.edited,
      })),
      bulletOrder:
        priorityDecision === "accepted" && proposal?.priority.verified
          ? proposal.priority.bulletOrder
          : [],
      skillOrder:
        priorityDecision === "accepted" &&
        proposal?.priority.verified &&
        proposal.priority.skillOrder.some(
          (skill, index) => skill !== parseResume(activeBaseCsv).skills[index],
        )
          ? proposal.priority.skillOrder
          : null,
    };
    setError("");
    setApplying(true);
    try {
      const response = await fetch("/api/tailor/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(applyBody),
      });
      const body = (await response.json()) as { csv?: string; error?: string };
      if (!response.ok || !body.csv)
        throw new Error(body.error ?? "Could not build the final tailored copy.");
      setFinalCsv(appendConfirmedMissing(body.csv, confirmedMissing));
      setSaveName(
        `${role || projectName || "Tailored Resume"}${company ? ` - ${company}` : ""}`.slice(
          0,
          100,
        ),
      );
      setConfirmUnverified(false);
      setReviewView("final");
      setStep("final");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not build the final tailored copy.");
    } finally {
      setApplying(false);
    }
  }

  async function saveTailoredCopy(): Promise<string | null> {
    setError("");
    setSavingProject(true);
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: saveName.trim() || "Tailored Resume",
          view: "resume",
          csv: finalCsv,
          css,
          themeId,
          ...(photo.startsWith("data:image/jpeg;base64,") ? { photo } : {}),
        }),
      });
      const body = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !body.id)
        throw new Error(body.error ?? "Could not save the tailored resume.");
      setSavedProjectId(body.id);
      return body.id;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the tailored resume.");
      return null;
    } finally {
      setSavingProject(false);
    }
  }

  async function saveToTracker(): Promise<boolean> {
    setError("");
    setSavingTracker(true);
    try {
      const resumeProjectId = savedProjectId || (await saveTailoredCopy());
      if (!resumeProjectId) return false;
      const response = await fetch("/api/tracker/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: role || "Target role",
          company,
          location,
          jobUrl: jobUrl || null,
          jobDescription: jobText,
          matchScore,
          missingSkills: missing.map((item) => item.skill),
          resumeProjectId,
          resumeVersion: saveName.trim(),
        }),
      });
      const body = (await response.json()) as { id?: string; error?: string; code?: string };
      if (response.status === 402 && body.code === "TRACKER_LIMIT") {
        setShowTrackerUpgrade(true);
        return false;
      }
      if (!response.ok || !body.id)
        throw new Error(body.error ?? "Could not save this job to the tracker.");
      setTrackedJobId(body.id);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this job to the tracker.");
      return false;
    } finally {
      setSavingTracker(false);
    }
  }

  function acceptChatProposal(nextCsv: string) {
    setFinalCsv(nextCsv);
    setSaveName(
      `${role || projectName || "Tailored Resume"}${company ? ` - ${company}` : ""}`.slice(0, 100),
    );
    setReviewView("final");
    setStep("final");
  }

  const busy = analyzing || tailoring;
  const resultsLayout = step === "review" || step === "final";
  const shellClass = standalone
    ? `min-h-screen w-full min-w-0 overflow-x-clip bg-[#f6f6f3] text-[#14181f] ${resultsLayout ? "px-3 pb-4 sm:px-6 sm:pb-6" : "px-4 pb-7 sm:px-7 sm:pb-10"}`
    : resultsLayout
      ? "m-4 min-h-0 min-w-0 overflow-x-clip rounded-[20px] bg-[#f6f6f3] p-1 text-[#14181f] sm:p-2"
      : `m-4 min-h-0 min-w-0 overflow-x-clip rounded-[20px] border border-[#e5e5df] bg-[#f6f6f3] p-4 text-[#14181f] sm:p-6`;

  function downloadCsv() {
    const blob = new Blob([finalCsv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${(saveName || "tailored-resume").replace(/[^a-z0-9-_]+/gi, "-")}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const moreMenu = (
    <details className="group relative">
      <summary
        aria-label="More actions"
        className="flex size-[38px] cursor-pointer list-none items-center justify-center rounded-[10px] border border-[#deded7] bg-white text-[#344b56] hover:bg-[#f8f9f8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
      >
        <MoreHorizontal className="size-5" />
      </summary>
      <div className="absolute right-0 z-30 mt-2 grid min-w-44 gap-1 rounded-xl border border-[#d3dfdc] bg-white p-2 shadow-lg">
        <button
          type="button"
          disabled={!finalCsv || savingProject || Boolean(savedProjectId)}
          onClick={saveTailoredCopy}
          className="rounded-lg px-3 py-2 text-left text-sm text-[#344b56] hover:bg-[#f5f8f6] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {savedProjectId ? "Version saved" : savingProject ? "Saving version…" : "Save version"}
        </button>
        <button
          type="button"
          disabled={!finalCsv || savingTracker || savingProject || Boolean(trackedJobId)}
          onClick={saveToTracker}
          className="rounded-lg px-3 py-2 text-left text-sm text-[#344b56] hover:bg-[#f5f8f6] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {trackedJobId
            ? "Added to Job Board"
            : savingTracker
              ? "Adding to Job Board…"
              : "Add to Job Board"}
        </button>
        <button
          type="button"
          disabled={!finalCsv}
          onClick={downloadCsv}
          className="rounded-lg px-3 py-2 text-left text-sm text-[#344b56] hover:bg-[#f5f8f6] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Download CSV
        </button>
        {savedProjectId ? (
          <Link
            href={`/editor/${encodeURIComponent(savedProjectId)}`}
            className="rounded-lg px-3 py-2 text-sm text-[#245b6c] hover:bg-[#f5f8f6]"
          >
            Open saved version
          </Link>
        ) : null}
        {trackedJobId ? (
          <Link
            href="/tracker"
            className="rounded-lg px-3 py-2 text-sm text-[#245b6c] hover:bg-[#f5f8f6]"
          >
            Open Job Board
          </Link>
        ) : null}
      </div>
    </details>
  );

  function focusResumeEvidence(evidence: string) {
    const targetText = normalize(evidence);
    if (!targetText) return;
    setMobileResultsTab("resume");
    window.requestAnimationFrame(() => {
      const target = [
        ...document.querySelectorAll<HTMLElement>(".tailor-resume-sheet [data-resume-line]"),
      ].find((element) => normalize(element.textContent ?? "").includes(targetText));
      if (!target) return;
      const lineId = target.dataset.resumeLine ?? "";
      setHighlightedLine(lineId);
      target.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "center",
      });
    });
  }

  function toggleMissingExperience(skill: string) {
    setActiveMissingSkill((current) => (current === skill ? "" : skill));
    setMissingExperienceDescription("");
  }

  function startMissingSkillInterview(skill: string) {
    const description = missingExperienceDescription.trim();
    if (description.length < 5) return;
    setAskTruPinnedLine("");
    setAskTruInitialGap({
      id: Date.now(),
      skill,
      level: "Yes",
      description,
    });
    setAskTruOpen(true);
  }

  function missingExperienceCard(skill: string) {
    return (
      <div className="mx-2 mb-2 rounded-lg border border-[#d4dfdd] bg-white p-3">
        <p className="text-xs font-medium text-[#14181f]">Do you have experience with {skill}?</p>
        <label className="mt-2 block text-xs font-medium text-[#525c68]">
          Briefly describe where you used it
          <textarea
            aria-label={`Briefly describe where you used ${skill}`}
            rows={2}
            value={missingExperienceDescription}
            onChange={(event) => setMissingExperienceDescription(event.target.value)}
            placeholder="Describe a real task or project."
            maxLength={1200}
            className="mt-1.5 w-full resize-y rounded-md border border-[#c9d6d4] bg-[#fafaf8] p-2 text-xs text-[#14181f] focus:border-[#0f5c5c] focus:bg-white focus:outline-none"
          />
        </label>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            disabled={missingExperienceDescription.trim().length < 5}
            onClick={() => startMissingSkillInterview(skill)}
            className="rounded-md border border-[#0f5c5c] bg-[#eef6f5] px-2.5 py-1 text-xs font-medium text-[#0f5c5c] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Draft edit
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveMissingSkill("");
              setMissingExperienceDescription("");
            }}
            className="rounded-md px-2 py-1 text-xs font-medium text-[#525c68]"
          >
            Leave off
          </button>
        </div>
      </div>
    );
  }

  function openSkillWizard(skill?: string) {
    if (!wizardSkills.length) return;
    const saved =
      skillWizardSession.key === skillWizardSessionKey
        ? skillWizardSession
        : readSkillWizardSession(skillWizardSessionKey);
    setSkillWizardSession({
      ...saved,
      csv: saved.csv || reviewPreviewCsv || activeBaseCsv,
      currentSkill: (skill ?? saved.currentSkill) || wizardSkills[0]!.skill,
      summary: skill ? false : saved.summary,
    });
    setSkillWizardOpen(true);
  }

  function updateSkillWizardProgress(skill: string, patch: Partial<MissingSkillProgress>) {
    setSkillWizardSession((current) => {
      const saved =
        current.key === skillWizardSessionKey
          ? current
          : readSkillWizardSession(skillWizardSessionKey);
      return {
        ...saved,
        key: skillWizardSessionKey,
        progress: {
          ...saved.progress,
          [skill]: { ...emptySkillProgress(), ...saved.progress[skill], ...patch },
        },
      };
    });
  }

  function moveSkillWizardAfter(skill: string) {
    const nextIndex = wizardSkills.findIndex((item) => item.skill === skill) + 1;
    setSkillWizardSession((current) => {
      const saved =
        current.key === skillWizardSessionKey
          ? current
          : readSkillWizardSession(skillWizardSessionKey);
      return {
        ...saved,
        key: skillWizardSessionKey,
        currentSkill: wizardSkills[nextIndex]?.skill ?? "",
        summary: nextIndex >= wizardSkills.length,
      };
    });
  }

  function changeWizardLevel(skill: string, level: "Yes" | "A little" | "No" | "") {
    updateSkillWizardProgress(skill, {
      level,
      proof: level === "No" ? "" : (skillWizardSession.progress[skill]?.proof ?? ""),
      draft: "",
      proposalCsv: "",
      status: level === "No" ? "skipped" : "pending",
    });
    if (level === "No") moveSkillWizardAfter(skill);
  }

  function startWizardDraft(skill: string) {
    const current = skillWizardSession.progress[skill] ?? emptySkillProgress();
    if (!current.level || current.level === "No" || current.proof.trim().length < 5) return;
    setSkillWizardDrafting(skill);
    setAskTruPinnedLine("");
    setAskTruInitialGap({
      id: Date.now(),
      skill,
      level: current.level,
      description: current.proof.trim(),
    });
    setAskTruOpen(true);
  }

  function handleWizardVerifiedProposal(chatProposal: ChatProposal, reply: string) {
    const skill = skillWizardDrafting;
    if (!skill) return;
    const draftLines = chatProposal.diff.lines
      .filter((line) => line.type === "add")
      .map((line) => {
        try {
          return parseCsv(line.line)[0]?.slice(1).filter(Boolean).join(" · ") || line.line;
        } catch {
          return line.line;
        }
      });
    updateSkillWizardProgress(skill, {
      draft: draftLines.join("\n") || reply,
      proposalCsv: chatProposal.csv,
      status: "pending",
    });
    setSkillWizardDrafting("");
    setAskTruInitialGap(null);
    setAskTruOpen(false);
  }

  function acceptWizardProposal(skill: string) {
    const acceptedCsv = skillWizardSession.progress[skill]?.proposalCsv;
    if (!acceptedCsv) return;
    const nextIndex = wizardSkills.findIndex((item) => item.skill === skill) + 1;
    setSkillWizardSession((current) => {
      const saved =
        current.key === skillWizardSessionKey
          ? current
          : readSkillWizardSession(skillWizardSessionKey);
      return {
        ...saved,
        key: skillWizardSessionKey,
        csv: acceptedCsv,
        currentSkill: wizardSkills[nextIndex]?.skill ?? "",
        summary: nextIndex >= wizardSkills.length,
        progress: {
          ...saved.progress,
          [skill]: { ...emptySkillProgress(), ...saved.progress[skill], status: "added" },
        },
      };
    });
  }

  function skipWizardSkill(skill: string) {
    updateSkillWizardProgress(skill, { status: "skipped" });
    moveSkillWizardAfter(skill);
  }

  function setSkillWizardIndex(index: number) {
    setSkillWizardSession((current) => {
      const saved =
        current.key === skillWizardSessionKey
          ? current
          : readSkillWizardSession(skillWizardSessionKey);
      return {
        ...saved,
        key: skillWizardSessionKey,
        currentSkill: wizardSkills[index]?.skill ?? "",
        summary: index >= wizardSkills.length,
      };
    });
  }

  function applySkillWizard() {
    setFinalCsv(wizardCsv);
    setSaveName(
      ((role || projectName || "Tailored Resume") + (company ? " - " + company : "")).slice(0, 100),
    );
    setReviewView("final");
    setStep("final");
    setSkillWizardOpen(false);
  }

  function resumePdfFilename(resumeCsv: string) {
    try {
      const profile = parseResume(resumeCsv).profile;
      return buildResumePdfFilename(profile.name, role || profile.title, company);
    } catch {
      return buildResumePdfFilename("", role, company);
    }
  }

  async function afterResumePdfPrintStarted() {
    const hasLinkedJob = Boolean(role.trim() || company.trim() || jobUrl.trim() || jobText.trim());
    if (!hasLinkedJob) {
      setResumePdfPromptJob({ kind: getResumePdfPromptJobState(false, false) });
    } else {
      let matchingJob: { id: string; status: string } | undefined;
      if (signedIn) {
        try {
          const response = await fetch("/api/tracker/jobs");
          if (response.ok) {
            const jobs = (await response.json()) as Array<{
              id: string;
              role: string;
              company: string;
              jobUrl: string | null;
              status: string;
            }>;
            const normalizedJobUrl = jobUrl.trim().toLocaleLowerCase().replace(/\/$/, "");
            const normalizeText = (value: string) =>
              value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
            matchingJob = jobs.find((job) =>
              normalizedJobUrl && job.jobUrl
                ? job.jobUrl.trim().toLocaleLowerCase().replace(/\/$/, "") === normalizedJobUrl
                : normalizeText(job.role) === normalizeText(role) &&
                  normalizeText(job.company) === normalizeText(company),
            );
          }
        } catch {
          matchingJob = undefined;
        }
      }
      if (getResumePdfPromptJobState(true, Boolean(matchingJob)) === "on_board" && matchingJob) {
        setTrackedJobId(matchingJob.id);
        setResumePdfPromptJob({ kind: "on_board", id: matchingJob.id, status: matchingJob.status });
      } else {
        setTrackedJobId("");
        setResumePdfPromptJob({ kind: getResumePdfPromptJobState(true, false) });
      }
    }
    resumePdfPrompt.afterPrintClosed();
  }

  async function markPromptJobApplied() {
    if (!resumePdfPromptJob.id) return false;
    const response = await fetch(`/api/tracker/jobs/${encodeURIComponent(resumePdfPromptJob.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "applied" }),
    });
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      setError(body.error ?? "Could not update the application status.");
      return false;
    }
    return true;
  }

  function downloadReviewedPdf() {
    const csvToCheck = step === "final" ? finalCsv : confirmedPreviewCsv;
    setAtsPdfResult(null);
    setAtsPdfError("");
    printHtml(buildTailorDocument(csvToCheck), {
      fitResumeToPage: true,
      onePage: true,
      filename: resumePdfFilename(csvToCheck),
      onAfterPrint: () => void afterResumePdfPrintStarted(),
    });
  }

  async function inspectDownloadedPdf(file: File | undefined) {
    if (!file) return;
    const verificationKey = atsVerificationKey;
    setAtsPdfLoading(true);
    setAtsPdfError("");
    try {
      const metrics = await inspectExportedPdf(file);
      setAtsPdfResult({ key: verificationKey, metrics });
    } catch (cause) {
      setAtsPdfResult(null);
      setAtsPdfError(cause instanceof Error ? cause.message : "Could not inspect that PDF.");
    } finally {
      setAtsPdfLoading(false);
    }
  }

  function openAtsContactFix(field: "phone" | "email") {
    setAtsContactField(field);
    setAtsContactDraft(
      field === "phone"
        ? parseResume(atsCsvToCheck).profile.phone
        : parseResume(atsCsvToCheck).profile.email,
    );
    setAtsContactOpen(true);
  }

  function applyAtsContactFix() {
    const contact = atsContactDraft.trim();
    if (!contact) return;
    const rows = parseCsv(atsCsvToCheck);
    const matchesField = (value: string) =>
      atsContactField === "email"
        ? /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(value)
        : /^[+(\d]/.test(value.trim());
    const contactRow = rows.findIndex(
      (row, index) =>
        index > 0 && normalize(row[0] ?? "") === "contact" && matchesField(row[4] ?? ""),
    );
    if (contactRow >= 0) {
      rows[contactRow]![4] = contact;
    } else {
      rows.push(["Contact", "", "", "", contact]);
    }
    setAtsUndoCsv(atsCsvToCheck);
    setFinalCsv(`${toCsv(rows)}\n`);
    setStep("final");
    setAtsPdfResult(null);
    setAtsContactOpen(false);
  }

  function startShortenWithTru() {
    const resume = parseResume(atsCsvToCheck);
    const candidates = [
      resume.profile.summary,
      ...resume.jobs.flatMap((job) => job.achievements),
      ...resume.projects.map((project) => project.description),
    ]
      .filter(Boolean)
      .sort((left, right) => right.length - left.length);
    setAtsShortenFlow(true);
    setAskTruInitialGap(null);
    setAskTruPinnedLine(candidates[0] ?? "");
    setAskTruOpen(true);
  }

  function handleAtsShortenProposal(chatProposal: ChatProposal, reply: string) {
    if (!containsOnlyExistingWords(atsCsvToCheck, chatProposal.csv)) {
      setAtsPdfError(
        "The draft added words from outside your resume, so it was not kept. Ask Tru to shorten using only existing wording.",
      );
      setAtsShortenFlow(false);
      setAskTruOpen(false);
      return;
    }
    const draftLines = chatProposal.diff.lines
      .filter((line) => line.type === "add")
      .map((line) => {
        try {
          return parseCsv(line.line)[0]?.slice(1).filter(Boolean).join(" · ") || line.line;
        } catch {
          return line.line;
        }
      });
    setAtsShortenProposal({ csv: chatProposal.csv, text: draftLines.join("\n") || reply });
    setAtsShortenFlow(false);
    setAskTruPinnedLine("");
    setAskTruOpen(false);
  }

  function acceptAtsShortenProposal() {
    if (!atsShortenProposal) return;
    setAtsUndoCsv(atsCsvToCheck);
    setFinalCsv(atsShortenProposal.csv);
    setStep("final");
    setAtsShortenProposal(null);
    setAtsPdfResult(null);
    setAtsPdfError("");
  }

  function runAtsFix(fix: string) {
    if (fix === "Add phone") openAtsContactFix("phone");
    else if (fix === "Add email") openAtsContactFix("email");
    else if (fix === "Use single column") {
      if (onUseSingleColumn) onUseSingleColumn();
      else router.push(projectId ? `/editor/${encodeURIComponent(projectId)}` : "/editor");
      setAtsPdfResult(null);
    } else if (fix === "Shorten with Tru") startShortenWithTru();
    else if (fix.startsWith("Only add a missing term")) {
      setAtsOpen(false);
      if (wizardSkills.length) openSkillWizard(wizardSkills[0]?.skill);
      else setError("There are no missing JD requirements to review.");
    } else router.push(projectId ? `/editor/${encodeURIComponent(projectId)}` : "/editor");
  }

  function undoAtsFix() {
    if (!atsUndoCsv) return;
    setFinalCsv(atsUndoCsv);
    setAtsUndoCsv(null);
    setAtsPdfResult(null);
    setAtsContactOpen(false);
    setAtsShortenProposal(null);
  }

  function renderAtsCheck(check: NonNullable<typeof atsReport>["checks"][number]) {
    const Icon = check.status === "pass" ? CheckCircle2 : check.status === "fail" ? X : CircleHelp;
    const statusLabel = check.status.replace("_", " ");
    return (
      <li key={check.id} className="min-w-0 rounded-lg border border-[#e9ece9] bg-white p-3">
        <div className="flex min-w-0 items-start gap-2">
          <Icon
            className={`mt-0.5 size-4 shrink-0 ${check.status === "pass" ? "text-emerald-700" : check.status === "fail" ? "text-rose-700" : "text-[#7a8580]"}`}
            role="img"
            aria-label={`${statusLabel} check`}
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#252a32]">{check.label}</p>
            <p className="mt-0.5 text-[11px] leading-4 text-[#687078]">{check.detail}</p>
            {check.fix && check.status === "fail" ? (
              <button
                type="button"
                onClick={() => runAtsFix(check.fix!)}
                className="mt-2 rounded-md border border-[#0f5c5c] bg-[#eef6f5] px-2.5 py-1 text-xs font-medium text-[#0f5c5c] hover:bg-[#e1f0ed]"
              >
                {check.fix}
              </button>
            ) : null}
          </div>
        </div>
      </li>
    );
  }

  function renderAtsChecks() {
    if (!atsReport) return null;
    const warningsAndFailures = atsReport.checks.filter((check) => check.status === "fail");
    const passedChecks = atsReport.checks.filter((check) => check.status === "pass");
    const pendingChecks = atsReport.checks.filter((check) => check.status === "pending");
    const notApplicableChecks = atsReport.checks.filter(
      (check) => check.status === "not_applicable",
    );
    return (
      <div className="mt-3 space-y-2">
        {warningsAndFailures.length ? (
          <ul className="space-y-2">{warningsAndFailures.map(renderAtsCheck)}</ul>
        ) : (
          <p className="rounded-lg bg-[#f1f8f3] p-3 text-xs text-[#17683f]">
            No content checks are failing.
          </p>
        )}
        {passedChecks.length ? (
          <details className="rounded-lg border border-[#e9ece9] bg-white px-3 py-2">
            <summary className="cursor-pointer text-xs font-medium text-[#344b56]">
              Passed checks ({passedChecks.length})
            </summary>
            <ul className="mt-2 space-y-2">{passedChecks.map(renderAtsCheck)}</ul>
          </details>
        ) : null}
        {pendingChecks.length ? (
          <details className="rounded-lg border border-[#e9ece9] bg-white px-3 py-2">
            <summary className="cursor-pointer text-xs font-medium text-[#687078]">
              PDF checks pending ({pendingChecks.length})
            </summary>
            <ul className="mt-2 space-y-2">{pendingChecks.map(renderAtsCheck)}</ul>
          </details>
        ) : null}
        {notApplicableChecks.length ? (
          <details className="rounded-lg border border-[#e9ece9] bg-white px-3 py-2">
            <summary className="cursor-pointer text-xs font-medium text-[#687078]">
              Not applicable ({notApplicableChecks.length})
            </summary>
            <ul className="mt-2 space-y-2">{notApplicableChecks.map(renderAtsCheck)}</ul>
          </details>
        ) : null}
      </div>
    );
  }

  function renderFinalAtsReadiness() {
    if (!atsReport) return null;
    const needsAttention = atsReport.checks.filter((check) => check.status === "fail");
    const pending = atsReport.checks.filter((check) => check.status === "pending");
    return (
      <section className="mt-4 rounded-xl border border-[#dce8e3] bg-[#f8fbf9] p-3.5 sm:p-4">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2.5">
            {atsSummary.ready ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            ) : (
              <CircleAlert className="mt-0.5 size-4 shrink-0 text-amber-700" />
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[#17231e]">ATS readiness</h3>
              <p className="mt-0.5 text-xs leading-5 text-[#61736a]">{atsSummary.label}</p>
            </div>
          </div>
          {!atsSummary.ready ? (
            <button
              type="button"
              aria-expanded={finalAtsOpen}
              onClick={() => setFinalAtsOpen((open) => !open)}
              className="shrink-0 rounded-lg border border-[#b9ccc7] bg-white px-3 py-1.5 text-xs font-semibold text-[#0f5c5c] hover:bg-[#f0f7f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
            >
              {finalAtsOpen
                ? "Hide checks"
                : needsAttention.length
                  ? `Review ${needsAttention.length} ${needsAttention.length === 1 ? "item" : "items"}`
                  : "Verify PDF"}
            </button>
          ) : null}
        </div>

        {finalAtsOpen ? (
          <div className="mt-3 space-y-2 border-t border-[#e2ebe6] pt-3">
            {needsAttention.map((check) => (
              <div
                key={check.id}
                className="flex min-w-0 flex-wrap items-start justify-between gap-2 rounded-lg border border-[#e4ebe7] bg-white p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#202b26]">{check.label}</p>
                  <p className="mt-1 text-xs leading-5 text-[#61736a]">{check.detail}</p>
                </div>
                {check.fix ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAtsOpen(false);
                      runAtsFix(check.fix!);
                    }}
                    className="shrink-0 rounded-md border border-[#9abdb1] bg-[#f3faf6] px-3 py-1.5 text-xs font-semibold text-[#145f5d] hover:bg-[#e8f5ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
                  >
                    {check.fix.startsWith("Only add a missing term")
                      ? "Review evidence"
                      : check.fix === "Use single column"
                        ? "Fix layout"
                        : check.fix === "Shorten with Tru"
                          ? "Shorten with Tru"
                          : check.fix.startsWith("Add ")
                            ? check.fix
                            : "Review in editor"}
                  </button>
                ) : null}
              </div>
            ))}
            {pending.length ? (
              <details className="rounded-lg border border-[#e4ebe7] bg-white px-3 py-2">
                <summary className="cursor-pointer text-xs font-medium text-[#344b56]">
                  PDF checks pending ({pending.length})
                </summary>
                <ul className="mt-2 space-y-2">{pending.map(renderAtsCheck)}</ul>
              </details>
            ) : null}
            {atsUndoCsv ? (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-[#edf8f1] px-3 py-2 text-xs text-[#17683f]">
                <span>ATS fix applied to this draft.</span>
                <button
                  type="button"
                  onClick={undoAtsFix}
                  className="font-semibold underline underline-offset-2"
                >
                  Undo
                </button>
              </div>
            ) : null}
            {renderAtsContactEditor()}
            {renderAtsShortenProposal()}
            {renderAtsPdfCheck()}
          </div>
        ) : null}
      </section>
    );
  }

  function renderAtsContactEditor() {
    if (!atsContactOpen) return null;
    const fieldLabel = atsContactField === "phone" ? "Phone" : "Email";
    return (
      <div className="mt-3 rounded-lg border border-[#d4dfdd] bg-white p-3">
        <label className="block text-xs font-medium text-[#344b56]">
          {fieldLabel}
          <input
            autoFocus
            type={atsContactField === "email" ? "email" : "tel"}
            value={atsContactDraft}
            onChange={(event) => setAtsContactDraft(event.target.value)}
            className="mt-1.5 w-full rounded-md border border-[#c9d6d4] bg-[#fafaf8] px-3 py-2 text-sm outline-none focus:border-[#0f5c5c] focus:bg-white"
          />
        </label>
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={!atsContactDraft.trim()}
            onClick={applyAtsContactFix}
            className="rounded-md bg-[#0f5c5c] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-45"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={() => setAtsContactOpen(false)}
            className="rounded-md px-3 py-1.5 text-xs text-[#525c68]"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  function renderAtsShortenProposal() {
    if (!atsShortenProposal) return null;
    return (
      <section
        className="mt-3 rounded-lg border border-[#cfe3d7] bg-[#f5faf7] p-3"
        aria-live="polite"
      >
        <p className="text-xs font-semibold text-[#17683f]">Pending shorter version</p>
        <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-[#263b34]">
          {atsShortenProposal.text}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={acceptAtsShortenProposal}
            className="rounded-md bg-[#0f5c5c] px-3 py-1.5 text-xs font-semibold text-white"
          >
            Accept shorter version
          </button>
          <button
            type="button"
            onClick={() => setAtsShortenProposal(null)}
            className="rounded-md border border-[#b9ccc7] px-3 py-1.5 text-xs font-medium text-[#344b56]"
          >
            Keep current version
          </button>
        </div>
        <p className="mt-2 text-[11px] leading-4 text-[#526077]">
          The draft must use only words already in your resume. It stays pending until you accept
          it.
        </p>
      </section>
    );
  }

  function renderAtsPdfCheck() {
    const currentPdf = atsPdfResult?.key === atsVerificationKey ? atsPdfResult.metrics : null;
    return (
      <div className="mt-3 border-t border-[#e5e5df] pt-3">
        <input
          ref={atsPdfInput}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          aria-label="Choose the exported resume PDF to check"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void inspectDownloadedPdf(file);
          }}
        />
        <button
          type="button"
          disabled={atsPdfLoading}
          onClick={() => atsPdfInput.current?.click()}
          className="rounded-md border border-[#0f5c5c] bg-white px-3 py-1.5 text-xs font-medium text-[#0f5c5c] disabled:opacity-50"
        >
          {atsPdfLoading ? "Checking PDF…" : currentPdf ? "Verify another PDF" : "Verify PDF"}
        </button>
        <p className="mt-1.5 text-[11px] leading-4 text-[#687078]">
          Download the resume using the browser print dialog, then choose the saved PDF to verify
          selectable text, reading order, contact details, and page count.
        </p>
        {currentPdf ? (
          <p className="mt-1 text-[11px] font-medium text-[#17683f]">
            Checked exported PDF · {currentPdf.pageCount} page
            {currentPdf.pageCount === 1 ? "" : "s"}
          </p>
        ) : null}
        {atsPdfError ? (
          <p role="alert" className="mt-1 text-[11px] text-rose-700">
            {atsPdfError}
          </p>
        ) : null}
      </div>
    );
  }

  if (sampleDataBlocksTailoring) {
    return (
      <section className={shellClass}>
        <div className="mx-auto mt-8 w-full max-w-[912px] px-4 sm:px-8 lg:px-10">
          <SampleDataNotice
            sections={sampleSections}
            editHref={projectId ? `/editor/${encodeURIComponent(projectId)}` : "/editor"}
          />
        </div>
      </section>
    );
  }

  return (
    <section className={shellClass}>
      <style>{`.tailor-review-layout { display: grid; grid-template-columns: minmax(0, 1fr); width: min(calc(100% - 24px), 912px); margin-inline: auto; } @media print { .no-print { display: none !important; } body * { visibility: hidden !important; } .tailor-resume-sheet, .tailor-resume-sheet * { visibility: visible !important; } .tailor-resume-sheet { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; max-width: none !important; margin: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; } .tailor-resume-sheet button, .tailor-resume-sheet textarea { display: none !important; } }`}</style>
      {standalone ? (
        <header className="no-print sticky top-0 z-40 relative left-1/2 -ml-[50vw] w-screen border-b border-[#e5e5df] bg-white">
          <div className="mx-auto flex h-[60px] w-full max-w-[1260px] items-center justify-between gap-3 px-4 sm:px-8 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href={projectId ? `/editor/${encodeURIComponent(projectId)}` : "/editor"}
                aria-label="Return to resume editor"
                className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#245b6c]"
              >
                <VizifyMark size="sm" />
              </Link>
              <span aria-hidden="true" className="h-7 w-px shrink-0 bg-[#e4e7e5]" />
              <p className="min-w-0 truncate text-[15px] font-medium text-[#20252b] sm:text-base">
                {role || (step === "job" ? projectName : "Tailored resume")}
                {company ? <span className="font-normal text-[#687078]"> · {company}</span> : null}
              </p>
            </div>
            {proposal ? (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep("job")}
                  className="inline-flex h-[38px] items-center gap-2 rounded-[10px] border border-[#deded7] bg-white px-3 text-[13px] font-medium text-[#20252b] hover:bg-[#f8f9f8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245b6c]"
                >
                  <ArrowLeft className="size-4" />
                  <span className="hidden sm:inline">Edit JD</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAskTruPinnedLine("");
                    setAskTruInitialGap(null);
                    setAskTruOpen(true);
                  }}
                  className="inline-flex h-[38px] items-center gap-2 rounded-[10px] border border-[#deded7] bg-white px-3 text-[13px] font-medium text-[#20252b] hover:bg-[#f8f9f8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245b6c]"
                >
                  <TruMascot className="size-4" />
                  <span className="hidden sm:inline">Ask Tru</span>
                </button>
                {finalCsv ? (
                  trackedJobId ? (
                    <Link
                      href="/tracker"
                      aria-label="View tailored resume in Job Board"
                      className="inline-flex h-[38px] items-center gap-2 rounded-[10px] border border-[#b9ded3] bg-[#eff9f5] px-3.5 text-[13px] font-semibold text-[#126b58] hover:bg-[#e3f4ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245b6c]"
                    >
                      <Check className="size-4" />
                      <span className="hidden sm:inline">View in Job Board</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      aria-label="Add tailored resume to Job Board"
                      disabled={savingTracker || savingProject}
                      onClick={() => void saveToTracker()}
                      className="inline-flex h-[38px] items-center gap-2 rounded-[10px] border border-[#b9ded3] bg-[#eff9f5] px-3.5 text-[13px] font-semibold text-[#126b58] hover:bg-[#e3f4ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245b6c] disabled:cursor-wait disabled:opacity-70"
                    >
                      <Briefcase className="size-4" />
                      <span className="hidden sm:inline">
                        {savingTracker || savingProject
                          ? "Saving to Job Board…"
                          : "Add to Job Board"}
                      </span>
                    </button>
                  )
                ) : null}
                {moreMenu}
                <button
                  type="button"
                  onClick={() =>
                    step === "match"
                      ? printHtml(finalReviewPreview, {
                          fitResumeToPage: true,
                          onePage: true,
                          filename: resumePdfFilename(confirmedPreviewCsv),
                          onAfterPrint: () => void afterResumePdfPrintStarted(),
                        })
                      : downloadReviewedPdf()
                  }
                  className="inline-flex h-[38px] items-center gap-2 rounded-[10px] bg-[#0f6665] px-3.5 text-[13px] font-semibold text-white hover:bg-[#0b5554] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245b6c]"
                >
                  <Download className="size-4" />
                  <span className="hidden sm:inline">Download PDF</span>
                </button>
              </div>
            ) : null}
          </div>
        </header>
      ) : null}
      {standalone && error ? (
        <div
          role="alert"
          className="no-print mx-auto mt-3 w-full max-w-[1260px] rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </div>
      ) : null}
      <header
        className={`mx-auto max-w-6xl ${standalone ? "mt-5" : ""} ${busy || step === "match" || step === "review" || step === "final" ? "sr-only" : ""}`}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#277083]">
              Resume studio · Truth Lock
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
              {step === "job"
                ? "Tailor your resume to a job"
                : step === "match"
                  ? "See where you match"
                  : step === "review"
                    ? "Review tailored changes"
                    : "Final check"}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#526077]">
              {step === "job"
                ? "Add a job posting. Claude will identify the role and requirements, then every proposed change must show its evidence."
                : `${role || "Target role"}${company ? ` at ${company}` : ""} · ${matchScore}% match · Your original resume stays unchanged.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {step !== "job" ? (
              <button
                type="button"
                onClick={() => {
                  setAskTruPinnedLine("");
                  setAskTruOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#cbd8d2] bg-white px-4 py-2.5 text-sm font-semibold text-[#344b56] hover:bg-[#f2f6f4]"
              >
                <Sparkles className="size-4 text-[#277083]" />
                Ask Tru
              </button>
            ) : null}
            <div
              className="flex items-center gap-1 rounded-full border border-[#d3dfdc] bg-white/85 p-1.5"
              aria-label="Tailoring progress"
            >
              {stepLabels.map(({ id, label }, index) => {
                const reached = stepLabels.findIndex((item) => item.id === step) >= index;
                return (
                  <span
                    key={id}
                    className={`rounded-full px-2.5 py-1.5 text-[11px] font-medium ${reached ? "bg-[#0b1220] text-white" : "text-[#71808a]"}`}
                  >
                    <span className="sm:hidden">{index + 1}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {analyzing || tailoring ? (
        <section
          aria-live="polite"
          aria-busy="true"
          className="mx-auto mt-10 w-full max-w-[500px] rounded-2xl border border-[#deded7] bg-white px-5 py-8 shadow-[0_20px_60px_-42px_rgba(11,18,32,.35)] sm:mt-14 sm:px-8 sm:py-9"
        >
          <div className="flex flex-col items-center text-center">
            <TruMascot className="h-[88px] w-[78px]" />
            <h2 className="mt-4 text-lg font-semibold text-[#0b1220]">
              {tailoring ? "Drafting honest changes" : "Analyzing your resume"}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-[#526077]">
              {role || "Your target role"}
              {company ? ` · ${company}` : ""}
            </p>
          </div>
          <ol className="mt-6 space-y-2" aria-label="Tailoring progress">
            {[
              "Reading job description",
              "Extracting must-have and nice-to-have requirements",
              "Comparing against your base resume",
              "Drafting honest, reviewable changes",
            ].map((label, index) => {
              const complete = index < processStage;
              const active = index === processStage;
              return (
                <li
                  key={label}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors ${complete ? "bg-[#f0f8f3] text-[#17683f]" : active ? "bg-[#eef6f5] text-[#0b1220]" : "text-[#73808a]"}`}
                >
                  <span
                    className={`grid size-5 shrink-0 place-items-center rounded-full ${complete ? "text-[#14794b]" : active ? "text-[#277083]" : "border border-[#d2ddd9]"}`}
                  >
                    {complete ? (
                      <Check className="size-4" />
                    ) : active ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : null}
                  </span>
                  <span>{label}</span>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 text-center">
            <button
              type="button"
              onClick={() => activeRequest.current?.abort()}
              className="rounded-lg px-4 py-2 text-sm font-medium text-[#526077] hover:bg-[#f4f7f5]"
            >
              Cancel
            </button>
          </div>
        </section>
      ) : null}

      {step === "job" && !analyzing ? (
        <div className="mx-auto mt-6 max-w-4xl">
          <section className="min-w-0 overflow-hidden rounded-[24px] border border-[#d3dfdc] bg-white shadow-[0_20px_60px_-42px_rgba(11,18,32,.45)]">
            <div className="bg-gradient-to-br from-[#f3f8f5] via-white to-[#edf5f2] px-5 py-5 sm:px-7 sm:py-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#277083]">
                    Tailor with confidence
                  </p>
                  <h2 className="mt-1.5 text-xl font-semibold tracking-[-0.025em] text-[#0b1220] sm:text-2xl">
                    Start with the job description
                  </h2>
                  <p className="mt-1.5 max-w-xl text-sm leading-6 text-[#526077]">
                    We’ll compare the role with your resume and suggest evidence-backed edits for
                    you to review.
                  </p>
                </div>
                <div className="hidden size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-[#277083] shadow-sm sm:flex">
                  <Sparkles className="size-5" />
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-[#dce8e3] bg-white/90 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <label
                      htmlFor="tailor-base-resume"
                      className="block text-sm font-semibold text-[#172737]"
                    >
                      Base resume
                    </label>
                    {resumeOptions.length || baseResume ? (
                      <select
                        id="tailor-base-resume"
                        value={baseResume?.id ?? (baseResume ? "uploaded" : "")}
                        disabled={resumeLoading}
                        onChange={(event) => void loadBaseResume(event.target.value)}
                        className="mt-1.5 w-full max-w-xl rounded-lg border border-[#b9ccc7] bg-white px-3.5 py-2.5 text-sm text-[#0b1220] outline-none focus:border-[#277083] disabled:opacity-60"
                      >
                        {baseResume ? (
                          <option value={baseResume.id ?? "uploaded"}>
                            {baseResume.name}
                            {baseResume.id ? "" : " · uploaded"}
                          </option>
                        ) : (
                          <option value="">Choose a resume</option>
                        )}
                        {resumeOptions.map((resume) => (
                          <option key={resume.id} value={resume.id}>
                            {resume.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="mt-1 text-sm text-[#526077]">No resume selected yet</p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={resumeLoading}
                    onClick={() => {
                      setResumeUploadError("");
                      setResumeDialogOpen(true);
                    }}
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#b9ccc7] bg-white px-4 py-2.5 text-sm font-semibold text-[#245b6c] transition hover:border-[#277083] hover:bg-[#f5faf7] disabled:opacity-50"
                  >
                    <Upload className="size-4" />
                    {baseResume ? "Change resume" : "Upload resume"}
                  </button>
                </div>
              </div>
            </div>
            <div className="px-5 py-5 sm:px-7 sm:py-6">
              {resumeUploadError ? (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {resumeUploadError}
                </p>
              ) : null}

              <div className="mt-6 inline-flex rounded-full bg-[#edf4f1] p-1">
                {(["url", "text"] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      setSource(kind);
                      setError("");
                      setAnalysisRetryAvailable(false);
                      if (kind === "text" && source === "url") setJobUrl("");
                    }}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${source === kind ? "bg-white text-[#0b1220] shadow-sm" : "text-[#526077]"}`}
                  >
                    {kind === "url" ? "From job link" : "Paste description"}
                  </button>
                ))}
              </div>
              {source === "url" ? (
                <div className="mt-4 rounded-xl border border-[#d3dfdc] bg-[#f4f8f6] p-4">
                  <label htmlFor="tailor-job-url" className="text-sm font-semibold text-[#172737]">
                    Job posting URL
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      id="tailor-job-url"
                      type="url"
                      value={jobUrl}
                      disabled={creditsBlocked}
                      onChange={(event) => setJobUrl(event.target.value)}
                      placeholder="https://careers.company.com/job/..."
                      className="min-w-0 flex-1 rounded-lg border border-[#b9ccc7] bg-white px-3.5 py-3 text-sm outline-none focus:border-[#277083] focus:ring-2 focus:ring-[#277083]/15"
                    />
                    <button
                      type="button"
                      disabled={quotaLoading || (!noFreeTailors && (!jobUrl.trim() || analyzing))}
                      onClick={handleTailorButton}
                      className="rounded-lg bg-[#0b1220] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {analyzing
                        ? "Analyzing…"
                        : noFreeTailors
                          ? "Get more tailors"
                          : "Import and analyze"}
                    </button>
                  </div>
                  <p className="mt-2 text-sm leading-5 text-[#526077]">
                    Public career pages are supported. LinkedIn blocks automated reads; paste its
                    job description instead.
                  </p>
                </div>
              ) : (
                <>
                  <label
                    htmlFor="tailor-job-text"
                    className="mt-5 block text-sm font-semibold text-[#172737]"
                  >
                    Job description
                  </label>
                  <textarea
                    ref={jobTextArea}
                    id="tailor-job-text"
                    value={jobText}
                    disabled={creditsBlocked}
                    onChange={(event) => setJobText(event.target.value)}
                    maxLength={12_000}
                    rows={10}
                    placeholder="Paste the full job description, including requirements"
                    className="mt-2 min-h-[320px] max-h-[480px] w-full resize-none overflow-y-auto rounded-2xl border border-[#b9ccc7] bg-[#fcfdfc] p-4 text-sm leading-6 outline-none transition focus:border-[#277083] focus:bg-white focus:ring-4 focus:ring-[#277083]/10 disabled:cursor-not-allowed disabled:bg-[#f1f4f2] disabled:opacity-75 sm:p-5"
                  />
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-sm font-semibold text-[#172737]">
                      Job title
                      <input
                        value={role}
                        disabled={creditsBlocked}
                        onChange={(event) => setRole(event.target.value)}
                        placeholder="Target role"
                        className="mt-1.5 w-full rounded-lg border border-[#b9ccc7] bg-white px-3.5 py-2.5 text-sm font-normal text-[#0b1220] outline-none focus:border-[#277083]"
                      />
                    </label>
                    <label className="text-sm font-semibold text-[#172737]">
                      Company
                      <input
                        value={company}
                        disabled={creditsBlocked}
                        onChange={(event) => setCompany(event.target.value)}
                        placeholder="Target company"
                        className="mt-1.5 w-full rounded-lg border border-[#b9ccc7] bg-white px-3.5 py-2.5 text-sm font-normal text-[#0b1220] outline-none focus:border-[#277083]"
                      />
                    </label>
                  </div>
                  <label className="mt-3 block text-sm font-semibold text-[#172737]">
                    Location <span className="font-normal text-[#526077]">(optional)</span>
                    <input
                      value={location}
                      disabled={creditsBlocked}
                      onChange={(event) => setLocation(event.target.value)}
                      placeholder="Remote or city"
                      className="mt-1.5 w-full rounded-lg border border-[#b9ccc7] bg-white px-3.5 py-2.5 text-sm font-normal text-[#0b1220] outline-none focus:border-[#277083]"
                    />
                  </label>
                  {jobText.trim().length > 0 && jobText.trim().length < 100 ? (
                    <p className="mt-2 text-sm font-medium text-[#526077]">
                      Add the requirements for a better match.
                    </p>
                  ) : null}
                  <p className="mt-4 text-sm font-medium leading-5 text-[#344b56]">
                    No invented facts. Nothing enters your resume without your approval.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f4f8f6] px-3.5 py-3 text-xs text-[#526b62]">
                    <span>
                      {byokApiKey
                        ? "Using your own API key for this session."
                        : quotaLoading
                          ? "Checking your Tailor credits…"
                          : quota
                            ? quota.remaining === 0
                              ? "You've used your 3 free tailors."
                              : quota.remaining === 1
                                ? "This is your last free tailor."
                                : `${quota.remaining} of 3 tailors left.`
                            : "Tailor credits are checked before each run."}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={
                      quotaLoading ||
                      (!noFreeTailors &&
                        (!activeBaseCsv.trim() || jobText.trim().length < 20 || analyzing))
                    }
                    onClick={handleTailorButton}
                    className="mt-4 w-full rounded-full bg-[#246273] px-5 py-3.5 text-sm font-semibold text-white shadow-[0_7px_16px_-10px_#0b1220] hover:bg-[#194958] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {analyzing
                      ? "Analyzing requirements…"
                      : noFreeTailors
                        ? "Get more tailors"
                        : "Tailor resume"}
                  </button>
                  <p className="mt-2 text-center text-sm text-[#526077]">Takes about 30 seconds</p>
                </>
              )}
            </div>
          </section>
        </div>
      ) : null}

      {step === "match" && proposal !== null && !tailoring ? (
        <section className="mx-auto mt-6 max-w-6xl">
          <div className="relative overflow-hidden rounded-[26px] bg-[#103d3b] p-5 text-white shadow-[0_24px_60px_-40px_rgba(10,57,50,.7)] sm:p-7 lg:p-8">
            <div className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-2 -top-10 size-44 rounded-full border border-white/10" />
            <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c6e8dd]">
                  <Sparkles className="size-3.5" />
                  Resume match report
                </div>
                <h2 className="mt-4 text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
                  Your experience, mapped to the role.
                </h2>
                <p className="mt-2 text-sm text-[#d1e0dc]">
                  {role || "Target role"}
                  {company ? ` · ${company}` : ""} <span className="px-1 text-white/45">/</span>{" "}
                  {requirements.length} requirements identified
                </p>
                <p className="mt-5 text-sm font-medium text-white/90">
                  No invented facts <span className="px-1.5 text-white/40">·</span> Every suggestion
                  is yours to review
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4 self-start rounded-2xl border border-white/15 bg-white/[0.07] p-4 md:self-auto md:px-5 md:py-4">
                <div
                  className="relative grid size-[88px] place-items-center rounded-full p-[6px]"
                  style={{
                    background: `conic-gradient(#8bd8bb ${matchScore}%, rgba(255,255,255,.16) ${matchScore}% 100%)`,
                  }}
                >
                  <span className="grid size-full place-items-center rounded-full bg-[#103d3b] text-[25px] font-semibold tracking-tight">
                    {matchScore}%
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold">Current match</p>
                  <p className="mt-1 text-xs text-[#d1e0dc]">
                    {matched.length} of {requirements.length} matched
                  </p>
                  <p className="mt-3 text-xs text-[#b7ccc6]">
                    {quota?.unlimited
                      ? "Pro · unlimited"
                      : quota
                        ? `${quota.remaining} of ${quota.limit} tailors left`
                        : "Checking available tailors…"}
                  </p>
                </div>
              </div>
            </div>
            <div className="relative mt-6 h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full bg-[#8bd8bb] transition-all duration-700"
                style={{ width: `${matchScore}%` }}
              />
            </div>
            <p className="relative mt-2 text-right text-[11px] text-[#c4d8d2]">
              Estimate only · this is not an ATS pass guarantee
            </p>
          </div>

          <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
            <section className="min-w-0 rounded-[22px] border border-[#d6e2dc] bg-white p-5 shadow-[0_16px_40px_-35px_rgba(11,18,32,.45)] sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#277083]">
                    Requirement map
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-[#0b1220]">
                    What the role asks for
                  </h3>
                </div>
                <span className="rounded-full bg-[#f0f6f3] px-3 py-1.5 text-xs font-semibold text-[#526b62]">
                  {requirements.length} total
                </span>
              </div>
              <div className="mt-5 grid grid-cols-3 rounded-xl bg-[#f1f5f3] p-1 text-center text-xs">
                {(["missing", "partial", "matched"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setReviewReqTab(tab)}
                    className={`rounded-lg px-2 py-2.5 font-semibold capitalize transition ${reviewReqTab === tab ? "bg-white text-[#0b1220] shadow-sm" : "text-[#687a73] hover:text-[#0b1220]"}`}
                  >
                    {tab === "partial" ? "Partial" : tab}
                    <span className="ml-1 text-[#75817d]">
                      {tab === "missing"
                        ? missing.length
                        : tab === "partial"
                          ? learningOnly.length
                          : matched.length}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                {(reviewReqTab === "missing"
                  ? missing
                  : reviewReqTab === "partial"
                    ? learningOnly
                    : matched
                ).map((item) => (
                  <div
                    key={item.skill}
                    title={item.evidence || undefined}
                    className="min-w-0 rounded-lg bg-[#f7f9f8] px-3.5 py-2.5 text-sm font-medium text-[#263b34]"
                  >
                    {item.skill}
                  </div>
                ))}
                {!requirements.length ? (
                  <p className="rounded-xl bg-[#f7f9f8] p-4 text-sm text-[#66756f]">
                    No requirements were detected in this posting.
                  </p>
                ) : null}
              </div>
            </section>

            <section className="min-w-0 rounded-[22px] border border-[#d6e2dc] bg-white p-5 shadow-[0_16px_40px_-35px_rgba(11,18,32,.45)] sm:p-6">
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eaf5ef] text-[#14794b]">
                  <ShieldCheck className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#277083]">
                    Your call
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-[#0b1220]">
                    Confirm experience gaps
                  </h3>
                  <p className="mt-1 text-sm leading-5 text-[#61736c]">
                    Only share experience you really have. Your answer stays separate from the
                    resume.
                  </p>
                </div>
              </div>
              {missing.length ? (
                <div className="mt-5 space-y-3">
                  {missing.map(({ skill }, index) => {
                    const decision = decisions[skill] ?? { used: null, proof: "" };
                    return (
                      <fieldset
                        key={skill}
                        className="min-w-0 rounded-2xl border border-[#e0e8e3] bg-[#f8faf9] p-4 transition focus-within:border-[#8bbba5]"
                      >
                        <legend className="sr-only">Have you used {skill}?</legend>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-[#22352f]">{skill}</p>
                          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-[#77847e]">
                            Requirement {index + 1} of {missing.length}
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <label
                            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${decision.used === true ? "border-[#17845f] bg-[#eaf6ef] text-[#126344]" : "border-[#dce6e1] bg-white text-[#526077] hover:border-[#9bc8b2]"}`}
                          >
                            <input
                              type="radio"
                              name={`proof-${skill}`}
                              checked={decision.used === true}
                              onChange={() =>
                                setDecisions((prev) => ({
                                  ...prev,
                                  [skill]: { ...decision, used: true },
                                }))
                              }
                              className="accent-emerald-700"
                            />
                            Yes, I have
                          </label>
                          <label
                            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${decision.used === false ? "border-[#b9c9c1] bg-[#edf1ef] text-[#33473e]" : "border-[#dce6e1] bg-white text-[#526077] hover:border-[#b9c9c1]"}`}
                          >
                            <input
                              type="radio"
                              name={`proof-${skill}`}
                              checked={decision.used === false}
                              onChange={() =>
                                setDecisions((prev) => ({
                                  ...prev,
                                  [skill]: { used: false, proof: "" },
                                }))
                              }
                              className="accent-[#526b62]"
                            />
                            No, skip
                          </label>
                        </div>
                        {decision.used ? (
                          <label className="mt-3 block text-sm font-medium text-[#344b56]">
                            What did you use it for?
                            <textarea
                              value={decision.proof}
                              onChange={(event) =>
                                setDecisions((prev) => ({
                                  ...prev,
                                  [skill]: { ...decision, proof: event.target.value },
                                }))
                              }
                              maxLength={500}
                              rows={2}
                              placeholder={`Describe a real task or project involving ${skill}.`}
                              className="mt-1.5 w-full resize-y rounded-xl border border-[#cbdad2] bg-white p-3 text-sm font-normal leading-5 outline-none transition placeholder:text-[#99a49f] focus:border-[#277083] focus:ring-2 focus:ring-[#277083]/10"
                            />
                          </label>
                        ) : null}
                      </fieldset>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-[#cfe3d7] bg-[#f1f8f3] p-5">
                  <p className="text-sm font-semibold text-[#17683f]">
                    No missing requirements to confirm
                  </p>
                  <p className="mt-1 text-sm text-[#526b62]">
                    You can continue to review evidence-backed changes.
                  </p>
                </div>
              )}
              {quota ? (
                <p className="mt-4 text-sm font-medium text-[#245b6c]">
                  {byokApiKey
                    ? "Using your own API key for this session."
                    : quota.remaining === 0
                      ? "You've used your 3 free tailors."
                      : quota.remaining === 1
                        ? "This is your last free tailor."
                        : `${quota.remaining} of 3 tailors left.`}
                </p>
              ) : null}
              <div className="mt-5 flex flex-col-reverse gap-2 border-t border-[#e5ece8] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setStep("job")}
                  className="rounded-xl border border-[#cbd8d2] px-4 py-2.5 text-sm font-medium text-[#526077] transition hover:bg-[#f5f8f6]"
                >
                  Edit job posting
                </button>
                <button
                  type="button"
                  disabled={tailoring || quotaLoading}
                  onClick={() =>
                    noFreeTailors && !byokApiKey
                      ? setShowTailorUpgrade(true)
                      : void generateProposal()
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b6a68] px-5 py-3 text-sm font-semibold text-white shadow-[0_9px_18px_-12px_rgba(5,83,76,.8)] transition hover:bg-[#075553] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {noFreeTailors && !byokApiKey ? "Get more tailors" : "Review suggested changes"}{" "}
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </section>
          </div>
        </section>
      ) : null}

      {step === "review" && proposal ? (
        <section className="tailor-review-layout mx-auto mt-3 min-w-0 gap-y-4 bg-[#f6f6f3] pb-6">
          {!standalone ? (
            <header className="col-span-full flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-[#e5e5df] px-1 py-3">
              <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-[#14181f]">
                {role || "Tailored resume"}
                {company ? <span className="font-normal text-[#687078]"> · {company}</span> : null}
              </h1>
              <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setStep("job")}
                  className="rounded-full px-3 py-2 text-sm font-medium text-[#344b56] hover:bg-[#e9eeeb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
                >
                  Edit JD
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAskTruPinnedLine("");
                    setAskTruInitialGap(null);
                    setAskTruOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-[#344b56] hover:bg-[#e9eeeb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
                >
                  <TruMascot className="size-5" /> Ask Tru
                </button>
                {moreMenu}
                <button
                  type="button"
                  title="Download a PDF of the current accepted version."
                  onClick={downloadReviewedPdf}
                  className="rounded-full bg-[#0f5c5c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b4c4c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
                >
                  Download PDF
                </button>
              </div>
            </header>
          ) : null}

          <div
            className="col-span-full grid grid-cols-2 rounded-full bg-white p-1 lg:hidden"
            role="tablist"
            aria-label="Results panels"
          >
            {(["match", "resume"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={mobileResultsTab === tab}
                onClick={() => setMobileResultsTab(tab)}
                className={`rounded-full px-4 py-2 text-sm font-medium capitalize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c] ${mobileResultsTab === tab ? "bg-[#0f5c5c] text-white" : "text-[#344b56]"}`}
              >
                {tab === "match" ? "Match" : "Resume"}
              </button>
            ))}
          </div>

          <TailorMatchScoreStrip
            score={matchScore}
            baseScore={baseMatchScore}
            acceptedChangeCount={acceptedChangeCount}
            requirements={[...requirements].sort(
              (a, b) =>
                Number(mustHaveSkills.includes(b.skill)) - Number(mustHaveSkills.includes(a.skill)),
            )}
            missingCount={activeMissing.length}
            atsReport={atsReport}
            skippedSkills={skippedMissing}
            activeMissingCount={activeMissing.length}
            activeMissingIndex={Math.max(
              0,
              activeMissing.findIndex((item) => item.skill === activeGhostSkill),
            )}
            hasActiveMissing={activeMissing.some((item) => item.skill === activeGhostSkill)}
            onRestoreSkipped={(skill) => {
              setMissingUndo({ confirmed: confirmedMissing, skipped: skippedMissing });
              setUndoReviewItems(null);
              setSkippedMissing((items) => items.filter((item) => item !== skill));
              setMissingToast({ message: `Restored ${skill}` });
              jumpToGhost(skill);
            }}
            onMatched={(item) => focusResumeEvidence(item.evidence)}
            onPartial={(item) => {
              setReviewView("diff");
              focusResumeEvidence(item.evidence);
            }}
            onMissing={(item) => {
              setReviewView("diff");
              setMobileResultsTab("resume");
              jumpToGhost(item.skill);
            }}
            onPdf={downloadReviewedPdf}
            onMissingGroup={
              missing.some((item) => !skippedMissing.includes(item.skill))
                ? () => stepMissing(1)
                : undefined
            }
            onStepMissing={stepMissing}
            previewNoticeCount={
              reviewView === "final"
                ? missing.filter((item) => !skippedMissing.includes(item.skill)).length
                : 0
            }
            onReviewDiff={() => setReviewView("diff")}
          />

          <div className="mx-auto w-full min-w-0 max-w-[880px]">
            <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
              <div
                className="flex min-w-0 flex-wrap items-center gap-1 rounded-full bg-white p-1"
                role="tablist"
                aria-label="Resume comparison view"
              >
                {(["diff", "final", "original"] as const).map((view) => (
                  <button
                    key={view}
                    type="button"
                    role="tab"
                    aria-selected={reviewView === view}
                    onClick={() => setReviewView(view)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c] ${reviewView === view ? "bg-[#14181f] text-white" : "text-[#617581] hover:bg-[#edf2ef]"}`}
                  >
                    {view}
                  </button>
                ))}
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-xs">
                <span className="text-emerald-800">+ Added</span>
                <span className="text-rose-800">− Removed</span>
                <button
                  type="button"
                  disabled={!undoReviewItems && !missingUndo && !missingToast?.undoId}
                  onClick={() =>
                    missingToast?.undoId
                      ? undoMissingAction()
                      : undoReviewItems
                        ? undoReviewChange()
                        : undoMissingAction()
                  }
                  className="rounded-full px-2 py-1.5 text-[#617581] hover:bg-white disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#0f5c5c]"
                >
                  Undo
                </button>
                <button
                  type="button"
                  disabled={
                    !reviewItems.some(
                      (item) => rewriteVerified(item) && item.decision !== "accepted",
                    )
                  }
                  onClick={acceptAllVerified}
                  className="rounded-full border border-[#9abdb1] px-3 py-1.5 font-medium text-[#145f5d] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-[#0f5c5c]"
                >
                  {reviewItems.some(rewriteVerified) &&
                  reviewItems.filter(rewriteVerified).every((item) => item.decision === "accepted")
                    ? `All accepted (${reviewItems.filter(rewriteVerified).length})`
                    : `Accept all (${reviewItems.filter(rewriteVerified).length})`}
                </button>
                <button
                  type="button"
                  disabled={applying}
                  onClick={() => void continueToFinal()}
                  className="rounded-full border border-[#0f5c5c] px-3 py-1.5 font-medium text-[#0f5c5c] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
                >
                  {applying ? "Checking…" : "Final check"}
                </button>
              </div>
            </div>
            {currentResume ? (
              <TailorResumeDocument
                data={currentResume}
                view={reviewView}
                reviewItems={reviewItems}
                highlightedLine={highlightedLine}
                onHighlight={setHighlightedLine}
                onAskTru={(line) => {
                  setAskTruPinnedLine(line);
                  setAskTruInitialGap(null);
                  setAskTruOpen(true);
                }}
                onUpdate={updateReviewItem}
                missingRequirements={missing
                  .filter(
                    (item) =>
                      !skippedMissing.includes(item.skill) &&
                      !confirmedMissing.some((confirmed) => confirmed.skill === item.skill),
                  )
                  .map((item) => ({
                    id: item.skill,
                    skill: item.skill,
                    mustHave: mustHaveSkills.includes(item.skill),
                    section: sectionForMissingSkill(item.skill),
                  }))}
                activeGhostSkill={activeGhostSkill}
                confirmingGhost={confirmingMissing}
                confirmGhostText={confirmMissingText}
                onOpenGhost={(skill) => {
                  setConfirmingMissing(skill);
                  setConfirmMissingText("");
                  setActiveGhostSkill(skill);
                }}
                onCancelGhost={() => {
                  setConfirmingMissing(null);
                  setConfirmMissingText("");
                }}
                onChangeGhost={setConfirmMissingText}
                onConfirmGhost={(skill) => confirmMissingSkill(skill, confirmMissingText)}
                onSkipGhost={skipMissingSkill}
                confirmedAdditions={confirmedMissing}
                onRemoveConfirmed={removeConfirmedMissing}
              />
            ) : (
              <p className="rounded-xl bg-white p-5 text-sm text-[#526077]">
                Resume preview is unavailable. Please reload the resume and try again.
              </p>
            )}

            {missingToast ? (
              <div
                role="status"
                className="no-print mt-3 flex items-center justify-between rounded-lg border border-[#D1FAE5] bg-[#F4FDF8] px-3 py-2 text-xs text-[#064E3B]"
              >
                <span>{missingToast.message}</span>
                {missingToast.undoId ? (
                  <button
                    type="button"
                    onClick={undoMissingAction}
                    className="font-semibold underline"
                  >
                    Undo
                  </button>
                ) : null}
              </div>
            ) : null}

            {hasPriorityChanges ? (
              <section className="mt-3 flex min-w-0 flex-wrap items-start justify-between gap-3 rounded-lg bg-white p-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Reorder existing experience and skills</p>
                  <p className="mt-1 text-xs text-[#617581]">
                    No facts are added when priority changes are accepted.
                  </p>
                  {!proposal.priority.verified ? (
                    <p className="mt-1 break-words text-xs text-amber-800">
                      {proposal.priority.verificationErrors.join(" ")}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!proposal.priority.verified}
                    onClick={() => setPriorityDecision("accepted")}
                    className="rounded-full border border-[#9abdb1] px-3 py-1.5 text-xs text-[#145f5d] disabled:opacity-40"
                  >
                    Accept order
                  </button>
                  <button
                    type="button"
                    onClick={() => setPriorityDecision("rejected")}
                    className="rounded-full border border-[#cbd8d2] px-3 py-1.5 text-xs text-[#526077]"
                  >
                    Keep current order
                  </button>
                </div>
              </section>
            ) : null}
          </div>
          {confirmUnverified ? (
            <div
              role="alertdialog"
              aria-labelledby="unverified-title"
              className="col-span-full rounded-lg bg-amber-50 p-4"
            >
              <h2 id="unverified-title" className="text-sm font-semibold text-amber-950">
                Leave unverified changes out?
              </h2>
              <p className="mt-1 text-xs leading-5 text-amber-900">
                {unresolvedCount} suggestion
                {unresolvedCount === 1 ? " still needs" : "s still need"} evidence. They will not
                appear in the final resume.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmUnverified(false);
                    void continueToFinal();
                  }}
                  className="rounded-full bg-[#14181f] px-3 py-2 text-xs font-semibold text-white"
                >
                  Leave them out and continue
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmUnverified(false)}
                  className="rounded-full border border-[#b9ccc7] bg-white px-3 py-2 text-xs"
                >
                  Review proof
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {!standalone && step === "match" && proposal !== null && !tailoring ? (
        <section className="mx-auto mt-4 grid w-full min-w-0 max-w-[1064px] grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-[280px_minmax(0,1fr)]">
          <header className="col-span-full flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-[#d3dfdc] bg-white px-4 py-3 sm:px-5">
            <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-[#0b1220]">
              {role || "Tailored resume"}
              {company ? <span className="font-normal text-[#617581]"> · {company}</span> : null}
            </h1>
            <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setStep("job")}
                className="rounded-lg border border-[#cbd8d2] bg-white px-3 py-2 text-sm text-[#344b56] hover:bg-[#f5f8f6]"
              >
                Edit JD
              </button>
              <button
                type="button"
                onClick={() => {
                  setAskTruPinnedLine("");
                  setAskTruOpen(true);
                }}
                className="rounded-lg border border-[#cbd8d2] bg-white px-3 py-2 text-sm text-[#344b56] hover:bg-[#f5f8f6]"
              >
                Ask AI
              </button>
              <button
                type="button"
                title="Download the accepted version; pending suggestions are not included."
                onClick={() =>
                  printHtml(finalReviewPreview, {
                    fitResumeToPage: true,
                    onePage: true,
                    filename: resumePdfFilename(confirmedPreviewCsv),
                    onAfterPrint: () => void afterResumePdfPrintStarted(),
                  })
                }
                className="rounded-lg border border-[#cbd8d2] bg-white px-3 py-2 text-sm font-medium text-[#344b56] hover:bg-[#f5f8f6]"
              >
                Download PDF
              </button>
              {moreMenu}
            </div>
          </header>

          <aside className="min-w-0 self-start bg-white p-4 lg:sticky lg:top-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-2xl font-semibold leading-none text-[#145f5d]">{matchScore}%</p>
                <p className="mt-2 text-xs text-[#526077]">
                  {matched.length} of {requirements.length} matched
                </p>
                {reviewItems.some(rewriteVerified) || hasPriorityChanges ? (
                  <p className="mt-2 text-xs text-[#147f72]">
                    Up to {upToMatchScore}% if you accept all
                  </p>
                ) : null}
              </div>
              <div className="mt-1 h-1.5 w-20 shrink-0 overflow-hidden rounded-full bg-[#e7eeeb]">
                <div
                  className="h-full rounded-full bg-[#167e72]"
                  style={{ width: `${matchScore}%` }}
                />
              </div>
            </div>
            <p className="mt-2 text-xs text-[#64736f]">
              Estimate only{" "}
              <span
                title="A guide to how closely your resume matches this job description. It is not an ATS pass guarantee."
                className="inline-grid size-4 cursor-help place-items-center rounded-full border border-[#99aaa4] align-middle text-[10px] font-bold"
              >
                i
              </span>
            </p>
            <div className="mt-5 grid grid-cols-3 border-b border-[#dce6e2] text-center text-xs">
              {(["missing", "partial", "matched"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setReviewReqTab(tab)}
                  className={`border-b-2 px-1 pb-2 font-semibold capitalize ${reviewReqTab === tab ? "border-[#147f72] text-[#0b1220]" : "border-transparent text-[#66756f] hover:text-[#0b1220]"}`}
                >
                  {tab === "partial" ? "Partial" : tab} (
                  {tab === "missing"
                    ? missing.length
                    : tab === "partial"
                      ? learningOnly.length
                      : matched.length}
                  )
                </button>
              ))}
            </div>
            <ul className="mt-2 min-w-0 space-y-1">
              {(reviewReqTab === "missing"
                ? missing
                : reviewReqTab === "partial"
                  ? learningOnly
                  : matched
              ).map((item) => (
                <li
                  key={item.skill}
                  title={item.evidence || undefined}
                  className="min-w-0 truncate py-1.5 text-sm text-[#344b56]"
                >
                  {item.skill}
                </li>
              ))}
              {!requirements.length ? (
                <li className="py-2 text-sm text-[#66756f]">No requirements detected.</li>
              ) : null}
            </ul>
            <p className="mt-4 border-t border-[#e3ebe8] pt-3 text-xs font-medium text-[#344b56]">
              No invented facts
            </p>
          </aside>

          <div className="mx-auto w-full min-w-0 max-w-[760px]">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-[#d3dfdc] pb-3">
              <div
                className="flex min-w-0 flex-wrap items-center gap-1"
                role="tablist"
                aria-label="Resume comparison view"
              >
                {(["diff", "final", "original"] as const).map((view) => (
                  <button
                    key={view}
                    type="button"
                    role="tab"
                    aria-selected={reviewView === view}
                    onClick={() => {
                      setReviewTab("changes");
                      setReviewView(view);
                    }}
                    className={`rounded-lg px-3 py-2 text-xs font-medium capitalize ${reviewView === view ? "bg-white text-[#0b1220] shadow-sm" : "text-[#617581] hover:bg-white/70"}`}
                  >
                    {view}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setReviewTab((tab) => (tab === "changes" ? "posting" : "changes"))}
                  className="ml-1 rounded-lg px-3 py-2 text-xs text-[#617581] hover:bg-white/70"
                >
                  {reviewTab === "changes" ? "Job description" : "Back to changes"}
                </button>
              </div>
              {reviewTab === "changes" ? (
                <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                  <span className="text-emerald-700">+ Added</span>
                  <span className="text-rose-700">− Removed</span>
                  <button
                    type="button"
                    disabled={!undoReviewItems && !missingUndo && !missingToast?.undoId}
                    onClick={() =>
                      missingUndo || missingToast?.undoId ? undoMissingAction() : undoReviewChange()
                    }
                    className="rounded-lg px-2.5 py-2 text-[#617581] hover:bg-white disabled:opacity-40"
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    disabled={
                      !reviewItems.some(
                        (item) => rewriteVerified(item) && item.decision !== "accepted",
                      )
                    }
                    onClick={acceptAllVerified}
                    className="rounded-lg border border-[#9abdb1] px-3 py-2 text-xs font-medium text-[#145f5d] disabled:opacity-40"
                  >
                    {reviewItems.some(rewriteVerified) &&
                    reviewItems
                      .filter(rewriteVerified)
                      .every((item) => item.decision === "accepted")
                      ? `All accepted (${reviewItems.filter(rewriteVerified).length})`
                      : `Accept all (${reviewItems.filter(rewriteVerified).length})`}
                  </button>
                  <button
                    type="button"
                    disabled={applying}
                    onClick={() => void continueToFinal()}
                    className="rounded-lg bg-[#0b6a68] px-3 py-2 text-xs font-semibold text-white hover:bg-[#075553] disabled:opacity-50"
                  >
                    {applying ? "Checking…" : "Continue"}
                  </button>
                </div>
              ) : null}
            </div>

            {reviewTab === "posting" ? (
              <article className="mt-4 min-w-0 whitespace-pre-wrap break-words bg-white p-4 text-sm leading-6 text-[#344b56] [overflow-wrap:anywhere]">
                {jobText}
              </article>
            ) : reviewView === "final" || reviewView === "original" ? (
              <div className="mt-4 min-w-0 bg-white p-2">
                <iframe
                  title={
                    reviewView === "final" ? "Accepted resume preview" : "Original resume preview"
                  }
                  srcDoc={reviewView === "final" ? finalReviewPreview : originalPreview}
                  sandbox=""
                  className="block w-full min-w-0 border-0 bg-white"
                  style={{
                    height: `${Math.max(760, Math.min(2200, estimateResumeLines(currentResumeCsv) * 20 + 320))}px`,
                  }}
                />
              </div>
            ) : (
              <div className="mt-4 min-w-0 space-y-2">
                {reviewItems.length ? (
                  reviewItems.map((item) => {
                    const verified = rewriteVerified(item);
                    const reason = `Source: ${item.sourceNote} · Job: ${item.postingQuote}`;
                    return (
                      <article
                        key={item.id}
                        className={`min-w-0 rounded-xl border bg-white p-4 ${item.decision === "accepted" ? "border-emerald-500" : item.decision === "rejected" ? "border-rose-300" : "border-[#d8e3de]"}`}
                      >
                        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                          <p
                            className={`flex min-w-0 items-center gap-1.5 truncate text-xs font-medium ${item.decision === "accepted" ? "text-emerald-700" : item.decision === "rejected" ? "text-rose-700" : "text-[#617581]"}`}
                          >
                            {item.decision === "accepted" ? (
                              <>
                                <CheckCircle2 className="size-3.5 shrink-0" /> Accepted
                              </>
                            ) : item.decision === "rejected" ? (
                              <>
                                <X className="size-3.5 shrink-0" /> Rejected
                              </>
                            ) : verified ? (
                              <>
                                <CircleHelp className="size-3.5 shrink-0" /> Pending
                              </>
                            ) : (
                              <>
                                <CircleAlert className="size-3.5 shrink-0" /> Needs proof
                              </>
                            )}
                          </p>
                          <span className="min-w-0 truncate text-xs font-medium text-[#617581]">
                            Experience · bullet {item.bulletIndex + 1}
                          </span>
                        </div>
                        {item.editing ? (
                          <div className="mt-3 min-w-0">
                            <textarea
                              value={item.editDraft}
                              onChange={(event) =>
                                updateReviewItem(item.id, { editDraft: event.target.value })
                              }
                              maxLength={1_000}
                              rows={3}
                              className="w-full min-w-0 resize-y rounded-lg border border-[#b9ccc7] p-3 text-sm outline-none focus:border-[#277083]"
                            />
                            <div className="mt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  updateReviewItem(item.id, {
                                    suggested: item.editDraft.trim(),
                                    edited:
                                      normalize(item.editDraft) !==
                                      normalize(item.initialSuggested),
                                    editing: false,
                                    decision: "pending",
                                    proof: "",
                                  })
                                }
                                className="rounded-lg bg-[#0b6a68] px-3 py-2 text-xs font-semibold text-white"
                              >
                                Save wording
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateReviewItem(item.id, {
                                    editing: false,
                                    editDraft: item.suggested,
                                  })
                                }
                                className="rounded-lg border border-[#b9ccc7] px-3 py-2 text-xs text-[#526077]"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 min-w-0 space-y-2">
                            <div className="min-w-0 rounded-lg bg-[#fff1f1] px-3 py-2.5 text-sm leading-6 text-[#9c3434]">
                              <p className="mb-1 text-xs font-medium">− Before</p>
                              <p className="whitespace-pre-wrap break-words line-through decoration-[#ce5353] [overflow-wrap:anywhere]">
                                {item.original || "The referenced bullet was not found."}
                              </p>
                            </div>
                            <div className="min-w-0 rounded-lg bg-[#edf8f1] px-3 py-2.5 text-sm leading-6 text-[#126344]">
                              <p className="mb-1 text-xs font-medium">+ After</p>
                              <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                                {item.suggested}
                              </p>
                            </div>
                          </div>
                        )}
                        <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-5 text-[#617581] [overflow-wrap:anywhere]">
                          {item.sourceNote}
                        </p>
                        <p
                          title={reason}
                          className="mt-1 whitespace-pre-wrap break-words text-[11px] leading-4 text-[#71808a] [overflow-wrap:anywhere]"
                        >
                          JD quote: {item.postingQuote}
                        </p>
                        {!verified && item.verificationErrors.length ? (
                          <p className="mt-1 break-words text-xs text-amber-800 [overflow-wrap:anywhere]">
                            {item.verificationErrors.join(" ")}
                          </p>
                        ) : null}
                        {item.proofOpen ? (
                          <label className="mt-3 block text-xs font-medium text-[#526077]">
                            Your proof
                            <textarea
                              value={item.proof}
                              onChange={(event) =>
                                updateReviewItem(item.id, { proof: event.target.value })
                              }
                              maxLength={500}
                              rows={2}
                              placeholder="Describe the real project or result that supports this wording."
                              className="mt-2 w-full min-w-0 resize-y rounded-lg border border-[#b9ccc7] p-3 text-sm outline-none focus:border-[#277083]"
                            />
                          </label>
                        ) : null}
                        <div className="mt-3 flex min-w-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={!verified}
                            onClick={() => updateReviewItem(item.id, { decision: "accepted" })}
                            className={`rounded-md border px-3 py-1.5 text-xs font-medium ${item.decision === "accepted" ? "border-emerald-700 bg-[#eaf7ef] text-[#126344]" : "border-[#9abdb1] text-[#145f5d] disabled:opacity-40"}`}
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => updateReviewItem(item.id, { decision: "rejected" })}
                            className={`rounded-md border px-3 py-1.5 text-xs font-medium ${item.decision === "rejected" ? "border-rose-300 bg-rose-50 text-rose-800" : "border-[#cbd8d2] text-[#526077]"}`}
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateReviewItem(item.id, {
                                editing: !item.editing,
                                editDraft: item.suggested,
                              })
                            }
                            className="rounded-md border border-[#cbd8d2] px-3 py-1.5 text-xs text-[#526077]"
                          >
                            Edit
                          </button>
                          {!verified ? (
                            <button
                              type="button"
                              disabled={!item.referenceValid || !item.quoteVerified}
                              onClick={() =>
                                updateReviewItem(item.id, {
                                  proofOpen: !item.proofOpen,
                                  decision: "pending",
                                })
                              }
                              className="rounded-lg px-3 py-2 text-xs text-[#526077] underline disabled:opacity-40"
                            >
                              {item.proofOpen ? "Hide proof" : "Add proof"}
                            </button>
                          ) : null}
                        </div>
                      </article>
                    );
                  })
                ) : (
                  <p className="bg-white p-4 text-sm text-[#617581]">
                    No supported changes were found for this job.
                  </p>
                )}

                {hasPriorityChanges ? (
                  <article className="min-w-0 bg-white p-4">
                    <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-sm font-semibold">Reorder bullet and skill priority</h2>
                        <p className="mt-1 text-xs text-[#617581]">
                          Only existing bullets and skills are reordered.
                        </p>
                        {!proposal.priority.verified ? (
                          <p className="mt-2 break-words text-xs text-amber-800">
                            {proposal.priority.verificationErrors.join(" ")}
                          </p>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-xs text-[#617581]">
                        {proposal.priority.verified ? "Verified" : "Needs review"}
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!proposal.priority.verified}
                        onClick={() => setPriorityDecision("accepted")}
                        className={`rounded-lg border px-3 py-2 text-xs ${priorityDecision === "accepted" ? "border-emerald-700 bg-emerald-700 text-white" : "border-[#9abdb1] text-[#145f5d] disabled:opacity-40"}`}
                      >
                        Accept priority
                      </button>
                      <button
                        type="button"
                        onClick={() => setPriorityDecision("rejected")}
                        className="rounded-lg border border-[#cbd8d2] px-3 py-2 text-xs text-[#526077]"
                      >
                        Leave as-is
                      </button>
                    </div>
                  </article>
                ) : null}

                {proposal.missingSkills.length ? (
                  <details className="bg-white p-4">
                    <summary className="cursor-pointer text-sm font-medium text-[#344b56]">
                      Missing requirements kept separate ({proposal.missingSkills.length})
                    </summary>
                    <ul className="mt-3 space-y-2">
                      {proposal.missingSkills.map((item) => (
                        <li
                          key={item.skill}
                          className="break-words text-xs leading-5 text-[#526077] [overflow-wrap:anywhere]"
                        >
                          <span className="font-semibold text-[#233847]">{item.skill}</span>
                          {item.proofNote ? ` · Proof: ${item.proofNote}` : " · Skipped"}
                          {item.postingQuote ? ` · Posting: “${item.postingQuote}”` : ""}
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            )}

            {confirmUnverified ? (
              <div
                role="alertdialog"
                aria-labelledby="unverified-title"
                className="mt-4 bg-amber-50 p-4"
              >
                <h2 id="unverified-title" className="text-sm font-semibold text-amber-950">
                  Leave unverified changes out?
                </h2>
                <p className="mt-1 text-xs leading-5 text-amber-900">
                  {unresolvedCount} suggestion
                  {unresolvedCount === 1 ? " still needs" : "s still need"} evidence. They will not
                  appear in the final resume.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmUnverified(false);
                      void continueToFinal();
                    }}
                    className="rounded-lg bg-[#0b1220] px-3 py-2 text-xs font-semibold text-white"
                  >
                    Leave them out and continue
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmUnverified(false)}
                    className="rounded-lg border border-[#b9ccc7] bg-white px-3 py-2 text-xs"
                  >
                    Review proof
                  </button>
                </div>
              </div>
            ) : null}
            <p className="mt-3 text-xs text-[#617581]">
              {
                reviewItems.filter((item) => item.decision === "accepted" && rewriteVerified(item))
                  .length
              }{" "}
              accepted · {reviewItems.filter((item) => item.decision === "rejected").length}{" "}
              rejected · {unresolvedCount} need proof
            </p>
          </div>
        </section>
      ) : null}

      {step === "final" && finalCsv ? (
        <section className="mx-auto mt-4 grid w-full min-w-0 max-w-[1064px] grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-[280px_minmax(0,1fr)]">
          {!standalone ? (
            <header className="col-span-full flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-[#e5e5df] px-1 py-3">
              <h1 className="min-w-0 flex-1 truncate text-lg font-semibold text-[#14181f]">
                {role || "Tailored resume"}
                {company ? <span className="font-normal text-[#687078]"> · {company}</span> : null}
              </h1>
              <div className="flex min-w-0 flex-wrap items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setStep("job")}
                  className="rounded-full px-3 py-2 text-sm font-medium text-[#344b56] hover:bg-[#e9eeeb]"
                >
                  Edit JD
                </button>
                <button
                  type="button"
                  onClick={() => setStep("review")}
                  className="rounded-full px-3 py-2 text-sm font-medium text-[#344b56] hover:bg-[#e9eeeb]"
                >
                  Review changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAskTruPinnedLine("");
                    setAskTruInitialGap(null);
                    setAskTruOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-[#344b56] hover:bg-[#e9eeeb]"
                >
                  <TruMascot className="size-5" /> Ask Tru
                </button>
                {moreMenu}
                <button
                  type="button"
                  onClick={downloadReviewedPdf}
                  className="rounded-full bg-[#0f5c5c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b4c4c]"
                >
                  Download PDF
                </button>
              </div>
            </header>
          ) : null}

          <div
            className="col-span-full grid grid-cols-2 rounded-full bg-white p-1 lg:hidden"
            role="tablist"
            aria-label="Results panels"
          >
            {(["match", "resume"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={mobileResultsTab === tab}
                onClick={() => setMobileResultsTab(tab)}
                className={`rounded-full px-4 py-2 text-sm font-medium capitalize ${mobileResultsTab === tab ? "bg-[#0f5c5c] text-white" : "text-[#344b56]"}`}
              >
                {tab}
              </button>
            ))}
          </div>
          <aside
            className={`min-w-0 self-start bg-white p-4 lg:sticky lg:top-4 lg:block ${mobileResultsTab === "match" ? "block" : "hidden"}`}
          >
            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2 tabular-nums">
                  {baseMatchScore === matchScore ? (
                    <span className="text-2xl font-semibold tracking-[-0.02em] text-[#0f5c5c]">
                      {matchScore}%
                    </span>
                  ) : (
                    <>
                      <span className="text-sm font-medium text-[#6b7280]">{baseMatchScore}%</span>
                      <span aria-hidden="true" className="text-xs text-[#6b7280]">
                        →
                      </span>
                      <span className="text-2xl font-semibold tracking-[-0.02em] text-[#0f5c5c]">
                        {matchScore}%
                      </span>
                    </>
                  )}
                  <p className="mt-2 text-sm text-[#526077]">
                    {matched.length} of {requirements.length} matched
                  </p>
                </div>
              </div>
              <div
                className="mt-1 h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-[#e7eeeb]"
                role="progressbar"
                aria-label="Resume match score"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={matchScore}
              >
                <div
                  className="h-full rounded-full bg-[#0f5c5c]"
                  style={{ width: `${matchScore}%` }}
                />
              </div>
            </div>
            <p className="mt-2 inline-flex items-center gap-1 text-xs text-[#64736f]">
              Estimate only{" "}
              <span
                role="img"
                aria-label="Not a guarantee of passing any ATS"
                title="This estimate is not a guarantee of passing any ATS."
                className="inline-grid size-4 cursor-help place-items-center rounded-full border border-[#99aaa4] text-[10px] font-bold"
              >
                i
              </span>
            </p>
            <button
              type="button"
              disabled={!wizardSkills.length}
              onClick={() => openSkillWizard()}
              className="mt-4 w-full rounded-xl bg-[#0f5c5c] px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b4c4c] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
            >
              Check {missing.length} missing skills
            </button>
            <div
              className="mt-5 grid grid-cols-3 border-b border-[#e5e5df] text-center text-xs"
              role="tablist"
              aria-label="Job requirements"
            >
              {(["missing", "partial", "matched"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={reviewReqTab === tab}
                  onClick={() => setReviewReqTab(tab)}
                  className={`border-b-2 px-1 pb-2 font-semibold capitalize ${reviewReqTab === tab ? "border-[#0f5c5c] text-[#14181f]" : "border-transparent text-[#66756f]"}`}
                >
                  {tab === "partial" ? "Partial" : tab} (
                  {tab === "missing"
                    ? missing.length
                    : tab === "partial"
                      ? learningOnly.length
                      : matched.length}
                  )
                </button>
              ))}
            </div>
            <ul className="mt-2 min-w-0 space-y-1">
              {(reviewReqTab === "missing"
                ? missing
                : reviewReqTab === "partial"
                  ? learningOnly
                  : matched
              ).map((item) => {
                const mustHave = mustHaveSkills.includes(item.skill);
                const StatusIcon =
                  item.status === "matched"
                    ? CheckCircle2
                    : item.status === "learning"
                      ? CircleAlert
                      : CircleHelp;
                return (
                  <li key={item.skill} className="min-w-0">
                    <button
                      type="button"
                      aria-expanded={item.status === "missing" && activeMissingSkill === item.skill}
                      onClick={() =>
                        item.status === "missing"
                          ? toggleMissingExperience(item.skill)
                          : focusResumeEvidence(item.evidence)
                      }
                      className="flex w-full min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-[#f4f6f3]"
                    >
                      <StatusIcon className="size-4 shrink-0 text-[#526077]" aria-hidden="true" />
                      {mustHave ? (
                        <span
                          className="size-1.5 shrink-0 rounded-full bg-[#0f5c5c]"
                          aria-label="Must-have requirement"
                        />
                      ) : null}
                      <span className="min-w-0 flex-1 break-words">{item.skill}</span>
                      <span className="shrink-0 text-[11px] text-[#687078]">
                        {item.status === "learning"
                          ? "Partial"
                          : item.status === "matched"
                            ? "Matched"
                            : "Missing"}
                      </span>
                    </button>
                    {item.status === "missing" && activeMissingSkill === item.skill
                      ? missingExperienceCard(item.skill)
                      : null}
                  </li>
                );
              })}
            </ul>
            {mustHaveSkills.length ? (
              <p className="mt-2 text-[11px] text-[#687078]">
                <span className="mr-1.5 inline-block size-1.5 rounded-full bg-[#0f5c5c]" />
                Dot marks must-have requirements
              </p>
            ) : null}
            <div className="mt-4 border-t border-[#e5e5df] pt-3">
              <button
                type="button"
                aria-expanded={atsOpen}
                onClick={() => setAtsOpen((open) => !open)}
                className="flex w-full min-w-0 items-center justify-between gap-2 text-left text-sm font-semibold text-[#14181f]"
              >
                <span className="min-w-0">ATS readiness: {atsSummary.label}</span>
                <span aria-hidden="true" className="shrink-0 text-[#526077]">
                  {atsOpen ? "−" : "+"}
                </span>
              </button>
              {atsOpen && atsReport ? (
                <>
                  {mustHaveRetrying ? (
                    <p className="mt-2 text-[11px] text-[#687078]">
                      Re-checking requirements in the job posting…
                    </p>
                  ) : null}
                  {renderAtsChecks()}
                  {renderAtsContactEditor()}
                  {renderAtsShortenProposal()}
                  {renderAtsPdfCheck()}
                </>
              ) : null}
            </div>
            <p className="mt-5 border-t border-[#e5e5df] pt-3 text-xs font-medium text-[#344b56]">
              No invented facts
            </p>
          </aside>

          <div
            className={`mx-auto w-full min-w-0 max-w-[760px] ${mobileResultsTab === "resume" ? "block" : "hidden"} lg:block`}
          >
            <article className="min-w-0 rounded-2xl border border-[#e1e9e5] bg-white p-4 shadow-sm sm:p-5">
              <header className="flex min-w-0 items-center gap-3 border-b border-[#e8eeeb] pb-4">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#edf6f3]">
                  <ShieldCheck className="size-5 text-[#277083]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#277083]">
                    Review before saving
                  </p>
                  <h2 className="mt-0.5 text-lg font-semibold tracking-tight text-[#0b1220]">
                    Final check
                  </h2>
                  <p className="mt-0.5 text-xs leading-5 text-[#617581]">
                    Check the tailored resume, then save or download it.
                  </p>
                </div>
              </header>
              <section className="mt-4" aria-labelledby="resume-checks-title">
                <h3 id="resume-checks-title" className="mb-2 text-xs font-semibold text-[#344b56]">
                  Resume checks
                </h3>
                <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                  <CheckRow
                    label="Single-column layout"
                    value={singleColumnCheck?.detail ?? "Checking layout..."}
                    good={singleColumnCheck?.status === "pass"}
                  />
                  <CheckRow
                    label="Length"
                    value={formatA4PageEstimate(estimatedPageCount)}
                    good={estimatedPageCount !== null && estimatedPageCount <= 1}
                    pending={estimatedPageCount === null}
                    advisory={estimatedPageCount !== null && estimatedPageCount > 1}
                  />
                  <CheckRow
                    label="PDF contact details"
                    value={pdfContactCheck?.detail ?? "Checking PDF contact details..."}
                    good={pdfContactCheck?.status === "pass"}
                    pending={pdfContactCheck?.status === "pending"}
                  />
                  <CheckRow
                    label="Truth check"
                    value={
                      unverifiedLeftOut === 0
                        ? "No unverified claims found"
                        : `${unverifiedLeftOut} unverified ${unverifiedLeftOut === 1 ? "line" : "lines"} removed`
                    }
                    good={unverifiedLeftOut === 0}
                  />
                </div>
              </section>
              {renderFinalAtsReadiness()}
              <p className="mt-4 rounded-lg border border-[#e6ece8] bg-[#f8faf9] px-3 py-2.5 text-xs leading-5 text-[#526077]">
                Accepted edits are merged into a fresh copy of your original resume. Rejected and
                unverified claims are left out.
              </p>
              <div className="mt-4 border-t border-[#e8eeeb] pt-4">
                <label className="block text-xs font-semibold text-[#344b56]">
                  Save version as
                  <input
                    value={saveName}
                    maxLength={100}
                    onChange={(event) => setSaveName(event.target.value)}
                    className="mt-1.5 w-full min-w-0 rounded-lg border border-[#b9ccc7] bg-white px-3 py-2.5 text-sm font-normal text-[#0b1220] outline-none focus:border-[#277083] focus:ring-2 focus:ring-[#277083]/15"
                  />
                </label>
              </div>
            </article>
            <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2">
              <div
                className="flex min-w-0 flex-wrap items-center gap-1 rounded-full bg-white p-1"
                role="tablist"
                aria-label="Resume comparison view"
              >
                {(["diff", "final", "original"] as const).map((view) => (
                  <button
                    key={view}
                    type="button"
                    role="tab"
                    aria-selected={reviewView === view}
                    onClick={() => setReviewView(view)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize ${reviewView === view ? "bg-[#14181f] text-white" : "text-[#617581] hover:bg-[#edf2ef]"}`}
                  >
                    {view}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 text-xs">
                <span className="text-emerald-800">+ Added</span>
                <span className="text-rose-800">− Removed</span>
              </div>
            </div>
            {missingToast ? (
              <div
                role="status"
                className="no-print mb-3 flex items-center justify-between rounded-lg border border-[#D1FAE5] bg-[#F4FDF8] px-3 py-2 text-xs text-[#064E3B]"
              >
                <span>{missingToast.message}</span>
                {missingToast.undoId ? (
                  <button
                    type="button"
                    onClick={undoMissingAction}
                    className="font-semibold underline"
                  >
                    Undo
                  </button>
                ) : null}
              </div>
            ) : null}
            {currentResume ? (
              <div className="mt-3">
                <TailorResumeDocument
                  data={currentResume}
                  view={reviewView}
                  reviewItems={reviewItems}
                  highlightedLine={highlightedLine}
                  onHighlight={setHighlightedLine}
                  onAskTru={(line) => {
                    setAskTruPinnedLine(line);
                    setAskTruInitialGap(null);
                    setAskTruOpen(true);
                  }}
                  onUpdate={updateReviewItem}
                />
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {showTailorUpgrade ? (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-[#0b1220]/55 p-4 backdrop-blur-[3px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowTailorUpgrade(false);
              setShowApiKeyEntry(false);
              setApiKeyDraft("");
              setApiKeyError("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tailor-upgrade-title"
            className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-[#d9e6e1] bg-white shadow-[0_28px_90px_-32px_rgba(11,18,32,.55)]"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                setShowTailorUpgrade(false);
                setShowApiKeyEntry(false);
                setApiKeyDraft("");
                setApiKeyError("");
              }}
              className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full border border-[#dce7e2] bg-white/90 text-[#526077] transition hover:bg-[#f2f7f4]"
            >
              <X className="size-4" />
            </button>
            <div className="bg-gradient-to-br from-[#eaf5f0] via-[#f7fbf9] to-white px-6 pb-5 pt-6 sm:px-7">
              <div className="flex items-center gap-3">
                <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-white bg-white shadow-sm">
                  <TruMascot className="h-11 w-10" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#277083]">
                    Tailor credits
                  </p>
                  <h2
                    id="tailor-upgrade-title"
                    className="mt-1 text-xl font-semibold tracking-[-0.025em] text-[#102b2a]"
                  >
                    You&apos;ve used your 3 free tailors <span aria-hidden="true">&#x1F389;</span>
                  </h2>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-[#526b62]">
                Your tailored resumes are saved. You can still edit, download and track them.
              </p>
            </div>
            <div className="space-y-3 px-6 pb-6 pt-5 sm:px-7">
              {!showApiKeyEntry ? (
                <>
                  <Link
                    href="/#pricing"
                    onClick={() => setShowTailorUpgrade(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0f6b68] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_20px_-14px_rgba(15,107,104,.8)] transition hover:bg-[#0b5856] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b68]"
                  >
                    Get more credits <ArrowRight className="size-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setShowApiKeyEntry(true);
                      setApiKeyError("");
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[#c8d9d2] bg-white px-5 py-3 text-sm font-semibold text-[#245b6c] transition hover:bg-[#f5faf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#277083]"
                  >
                    <KeyRound className="size-4" /> Use my own API key
                  </button>
                </>
              ) : (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const key = apiKeyDraft.trim();
                    if (key.length < 20) {
                      setApiKeyError("Enter a valid Anthropic API key to continue.");
                      return;
                    }
                    setByokApiKey(key);
                    setShowTailorUpgrade(false);
                    setShowApiKeyEntry(false);
                    setApiKeyDraft("");
                    setApiKeyError("");
                    setError("");
                  }}
                  className="rounded-2xl border border-[#dce8e3] bg-[#f8fbf9] p-4"
                >
                  <label
                    htmlFor="tailor-own-api-key"
                    className="block text-sm font-semibold text-[#172737]"
                  >
                    Anthropic API key
                  </label>
                  <input
                    id="tailor-own-api-key"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={apiKeyDraft}
                    onChange={(event) => {
                      setApiKeyDraft(event.target.value);
                      setApiKeyError("");
                    }}
                    maxLength={256}
                    placeholder="sk-ant-…"
                    className="mt-2 w-full rounded-xl border border-[#c8d9d2] bg-white px-3.5 py-3 text-sm outline-none transition placeholder:text-[#9aaba4] focus:border-[#277083] focus:ring-4 focus:ring-[#277083]/10"
                  />
                  <p className="mt-2 text-xs leading-5 text-[#61736c]">
                    Used for this session only. It is sent to Vizify to make Anthropic requests and
                    is not saved in your browser.
                  </p>
                  {apiKeyError ? (
                    <p role="alert" className="mt-2 text-xs font-medium text-[#a4513b]">
                      {apiKeyError}
                    </p>
                  ) : null}
                  <div className="mt-4 flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowApiKeyEntry(false);
                        setApiKeyDraft("");
                        setApiKeyError("");
                      }}
                      className="rounded-full px-4 py-2.5 text-sm font-medium text-[#526077] hover:bg-white"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={apiKeyDraft.trim().length < 20}
                      className="rounded-full bg-[#0f6b68] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0b5856] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      Use key this session
                    </button>
                  </div>
                </form>
              )}
              <p className="pt-1 text-center text-xs text-[#73847d]">
                Your tailored resumes remain saved and available to download.
              </p>
            </div>
          </section>
        </div>
      ) : null}
      {resumeDialogOpen ? (
        <div
          className="fixed inset-0 z-[90] grid place-items-center bg-[#0b1220]/55 p-4 backdrop-blur-[3px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !resumeLoading) setResumeDialogOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-resume-title"
            className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#e3ebe8] bg-gradient-to-r from-[#f2f8f5] to-white px-5 py-5 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#277083]">
                  Your starting point
                </p>
                <h2 id="upload-resume-title" className="mt-1 text-xl font-semibold text-[#0b1220]">
                  Upload a resume
                </h2>
                <p className="mt-1 text-sm text-[#526077]">
                  Choose a PDF or DOCX to use for this tailoring session.
                </p>
              </div>
              <button
                type="button"
                disabled={resumeLoading}
                aria-label="Close upload dialog"
                onClick={() => setResumeDialogOpen(false)}
                className="rounded-full p-2 text-[#526077] hover:bg-[#edf4f1] disabled:opacity-50"
              >
                <X className="size-5" />
              </button>
            </div>
            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragOver(false);
                if (resumeLoading) return;
                const file = event.dataTransfer.files[0];
                if (file) void importBaseResume(file);
              }}
              className={`mx-5 my-5 rounded-2xl border-2 border-dashed px-5 py-9 text-center transition sm:mx-6 ${dragOver ? "border-[#277083] bg-[#eef5f2]" : "border-[#c9d9d2] bg-[#f8fbf9]"}`}
            >
              <input
                ref={resumeFileInput}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(event) => void handleResumeFile(event)}
                className="sr-only"
                disabled={resumeLoading}
                aria-label="Choose a PDF or DOCX resume"
              />
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#e6f1ec] text-[#277083]">
                <Upload className="size-6" />
              </div>
              <p className="mt-4 text-base font-semibold text-[#172737]">Drag your resume here</p>
              <p className="mt-1 text-sm text-[#617581]">PDF or DOCX</p>
              <button
                type="button"
                disabled={resumeLoading}
                onClick={() => resumeFileInput.current?.click()}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#0b1220] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#233847] disabled:opacity-50"
              >
                {resumeLoading ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    {resumeImportStage || "Importing resume…"}
                  </>
                ) : (
                  "Browse files"
                )}
              </button>
              {resumeLoading && (
                <p role="status" className="mt-3 text-sm text-[#617581]">
                  Starting the resume reader, this can take a minute.
                </p>
              )}
              {resumeUploadError ? (
                <p role="alert" className="mt-4 text-sm font-medium text-red-700">
                  {resumeUploadError}
                </p>
              ) : null}
            </div>
            <div className="flex justify-end border-t border-[#e3ebe8] px-5 py-4 sm:px-6">
              <button
                type="button"
                disabled={resumeLoading}
                onClick={() => setResumeDialogOpen(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#526077] hover:bg-[#f3f7f5] disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </section>
        </div>
      ) : null}

      <MissingSkillsWizard
        open={skillWizardOpen}
        suspended={askTruOpen}
        skills={wizardSkills}
        currentIndex={wizardIndex}
        progress={skillWizardSession.progress}
        addedCount={wizardAddedCount}
        skippedCount={wizardSkippedCount}
        newScore={wizardNewScore}
        generatingSkill={skillWizardDrafting}
        onClose={() => setSkillWizardOpen(false)}
        onIndexChange={setSkillWizardIndex}
        onLevelChange={changeWizardLevel}
        onProofChange={(skill, proof) => updateSkillWizardProgress(skill, { proof })}
        onDraftChange={(skill, draft) => updateSkillWizardProgress(skill, { draft })}
        onDraft={startWizardDraft}
        onSaveEdit={(skill, draft) =>
          updateSkillWizardProgress(skill, {
            proof: draft,
            draft: "",
            proposalCsv: "",
            status: "pending",
          })
        }
        onAccept={acceptWizardProposal}
        onSkip={skipWizardSkill}
        onApply={applySkillWizard}
      />
      <AskTruDrawer
        open={askTruOpen}
        onClose={() => {
          setAskTruOpen(false);
          setSkillWizardDrafting("");
          setAtsShortenFlow(false);
        }}
        csv={
          skillWizardOpen
            ? wizardCsv
            : step === "final"
              ? finalCsv
              : reviewPreviewCsv || activeBaseCsv
        }
        role={role}
        jobText={jobText}
        requirements={requirements}
        pinnedLine={askTruPinnedLine}
        initialGap={askTruInitialGap}
        onAccept={acceptChatProposal}
        onVerifiedProposal={
          skillWizardOpen
            ? handleWizardVerifiedProposal
            : atsShortenFlow
              ? handleAtsShortenProposal
              : undefined
        }
        initialSessionId={tailorSessionId}
        ownApiKey={byokApiKey}
        onBalanceChange={(balance) =>
          setQuota((current) => ({
            limit: 3,
            used: current?.used ?? 0,
            remaining: balance,
            unlimited: false,
            totalUsed: current?.totalUsed ?? 0,
            balance,
          }))
        }
        onNoCredits={() => {
          setAskTruOpen(false);
          setAtsShortenFlow(false);
          setShowTailorUpgrade(true);
        }}
      />

      {error && !standalone ? (
        <div
          role="alert"
          className="mx-auto mt-4 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          <span>{error}</span>
          {analysisRetryAvailable && step === "job" ? (
            <button
              type="button"
              disabled={analyzing}
              onClick={() => void analyzeJob()}
              className="rounded-lg border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-800 disabled:opacity-50"
            >
              {analyzing ? "Retrying..." : "Retry analysis"}
            </button>
          ) : null}
        </div>
      ) : null}
      {showTrackerUpgrade ? (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-[#0b1220]/50 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowTrackerUpgrade(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tracker-limit-title"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#277083]">
                  Applications
                </p>
                <h2 id="tracker-limit-title" className="mt-2 text-xl font-semibold">
                  Your tracker is full
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTrackerUpgrade(false)}
                aria-label="Close upgrade dialog"
                className="rounded-full p-1.5 text-[#617581] hover:bg-[#f1f6f3]"
              >
                <X className="size-5" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-6 text-[#617581]">
              Free accounts can track up to five jobs. Upgrade to keep every application in your
              pipeline.
            </p>
            <div className="mt-5 flex gap-2">
              <Link
                href="/#pricing"
                onClick={() => setShowTrackerUpgrade(false)}
                className="rounded-full bg-[#0b1220] px-4 py-2.5 text-sm font-semibold text-white"
              >
                See plans
              </Link>
              <button
                type="button"
                onClick={() => setShowTrackerUpgrade(false)}
                className="rounded-full border border-[#b9ccc7] px-4 py-2.5 text-sm text-[#526077]"
              >
                Maybe later
              </button>
            </div>
          </section>
        </div>
      ) : null}
      {!busy && step !== "review" && step !== "final" ? (
        <div className="mx-auto mt-5 flex max-w-6xl justify-start">
          <button
            type="button"
            onClick={() => {
              if (step === "job")
                router.push(projectId ? `/editor/${encodeURIComponent(projectId)}` : "/editor");
              else setStep("job");
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526077] hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            {step === "job" ? "Back to resume" : "Previous step"}
          </button>
        </div>
      ) : null}
      <ResumePdfSuccessPrompt
        open={resumePdfPrompt.open}
        onClose={resumePdfPrompt.close}
        onDismiss={resumePdfPrompt.dismiss}
        onComplete={resumePdfPrompt.complete}
        signedIn={signedIn}
        themeId={themeId}
        job={{
          kind: resumePdfPromptJob.kind,
          company,
          currentStatus: resumePdfPromptJob.status,
          onAddToBoard: signedIn
            ? saveToTracker
            : async () => {
                router.push("/sign-in?next=%2Ftracker");
                return true;
              },
          onMarkApplied: markPromptJobApplied,
          onOpenBoard: () => router.push("/tracker"),
        }}
      />
    </section>
  );
}

function CheckRow({
  label,
  value,
  good,
  pending = false,
  advisory = false,
}: {
  label: string;
  value: string;
  good: boolean;
  pending?: boolean;
  advisory?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[#e5ebe8] bg-[#fcfdfc] px-3 py-2.5">
      <div className="flex items-center gap-1.5">
        {pending ? (
          <CircleHelp className="size-3.5 shrink-0 text-[#7a8580]" />
        ) : advisory ? (
          <CircleAlert className="size-3.5 shrink-0 text-amber-700" />
        ) : good ? (
          <Check className="size-3.5 shrink-0 text-[#14794b]" />
        ) : (
          <X className="size-3.5 shrink-0 text-[#a34b19]" />
        )}
        <span className="text-xs font-semibold text-[#172737]">{label}</span>
      </div>
      <p className="mt-1.5 pl-5 text-xs leading-5 text-[#617581]">{value}</p>
    </div>
  );
}

type GhostRequirement = {
  id: string;
  skill: string;
  mustHave: boolean;
  section: ConfirmedMissing["section"];
};

function GhostSkillRow({
  requirement,
  active,
  confirming,
  description,
  onOpen,
  onCancel,
  onChange,
  onConfirm,
  onSkip,
}: {
  requirement: GhostRequirement;
  active: boolean;
  confirming: boolean;
  description: string;
  onOpen: () => void;
  onCancel: () => void;
  onChange: (value: string) => void;
  onConfirm: () => void;
  onSkip: () => void;
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => window.clearTimeout(timer);
  }, [confirming]);
  return (
    <div
      id={`ghost-${encodeURIComponent(requirement.skill)}`}
      data-ghost-row="true"
      className={`no-print scroll-mt-24 rounded-xl border border-dashed border-[#FDA4AF] bg-[#FFF9FA] p-3 transition ${active ? "ring-4 ring-[#F43F5E]/12" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid size-7 place-items-center rounded-lg bg-[#FFE4E6] text-[#BE123C]">
          +
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#881337]">
            {requirement.skill}
            {requirement.mustHave ? " · Must-have" : ""}
          </p>
          <p className="mt-0.5 text-[11px] text-[#BE123C]">
            Missing from your resume — not included in PDF unless confirmed
          </p>
        </div>
        {!confirming ? (
          <>
            <button
              type="button"
              onClick={onOpen}
              className="rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#047857]"
            >
              I have this
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="rounded-lg border border-[#FECDD3] bg-white px-3 py-1.5 text-xs font-medium text-[#525C68] hover:border-[#FDA4AF]"
            >
              Skip
            </button>
          </>
        ) : null}
      </div>
      {confirming ? (
        <div className="mt-3 rounded-xl border border-[#FECDD3] bg-white p-3">
          <label
            className="block text-xs font-semibold text-[#1F2937]"
            htmlFor={`ghost-confirm-${requirement.id}`}
          >
            Add a quick line about your {requirement.skill} experience (only your words are used):
          </label>
          <textarea
            ref={inputRef}
            id={`ghost-confirm-${requirement.id}`}
            rows={2}
            value={description}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                onCancel();
              }
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && description.trim())
                onConfirm();
            }}
            placeholder={`Describe a real example where you used ${requirement.skill}.`}
            className="mt-2 w-full resize-none rounded-lg border border-[#D4D8D6] bg-[#FAFBFB] px-3 py-2 text-[13px] leading-relaxed text-[#14181F] focus:border-[#059669] focus:outline-none focus:ring-2 focus:ring-[#10B981]/20"
          />
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#525C68]">
              Saves into <strong>{requirement.section}</strong> and includes it in your PDF.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-lg px-3 py-1.5 text-xs text-[#525C68]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!description.trim()}
                onClick={onConfirm}
                className="rounded-lg bg-[#059669] px-3.5 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#D1D5DB]"
              >
                Confirm &amp; add
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TailorResumeDocument({
  data,
  view,
  reviewItems,
  highlightedLine,
  onHighlight,
  onAskTru,
  onUpdate,
  missingRequirements = [],
  activeGhostSkill = null,
  confirmingGhost = null,
  confirmGhostText = "",
  onOpenGhost,
  onCancelGhost,
  onChangeGhost,
  onConfirmGhost,
  onSkipGhost,
  confirmedAdditions = [],
  onRemoveConfirmed,
}: {
  data: ResumeData;
  view: "diff" | "final" | "original";
  reviewItems: ReviewItem[];
  highlightedLine: string;
  onHighlight: (lineId: string) => void;
  onAskTru: (line: string) => void;
  onUpdate: (id: string, patch: Partial<ReviewItem>) => void;
  missingRequirements?: GhostRequirement[];
  activeGhostSkill?: string | null;
  confirmingGhost?: string | null;
  confirmGhostText?: string;
  onOpenGhost?: (skill: string) => void;
  onCancelGhost?: () => void;
  onChangeGhost?: (value: string) => void;
  onConfirmGhost?: (skill: string) => void;
  onSkipGhost?: (skill: string) => void;
  confirmedAdditions?: ConfirmedMissing[];
  onRemoveConfirmed?: (id: string) => void;
}) {
  function renderGhostRows(section: GhostRequirement["section"]) {
    if (
      view !== "diff" ||
      !onOpenGhost ||
      !onCancelGhost ||
      !onChangeGhost ||
      !onConfirmGhost ||
      !onSkipGhost
    )
      return null;
    const rows = missingRequirements.filter((item) => item.section === section);
    if (!rows.length) return null;
    return (
      <div className="no-print mt-4 space-y-2.5">
        <p className="text-xs font-semibold text-[#BE123C]">
          Missing from your resume · confirm to add to your PDF
        </p>
        {rows.map((requirement) => (
          <GhostSkillRow
            key={requirement.id}
            requirement={requirement}
            active={activeGhostSkill === requirement.skill}
            confirming={confirmingGhost === requirement.skill}
            description={confirmingGhost === requirement.skill ? confirmGhostText : ""}
            onOpen={() => onOpenGhost(requirement.skill)}
            onCancel={onCancelGhost}
            onChange={onChangeGhost}
            onConfirm={() => onConfirmGhost(requirement.skill)}
            onSkip={() => onSkipGhost(requirement.skill)}
          />
        ))}
      </div>
    );
  }
  function lineClass(lineId: string) {
    return `group relative min-w-0 rounded-sm transition ${highlightedLine === lineId ? "bg-[#e5f3ef] ring-2 ring-[#0f5c5c]/25" : ""}`;
  }

  function askButton(text: string) {
    return (
      <button
        type="button"
        onClick={() => onAskTru(text)}
        className="absolute -right-1 -top-2 z-10 hidden items-center gap-1 rounded-full bg-white px-2 py-1 text-[11px] font-medium text-[#0f5c5c] shadow-sm ring-1 ring-[#d8e3df] group-hover:inline-flex group-focus-within:inline-flex focus-visible:inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
      >
        <Sparkles className="size-3" /> Ask Tru
      </button>
    );
  }

  function bulletContent(item: ReviewItem) {
    if (view !== "diff") return item.original;
    if (item.editing) {
      return (
        <div className="mt-2">
          <textarea
            value={item.editDraft}
            onChange={(event) => onUpdate(item.id, { editDraft: event.target.value })}
            maxLength={1_000}
            rows={3}
            className="w-full min-w-0 resize-y rounded-lg border border-[#b9ccc7] p-3 text-sm outline-none focus:border-[#0f5c5c]"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdate(item.id, {
                  suggested: item.editDraft.trim(),
                  edited: normalize(item.editDraft) !== normalize(item.initialSuggested),
                  editing: false,
                  decision: "pending",
                  proof: "",
                })
              }
              className="rounded-full bg-[#0f5c5c] px-3 py-1.5 text-xs font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
            >
              Save edit
            </button>
            <button
              type="button"
              onClick={() => onUpdate(item.id, { editing: false, editDraft: item.suggested })}
              className="rounded-full px-3 py-1.5 text-xs text-[#526077] focus-visible:outline-2 focus-visible:outline-[#0f5c5c]"
            >
              Cancel
            </button>
          </div>
        </div>
      );
    }
    return (
      <div className="mt-2 grid min-w-0 gap-2">
        <div className="min-w-0 rounded-lg bg-rose-50 px-3 py-2">
          <p className="text-[11px] font-medium text-rose-800">− Before</p>
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-rose-950 line-through decoration-[#ce5353] [overflow-wrap:anywhere]">
            {item.original || "The referenced bullet was not found."}
          </p>
        </div>
        <div className="min-w-0 rounded-lg bg-emerald-50 px-3 py-2">
          <p className="text-[11px] font-medium text-emerald-800">+ After</p>
          <p className="whitespace-pre-wrap break-words text-sm leading-6 text-emerald-950 [overflow-wrap:anywhere]">
            {item.suggested}
          </p>
        </div>
      </div>
    );
  }

  function renderBullet(jobId: string, bullet: string, bulletIndex: number, lineId: string) {
    const item = reviewItems.find(
      (review) => review.experienceId === jobId && review.bulletIndex === bulletIndex,
    );
    const confirmed = confirmedAdditions.find(
      (addition) => addition.section === "experience" && bullet.startsWith(`${addition.skill}:`),
    );
    const verified = item ? rewriteVerified(item) : false;
    return (
      <li
        key={lineId}
        id={`resume-${lineId}`}
        data-resume-line={lineId}
        className={`${lineClass(lineId)} ${item && view === "diff" ? `list-none rounded-xl border p-4 text-sm leading-6 ${item.decision === "accepted" ? "border-emerald-500 bg-white" : item.decision === "rejected" ? "border-rose-300 bg-white" : "border-[#d8e3de] bg-white"}` : `pl-1 text-sm leading-6 text-[#252a32] ${confirmed && view === "diff" ? "rounded-md bg-[#F4FDF8] ring-1 ring-[#A7F3D0]" : ""}`}`}
      >
        {confirmed && view === "diff" ? (
          <span className="mr-1 text-xs font-semibold text-[#047857]">Confirmed:</span>
        ) : null}
        {item && view === "diff" ? (
          <div
            className={`flex items-center gap-1.5 text-xs font-medium ${item.decision === "accepted" ? "text-emerald-800" : item.decision === "rejected" ? "text-rose-800" : verified ? "text-[#526077]" : "text-amber-800"}`}
          >
            {item.decision === "accepted" ? (
              <>
                <CheckCircle2 className="size-3.5" /> Accepted
              </>
            ) : item.decision === "rejected" ? (
              <>
                <X className="size-3.5 text-rose-700" /> Rejected
              </>
            ) : verified ? (
              <>
                <CircleHelp className="size-3.5 text-[#66756f]" /> Pending
              </>
            ) : (
              <>
                <CircleAlert className="size-3.5 text-amber-700" /> Needs proof
              </>
            )}
          </div>
        ) : null}
        {item && view === "diff" ? bulletContent(item) : bullet}
        {askButton(item && view === "diff" ? item.suggested : bullet)}
        {confirmed && onRemoveConfirmed ? (
          <button
            type="button"
            onClick={() => onRemoveConfirmed(confirmed.id)}
            className="no-print ml-2 rounded px-2 py-0.5 text-xs font-semibold text-[#047857] hover:bg-[#ECFDF5]"
          >
            Confirmed · Remove
          </button>
        ) : null}
        {item && view === "diff" ? (
          <div className="mt-3 min-w-0">
            {item.verificationErrors.length && !verified ? (
              <p className="mt-1 break-words text-xs text-amber-800 [overflow-wrap:anywhere]">
                {item.verificationErrors.join(" ")}
              </p>
            ) : null}
            {item.proofOpen ? (
              <label className="mt-2 block text-xs font-medium text-[#526077]">
                Your proof
                <textarea
                  value={item.proof}
                  onChange={(event) => onUpdate(item.id, { proof: event.target.value })}
                  maxLength={500}
                  rows={2}
                  placeholder="Describe the real project or result supporting this wording."
                  className="mt-1.5 w-full min-w-0 resize-y rounded-lg border border-[#b9ccc7] p-2.5 text-sm outline-none focus:border-[#0f5c5c]"
                />
              </label>
            ) : null}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!verified}
                onClick={() => onUpdate(item.id, { decision: "accepted" })}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c] ${item.decision === "accepted" ? "border-emerald-700 bg-[#eaf7ef] text-[#126344]" : "border-[#9abdb1] text-[#145f5d] disabled:opacity-40"}`}
              >
                Accept
              </button>
              <button
                type="button"
                onClick={() => onUpdate(item.id, { decision: "rejected" })}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c] ${item.decision === "rejected" ? "border-rose-300 bg-rose-50 text-rose-800" : "border-[#cbd8d2] text-[#526077]"}`}
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => onUpdate(item.id, { editing: true, editDraft: item.suggested })}
                className="rounded-md border border-[#cbd8d2] px-3 py-1.5 text-xs text-[#526077] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5c5c]"
              >
                Edit
              </button>
              {!verified ? (
                <button
                  type="button"
                  disabled={!item.referenceValid || !item.quoteVerified}
                  onClick={() =>
                    onUpdate(item.id, { proofOpen: !item.proofOpen, decision: "pending" })
                  }
                  className="rounded-full px-2 py-1.5 text-xs text-[#526077] underline disabled:opacity-40"
                >
                  {item.proofOpen ? "Hide proof" : "Add proof"}
                </button>
              ) : null}
            </div>
            <p className="mt-3 whitespace-pre-wrap break-words text-xs leading-5 text-[#617581] [overflow-wrap:anywhere]">
              {item.sourceNote}
            </p>
            <p className="mt-1 whitespace-pre-wrap break-words text-[11px] leading-4 text-[#71808a] [overflow-wrap:anywhere]">
              JD quote: {item.postingQuote}
            </p>
          </div>
        ) : null}
      </li>
    );
  }

  return (
    <article className="tailor-resume-sheet mx-auto w-full min-w-0 max-w-[760px] rounded-xl bg-white px-6 py-8 text-[#14181f] shadow-[0_14px_40px_-32px_rgba(20,24,31,.45)] sm:px-10 sm:py-11">
      <header className="border-b border-[#e7e8e4] pb-5 text-center">
        {data.profile.name ? (
          <h1 className="break-words text-3xl font-bold tracking-tight">{data.profile.name}</h1>
        ) : null}
        {data.profile.title ? (
          <p className="mt-1 break-words text-base font-semibold text-[#0f5c5c]">
            {data.profile.title}
          </p>
        ) : null}
        {[
          data.profile.email,
          data.profile.phone,
          data.profile.location,
          data.profile.website,
          data.profile.linkedin,
        ].filter(Boolean).length ? (
          <p className="mt-2 flex flex-wrap justify-center gap-x-2 text-xs leading-5 text-[#526077]">
            {[
              data.profile.email,
              data.profile.phone,
              data.profile.location,
              data.profile.website,
              data.profile.linkedin,
            ]
              .filter(Boolean)
              .map((value, index) => (
                <span key={`${value}-${index}`} className="min-w-0 break-all">
                  {value}
                </span>
              ))}
          </p>
        ) : null}
      </header>

      {data.profile.summary ? (
        <section className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0f5c5c]">
            Summary
          </h2>
          <div
            id="resume-summary"
            data-resume-line="summary"
            onFocus={() => onHighlight("summary")}
            className={`${lineClass("summary")} text-sm leading-6 text-[#252a32]`}
          >
            <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
              {data.profile.summary}
            </p>
            {askButton(data.profile.summary)}
            {confirmedAdditions
              .filter((item) => item.section === "summary")
              .map((item) =>
                onRemoveConfirmed ? (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onRemoveConfirmed(item.id)}
                    className="no-print ml-2 rounded px-2 py-0.5 text-xs font-semibold text-[#047857] hover:bg-[#ECFDF5]"
                  >
                    Confirmed · Remove {item.skill}
                  </button>
                ) : null,
              )}
          </div>
        </section>
      ) : null}
      {renderGhostRows("summary")}

      {data.jobs.length ? (
        <section className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0f5c5c]">
            Experience
          </h2>
          <div className="space-y-4">
            {data.jobs.map((job) => (
              <article key={job.id} className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <h3 className="min-w-0 break-words text-sm font-semibold">{job.role}</h3>
                  {job.dates ? (
                    <span className="shrink-0 text-xs text-[#526077]">{job.dates}</span>
                  ) : null}
                </div>
                {job.company ? (
                  <p className="mt-0.5 break-words text-sm text-[#526077]">{job.company}</p>
                ) : null}
                {job.achievements.length ? (
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {job.achievements.map((bullet, index) =>
                      renderBullet(job.id, bullet, index, `${job.id}-bullet-${index}`),
                    )}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {renderGhostRows("experience")}

      {data.skills.length ? (
        <section className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0f5c5c]">
            Skills
          </h2>
          <ul className="m-0 flex flex-wrap list-none gap-x-0 p-0">
            {data.skills.map((skill, index) => {
              const lineId = `skill-${index}`;
              const confirmed = confirmedAdditions.find(
                (item) => item.section === "skills" && item.skill === skill,
              );
              return (
                <li
                  key={lineId}
                  id={`resume-${lineId}`}
                  data-resume-line={lineId}
                  className={`${lineClass(lineId)} inline-flex max-w-full items-baseline text-sm leading-6 ${confirmed ? "text-[#047857]" : "text-[#344b56]"}`}
                >
                  {skill}
                  {index < data.skills.length - 1 ? (
                    <span aria-hidden="true" className="whitespace-pre text-[#64748b]">
                      {" · "}
                    </span>
                  ) : null}
                  {askButton(skill)}
                  {confirmed && onRemoveConfirmed ? (
                    <button
                      type="button"
                      aria-label={`Remove confirmed ${skill}`}
                      onClick={() => onRemoveConfirmed(confirmed.id)}
                      className="no-print ml-1 inline-grid size-4 place-items-center text-[#047857] hover:text-[#065f46]"
                    >
                      ×
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
      {renderGhostRows("skills")}

      {data.projects.length ? (
        <section className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0f5c5c]">
            Projects
          </h2>
          <div className="space-y-3">
            {data.projects.map((project) => (
              <article key={project.id} className="min-w-0">
                <h3 className="break-words text-sm font-semibold">{project.name}</h3>
                {project.subtitle ? (
                  <p className="text-xs text-[#526077]">{project.subtitle}</p>
                ) : null}
                {project.description ? (
                  <p className="mt-1 break-words text-sm leading-6 [overflow-wrap:anywhere]">
                    {project.description}
                  </p>
                ) : null}
                {project.meta ? (
                  <p className="mt-1 text-xs text-[#526077]">{project.meta}</p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {data.education.length ? (
        <section className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0f5c5c]">
            Education
          </h2>
          <div className="space-y-3">
            {data.education.map((education) => (
              <article
                key={education.id}
                className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1"
              >
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-semibold">{education.degree}</h3>
                  {education.institution ? (
                    <p className="break-words text-sm text-[#526077]">{education.institution}</p>
                  ) : null}
                  {education.details ? (
                    <p className="mt-1 text-sm leading-5">{education.details}</p>
                  ) : null}
                  {confirmedAdditions
                    .filter((item) => item.section === "education")
                    .map((item) =>
                      onRemoveConfirmed ? (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onRemoveConfirmed(item.id)}
                          className="no-print mr-2 mt-1 rounded px-2 py-0.5 text-xs font-semibold text-[#047857] hover:bg-[#ECFDF5]"
                        >
                          Confirmed · Remove {item.skill}
                        </button>
                      ) : null,
                    )}
                </div>
                {education.dates ? (
                  <span className="shrink-0 text-xs text-[#526077]">{education.dates}</span>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {renderGhostRows("education")}

      {data.certifications.length ? (
        <section className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-[#0f5c5c]">
            Certifications
          </h2>
          <div className="space-y-2">
            {data.certifications.map((certification) => (
              <p key={certification.id} className="break-words text-sm">
                <span className="font-semibold">{certification.title}</span>
                {certification.issuer ? ` · ${certification.issuer}` : ""}
                {certification.date ? ` · ${certification.date}` : ""}
              </p>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
