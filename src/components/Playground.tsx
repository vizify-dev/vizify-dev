"use client";

import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Menu,
  MenuButton,
  MenuItem,
  MenuItems,
} from "@headlessui/react";
import liveDot from "@/assets/icons/live-dot.svg";
import Button from "@/components/Button";
import { StateCard } from "@/components/ui/StateCard";
import Dashboard from "@/components/Dashboard";
import EditorPane from "@/components/EditorPane";
import { EditorShellSkeleton } from "@/components/editor/EditorShellSkeleton";
import ExportMenu from "@/components/ExportMenu";
import { buildResumePdfFilename, download, printHtml } from "@/lib/export";
import { ChevronDownIcon, DownloadIcon, EyeIcon, SaveIcon, UploadIcon } from "@/components/Icons";
import LegalFooter from "@/components/LegalFooter";
import Logo from "@/components/Logo";
import PhotoButton from "@/components/PhotoButton";
import ResizeHandle from "@/components/ResizeHandle";
import Select from "@/components/Select";
import OriginalPdfPreview from "@/components/editor/OriginalPdfPreview";
import ViewSwitch, { type View } from "@/components/ViewSwitch";
import {
  AI_TAILOR_ENABLED,
  ATS_OBSERVER_ENABLED,
  DEFAULT_VIEW,
  isViewEnabled,
} from "@/lib/features";
import AuthButton from "@/components/AuthButton";
import SaveStatus, { type SaveState } from "@/components/SaveStatus";
import SimpleResumeForm from "@/components/SimpleResumeForm";
import SectionsPanel from "@/components/simple-resume/SectionsPanel";
import { AiResumeHelper, AtsObserverPanel } from "@/components/simple-resume/ResumeToolsPanels";
import GuidedTailorPanel from "@/components/simple-resume/GuidedTailorPanel";
import SampleDataNotice from "@/components/simple-resume/SampleDataNotice";
import ResumePdfSuccessPrompt, {
  useFirstResumePdfPrompt,
} from "@/components/ResumePdfSuccessPrompt";
import { TAILOR_DRAFT_STORAGE_KEY } from "@/lib/tailor-draft";
import AdvancedPanel from "@/components/simple-resume/AdvancedPanel";
import { useUser } from "@/app/hooks/useUser";
import { DEFAULT_CSV } from "@/lib/table/defaults";
import { fileToPhoto } from "@/lib/resume/photo";
import { splitResumeTextElementsIntoLines } from "@/lib/resume/pdf-text-lines";
import { buildDocument } from "@/lib/table/preview";
import { buildResumeDocument, buildResumePreviewDocument, resumeToHtml } from "@/lib/resume";
import { parseCsv } from "@/lib/csv-parser";
import {
  copyResumeCsvRows,
  deleteResumeCsvRows,
  insertResumeCsvRows,
  updateResumeCsvFields,
  type ResumeInlineEdit,
  type ResumeInlineEditField,
} from "@/lib/resume/inline-edit";
import { importCandidateResumes } from "@/lib/resume/import-csv";
import { checkAts } from "@/lib/resume/ats-check";
import {
  createResumePreviewFile,
  isResumeDocumentFile,
  parseResumeUpload,
  wakeResumeParser,
} from "@/lib/resume/resume-parser-client";
import { importResumeFile } from "@/lib/resume/import-file";
import type { ResumeDocument } from "@/lib/resume/resume-document";
import { blueprintToCsv, getBlueprintById, getBlueprintThemeId } from "@/lib/resume/blueprints";
import { loadGuestResumeProject } from "@/lib/resume/guest-project-recovery";
import {
  getResumeSampleSections,
  migrateLegacyResumeSampleCsv,
  parseResumeWithSampleStatus,
  resumeCsvForTemplateSwitch,
} from "@/lib/resume/sample-data";
import { guestProjectLimitSignInHref } from "@/lib/guest-project-limit";
import {
  getOriginalResumeDocument,
  hasOriginalResumePdf,
  isOriginalResumeCsvCurrent,
  replaceOriginalResumeDocxPreview,
  saveOriginalResumeModel,
  saveOriginalResumeDocument,
  saveOriginalResumeDocumentWhenReady,
} from "@/lib/resume/original-pdf-storage";
import {
  parseResume,
  clearChangedResumeSampleFields,
  ResumeCsvError,
  toCsv,
  applyResumeStyle,
  DEFAULT_RESUME_STYLE,
  normalizeResumeStyle,
  type ResumeEditorMode,
  type NormalizedResumeStyleSettings,
  type ResumeStyleSettings,
} from "@/lib/resume/form";
import {
  getProfessionResumeStyle,
  PROFESSION_PRESETS,
  PROFESSION_STYLE_SETTINGS,
} from "@/lib/resume/presets";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DEFAULT_RESUME_CSV,
  DEFAULT_RESUME_THEME_ID,
  resolveResumeThemeCss,
  type ThemeOption,
} from "@/lib/resume/resume";
import { DEFAULT_ID_CARD_CSV, ID_CARD_THEMES, buildIdCardDocument } from "@/lib/cards";
import {
  clearLocal,
  clearCloudSaveFallback,
  createGuestProject,
  getCloudSaveFallback,
  getActiveGuestProjectId,
  getGuestProject,
  listGuestProjects,
  persistGuestModeSession,
  persist,
  persistProjectLocally,
  persistResumeMode,
  persistResumeStyle,
  restore,
  restoreGuestModeSession,
  restoreResumeMode,
  restoreResumeStyle,
  saveGuestProject,
  saveCloudSaveFallback,
  savePhoto,
  saveSidebar,
  VIEWS,
  GUEST_PROJECT_LIMIT,
  type Work,
} from "@/lib/storage";
import {
  ApiError,
  isRetryableSaveFailure,
  ProjectConflictError,
  getProject,
  listProjects,
  renameProject,
  saveProject,
  syncProject,
  type CloudProject,
} from "@/lib/cloud";
import { withTools } from "@/lib/table/tools";
import type { Theme } from "@/lib/table/themes";
import { boardThemeOptions } from "@/lib/jiraboard/board-themes";
import { buildBoardDocument } from "@/lib/jiraboard/render";
import { BOARD_CSV } from "@/lib/jiraboard/sample";
import { buildCardsDocument } from "@/lib/cards/render";
import { CARDS_CSV, LEGACY_CARDS_CSV } from "@/lib/cards/sample";
import { cardsThemeOptions, migrateLegacyCardsThemeCss } from "@/lib/cards/themes";
import { buildCertificatesDocument } from "@/lib/certificates/render";
import { CERTIFICATES_CSV } from "@/lib/certificates/sample";
import { certificatesThemeOptions } from "@/lib/certificates/themes";

function updateUploadedResumeText(
  document: ResumeDocument,
  previousCsv: string,
  nextCsv: string,
): ResumeDocument | null {
  const previousRows = parseCsv(previousCsv);
  const nextRows = parseCsv(nextCsv);
  const previousHeader = previousRows[0]?.map((column) => column.trim().toLowerCase());
  const nextHeader = nextRows[0]?.map((column) => column.trim().toLowerCase());
  if (!previousHeader?.length || !nextHeader || previousHeader.join("|") !== nextHeader.join("|")) {
    return null;
  }

  const lineDocument = splitResumeTextElementsIntoLines(document);
  if (!lineDocument) return null;
  const replacements = new Map<string, string>();
  const normalize = (value: string) => value.trim().replace(/\s+/g, " ");
  const sectionColumn = previousHeader.indexOf("section");
  const detailsColumn = previousHeader.indexOf("details");

  for (let rowIndex = 1; rowIndex < Math.min(previousRows.length, nextRows.length); rowIndex += 1) {
    const previousRow = previousRows[rowIndex] ?? [];
    const nextRow = nextRows[rowIndex] ?? [];
    if (previousRow.length !== nextRow.length) continue;

    for (let columnIndex = 0; columnIndex < previousHeader.length; columnIndex += 1) {
      const previousValue = previousRow[columnIndex] ?? "";
      const nextValue = nextRow[columnIndex] ?? "";
      if (previousValue === nextValue) continue;
      if (
        columnIndex === detailsColumn &&
        sectionColumn >= 0 &&
        /skill/i.test(previousRow[sectionColumn] ?? "")
      ) {
        const withoutGroupLabels = (value: string) =>
          value
            .split("|")
            .filter((skill) => !skill.trim().endsWith(":"))
            .map(normalize)
            .join("|");
        if (withoutGroupLabels(previousValue) === withoutGroupLabels(nextValue)) continue;
      }
      const previousText = normalize(previousValue);
      if (!previousText) continue;

      const matches = lineDocument.pages.flatMap((page) =>
        page.elements.filter(
          (element) =>
            element.type === "text" &&
            normalize(element.text) === previousText &&
            !replacements.has(element.id),
        ),
      );
      if (matches.length !== 1 || matches[0]?.type !== "text") continue;
      replacements.set(matches[0].id, nextValue);
    }
  }

  if (!replacements.size) return lineDocument;
  return {
    ...lineDocument,
    pages: lineDocument.pages.map((page) => ({
      ...page,
      elements: page.elements.map((element) => {
        const replacement = element.type === "text" ? replacements.get(element.id) : undefined;
        if (element.type !== "text" || replacement === undefined) return element;
        const run = element.runs[0];
        return {
          ...element,
          text: replacement,
          runs: [
            {
              text: replacement,
              bounds: element.bounds,
              fontFamily: run?.fontFamily ?? element.fontFamily,
              fontSize: run?.fontSize ?? element.fontSize,
              fontWeight: run?.fontWeight ?? element.fontWeight,
              italic: run?.italic ?? false,
              color: run?.color ?? element.color,
            },
          ],
        };
      }),
    })),
  };
}

const CSV_ACCEPT = ".csv,text/csv,text/plain";
const RESUME_DOCUMENT_ACCEPT =
  ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const SIDEBAR_DEFAULT = 440;
const SIDEBAR_MIN = 280;
const PREVIEW_MIN = 360;
const AUTOSAVE_MS = 500;
const PULL_INTERVAL_MS = 30_000;
const EMPTY_RESUME_CSV = "section,title,subtitle,date,details\n";
const RESPONSIVE_RESUME_PREVIEW_CSS = `
@media screen and (max-width: 900px) {
  html,
  body {
    overflow-x: hidden !important;
  }

  body {
    padding: 12px !important;
  }

  #resume-content {
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
  }

  html body #resume-content .resume {
    box-sizing: border-box !important;
    width: 100% !important;
    max-width: 100% !important;
    min-width: 0 !important;
    margin-right: auto !important;
    margin-left: auto !important;
  }

  html body #resume-content .resume .r-head,
  html body #resume-content .resume .r-body {
    min-width: 0 !important;
    padding-right: 20px !important;
    padding-left: 20px !important;
  }

  html body #resume-content .resume .r-contact,
  html body #resume-content .resume .r-clist {
    flex-wrap: wrap !important;
    justify-content: flex-start !important;
  }

  html body #resume-content .resume .r-contact li,
  html body #resume-content .resume .r-clist li,
  html body #resume-content .resume .r-date {
    white-space: normal !important;
    overflow-wrap: anywhere !important;
  }
}
`;
type ConflictSave = {
  view: View;
  csv: string;
  css: string;
  themeId: string | null;
  photo: string;
};

type ResumeBuilderSection =
  "content" | "design" | "layout" | "sections" | "advanced" | "ai" | "ats";

const RESUME_INLINE_EDIT_FIELDS = ["section", "title", "subtitle", "date", "details"] as const;

function isResumeInlineEditField(value: unknown): value is ResumeInlineEditField {
  return typeof value === "string" && RESUME_INLINE_EDIT_FIELDS.some((field) => field === value);
}

function isResumeInlineEdit(value: unknown): value is ResumeInlineEdit {
  if (typeof value !== "object" || value === null) return false;
  const edit = value as Record<string, unknown>;
  return (
    isResumeInlineEditField(edit.field) &&
    typeof edit.rowIndex === "number" &&
    Number.isInteger(edit.rowIndex) &&
    typeof edit.value === "string" &&
    (edit.itemIndex === undefined ||
      (typeof edit.itemIndex === "number" && Number.isInteger(edit.itemIndex)))
  );
}

const resumeBuilderSections: Array<{
  id: ResumeBuilderSection;
  label: string;
  icon: React.ReactNode;
}> = [
  {
    id: "content",
    label: "Your content",
    icon: <path d="m3 11 7.8-7.8a2.1 2.1 0 0 1 3 3L6 14H3v-3Z M9.5 4.5l3 3" />,
  },
  {
    id: "design",
    label: "Design Studio",
    icon: (
      <>
        <path d="M8 2.5a5.5 5.5 0 1 0 0 11h.7a1.8 1.8 0 0 0 1.4-2.9l-.5-.6a.8.8 0 0 1 .6-1.3h1.3A2.5 2.5 0 0 0 14 6.2 5.5 5.5 0 0 0 8 2.5Z" />
        <circle cx="4.8" cy="7" r=".7" />
        <circle cx="7.5" cy="4.7" r=".7" />
        <circle cx="10.6" cy="5.1" r=".7" />
      </>
    ),
  },
  {
    id: "layout",
    label: "Layout",
    icon: (
      <>
        <rect x="2.5" y="2.5" width="4.5" height="4.5" rx=".7" />
        <rect x="9" y="2.5" width="4.5" height="4.5" rx=".7" />
        <rect x="2.5" y="9" width="4.5" height="4.5" rx=".7" />
        <rect x="9" y="9" width="4.5" height="4.5" rx=".7" />
      </>
    ),
  },
  {
    id: "sections",
    label: "Sections",
    icon: (
      <>
        <path d="M6 4h7M6 8h7M6 12h7" />
        <path d="M2.5 3.5h1v1h-1zM2.5 7.5h1v1h-1zM2.5 11.5h1v1h-1z" />
      </>
    ),
  },
  {
    id: "advanced",
    label: "Advanced",
    icon: (
      <>
        <path d="m5.5 4-3 4 3 4M10.5 4l3 4-3 4M9 2.5 7 13.5" />
      </>
    ),
  },
  {
    id: "ai",
    label: "AI Tailor",
    icon: (
      <>
        <path d="M8 1.8 9.6 6.4 14.2 8l-4.6 1.6L8 14.2l-1.6-4.6L1.8 8l4.6-1.6L8 1.8Z" />
        <path d="m12.2 11.8.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6Z" />
      </>
    ),
  },
  {
    id: "ats",
    label: "ATS Observer",
    icon: (
      <>
        <path d="M8 1.8 13 3.7v3.7c0 3.1-2 5.8-5 6.8-3-1-5-3.7-5-6.8V3.7l5-1.9Z" />
        <path d="m5.8 7.7 1.4 1.4 3-3.1" />
      </>
    ),
  },
];

const visibleResumeBuilderSections = resumeBuilderSections.filter(({ id }) => id !== "ats");

const resumeBuilderCopy: Record<ResumeBuilderSection, { title: string; description: string }> = {
  content: {
    title: "Your story, beautifully told.",
    description: "Start with your experience. We'll handle the structure.",
  },
  design: {
    title: "A little more you.",
    description: "Refine the look. Your story stays front and center.",
  },
  layout: {
    title: "Give your story space.",
    description: "Fine-tune the page, not the content.",
  },
  sections: {
    title: "The right order. Your story.",
    description: "Choose what to show, then drag sections into place.",
  },
  advanced: {
    title: "The finishing touches.",
    description: "For the details that make this resume unmistakably yours.",
  },
  ai: {
    title: "Every job. With receipts.",
    description: "Paste a role description. Approve every single line.",
  },
  ats: {
    title: "See what parsers actually read.",
    description: "Audit structure, headings, metrics, and job keyword alignment live.",
  },
};

function createInitialWork(
  themes: Theme[],
  resumeThemes: ThemeOption[],
  project?: CloudProject,
): Work {
  const defaultResumeTheme =
    resumeThemes.find((theme) => theme.id === DEFAULT_RESUME_THEME_ID) ?? resumeThemes[0];
  const work: Work = {
    table: { csv: DEFAULT_CSV, css: themes[0]?.css ?? "" },
    resume: {
      csv:
        project?.view === "resume"
          ? migrateLegacyResumeSampleCsv(project.csv ?? EMPTY_RESUME_CSV)
          : DEFAULT_RESUME_CSV,
      css: defaultResumeTheme?.css ?? "",
    },
    idcard: {
      csv: DEFAULT_ID_CARD_CSV,
      css: ID_CARD_THEMES[0]?.css ?? "",
    },
    board: { csv: BOARD_CSV, css: boardThemeOptions[0]?.css ?? "" },
    cards: { csv: CARDS_CSV, css: cardsThemeOptions[0]?.css ?? "" },
    certificates: { csv: CERTIFICATES_CSV, css: certificatesThemeOptions[0]?.css ?? "" },
  };

  if (project) {
    const previous = work[project.view];
    work[project.view] = {
      csv:
        project.view === "resume"
          ? migrateLegacyResumeSampleCsv(project.csv ?? previous.csv)
          : (project.csv ?? previous.csv),
      css:
        project.view === "resume"
          ? resolveResumeThemeCss(resumeThemes, project.themeId, project.css ?? previous.css)
          : (project.css ?? previous.css),
    };
  }

  return work;
}

function getEditorResumeMode(scope: string, openDesignPanel: boolean): ResumeEditorMode {
  return openDesignPanel ? "simple" : restoreResumeMode(scope);
}

function getTemplateSignInHref(templateId: string): string {
  const params = new URLSearchParams({
    next: `/editor?template=${encodeURIComponent(templateId)}`,
    returnTo: "/start",
    intent: "new-project",
  });
  return `/sign-in?${params.toString()}`;
}

function getGuestProjectHref(projectId: string, openDesignPanel: boolean): string {
  const params = new URLSearchParams({ guestProject: projectId });
  if (openDesignPanel) params.set("panel", "design");
  return `/editor?${params.toString()}`;
}

export default function Playground({
  themes,
  resumeThemes,
  projectId,
  initialProject,
  initialProjectError = "",
  initialGuestProjectId = null,
  initialTemplate = null,
}: {
  themes: Theme[];
  resumeThemes: ThemeOption[];
  projectId?: string;
  initialProject?: CloudProject;
  initialProjectError?: string;
  /** Passed from the Server Component to avoid useSearchParams() on /editor */
  initialGuestProjectId?: string | null;
  /** Passed from the Server Component to avoid useSearchParams() on /editor */
  initialTemplate?: string | null;
}) {
  const searchParams = useSearchParams();
  const openDesignPanel = searchParams.get("panel") === "design";
  const openTailorPanel = searchParams.get("tailor") === "1";
  const localDraftMode = searchParams.get("localDraft") === "1";
  const editorEntryMode = localDraftMode ? "localDraft" : openDesignPanel ? "design" : "default";
  const requestedProjectId = projectId ?? searchParams.get("p");
  const search = searchParams.toString();
  const signInReturnTo =
    projectId || searchParams.has("p") ? "/editor" : `/editor${search ? `?${search}` : ""}`;
  const signInHref = useCallback(
    (next: string, intent?: string, reason?: string) => {
      const params = new URLSearchParams({ next, returnTo: signInReturnTo });
      if (intent) params.set("intent", intent);
      if (reason) params.set("reason", reason);
      return `/sign-in?${params.toString()}`;
    },
    [signInReturnTo],
  );
  const tailorNextHref = requestedProjectId
    ? `/tailor?projectId=${encodeURIComponent(requestedProjectId)}`
    : "/tailor";
  // Prefer server-passed values; fall back to searchParams only for other
  // query params (guest, profession) that don't trigger a Suspense boundary
  // issue because they aren't the primary cause of the skeleton flash.
  const requestedGuestProjectId = initialGuestProjectId ?? searchParams.get("guestProject");
  const [view, setView] = useState<View>(initialProject?.view ?? DEFAULT_VIEW);
  const defaultResumeTheme =
    resumeThemes.find((theme) => theme.id === DEFAULT_RESUME_THEME_ID) ?? resumeThemes[0];
  const [data, setData] = useState<Work>(() =>
    createInitialWork(themes, resumeThemes, initialProject),
  );
  const [photo, setPhoto] = useState(initialProject?.photo ?? "");
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [loaded, setLoaded] = useState(
    (!requestedProjectId && !requestedGuestProjectId) || Boolean(initialProject),
  );
  const [projectCount, setProjectCount] = useState<number | null>(null);
  const [workspaceProjects, setWorkspaceProjects] = useState<{
    userId: string;
    projects: CloudProject[];
  } | null>(null);
  const [status, setStatus] = useState<SaveState>(initialProject ? "saved" : "idle");
  const [retryableFailure, setRetryableFailure] = useState(false);
  const [projectLoadError, setProjectLoadError] = useState(initialProjectError);
  const [projectLoadAttempt, setProjectLoadAttempt] = useState(0);
  const [projectName, setProjectName] = useState(
    initialProject?.name ?? (requestedProjectId ? "Resume" : "Untitled project"),
  );
  const [nameDraft, setNameDraft] = useState(
    initialProject?.name ?? (requestedProjectId ? "Resume" : "Untitled project"),
  );
  const [renaming, setRenaming] = useState(false);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [dataCollapsed, setDataCollapsed] = useState(false);
  const [cssCollapsed, setCssCollapsed] = useState(false);
  const [resumeMode, setResumeMode] = useState<ResumeEditorMode>("simple");
  const [resumeModeError, setResumeModeError] = useState("");
  const [builderSection, setBuilderSection] = useState<ResumeBuilderSection>(
    openDesignPanel ? "design" : openTailorPanel ? "ai" : "content",
  );
  const [inlineEditError, setInlineEditError] = useState("");
  const [inlineEditDraft, setInlineEditDraft] = useState<ResumeInlineEdit[]>([]);
  const [uploadError, setUploadError] = useState("");
  const [isParsingResume, setIsParsingResume] = useState(false);
  const [resumeImportStage, setResumeImportStage] = useState("");
  const [resumeStyle, setResumeStyle] =
    useState<NormalizedResumeStyleSettings>(DEFAULT_RESUME_STYLE);
  const [simpleMobilePreview, setSimpleMobilePreview] = useState(
    !openDesignPanel && !openTailorPanel,
  );
  const [simpleQuickFormOpen, setSimpleQuickFormOpen] = useState(
    openDesignPanel || openTailorPanel,
  );
  const [simplePreviewContentHeight, setSimplePreviewContentHeight] = useState(0);
  const [atsPreviewMetrics, setAtsPreviewMetrics] = useState({
    pageCount: 1,
    longBulletCount: 0,
  });
  const [simplePreviewViewportWidth, setSimplePreviewViewportWidth] = useState(0);
  const [simplePreviewZoom, setSimplePreviewZoom] = useState(100);
  const [originalPdfFile, setOriginalPdfFile] = useState<Blob | null>(null);
  const [originalResumeDocument, setOriginalResumeDocument] = useState<ResumeDocument | null>(null);
  const [originalResumeSourceDocument, setOriginalResumeSourceDocument] =
    useState<ResumeDocument | null>(null);
  const [showOriginalPdf, setShowOriginalPdf] = useState(true);
  const [originalPdfLoading, setOriginalPdfLoading] = useState(
    Boolean(requestedGuestProjectId || requestedProjectId),
  );
  const importingPdfRef = useRef(false);
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT);
  const [guestDraftBannerVisible, setGuestDraftBannerVisible] = useState(true);
  const [guestSession, setGuestSession] = useState({ mode: false, resolved: false });
  const [quickSwitchOpen, setQuickSwitchOpen] = useState(false);
  // When a guestProject is known at render time (server-passed prop), we can
  // read localStorage synchronously in useLayoutEffect — before the browser
  // paints — so the user never sees the default "Alex Morgan" data flash.
  // isProjectReady starts false only when we have a guest project id to load.
  const [isProjectReady, setIsProjectReady] = useState(!initialGuestProjectId);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const simplePreviewViewportRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const guestQueryMode = searchParams.get("guest") === "1";
  const forceGuestMode = guestQueryMode || guestSession.mode;
  const requestedProfession = searchParams.get("profession");
  const requestedTheme = searchParams.get("theme");
  const requestedProfessionApplied = useRef<string | null>(null);
  const requestedTemplateApplied = useRef<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => wakeResumeParser(), []);
  const { user, loading: userLoading } = useUser();
  const userId = !guestSession.resolved ? null : (user?.id ?? null);
  const resumePdfPrompt = useFirstResumePdfPrompt(Boolean(userId));
  const userIdRef = useRef(userId);
  const displayOriginalPdf = useCallback(
    (
      file: Blob | null,
      document: ResumeDocument | null = null,
      sourceDocument: ResumeDocument | null = document,
    ) => {
      setOriginalPdfFile(file);
      setOriginalResumeDocument(document);
      setOriginalResumeSourceDocument(sourceDocument);
      setShowOriginalPdf(Boolean(file));
    },
    [],
  );
  const onOriginalResumeDocumentChange = useCallback(
    (document: ResumeDocument) => {
      setOriginalResumeDocument(document);
      const projectId = requestedGuestProjectId ?? requestedProjectId ?? getActiveGuestProjectId();
      if (!projectId) {
        setInlineEditError("The original resume edit could not be saved to a local project.");
        return;
      }
      void saveOriginalResumeModel(projectId, document).catch((error: unknown) => {
        setInlineEditError(
          error instanceof Error
            ? `The original resume edit could not be saved: ${error.message}`
            : "The original resume edit could not be saved.",
        );
      });
    },
    [requestedGuestProjectId, requestedProjectId],
  );
  useEffect(() => {
    const projectId = requestedGuestProjectId ?? requestedProjectId ?? getActiveGuestProjectId();
    let active = true;
    void Promise.resolve()
      .then(async () => {
        const record =
          projectId && hasOriginalResumePdf(projectId)
            ? await getOriginalResumeDocument(projectId)
            : null;
        return record;
      })
      .then((record) => {
        if (active) {
          displayOriginalPdf(
            record?.previewFile ?? null,
            record?.document ?? null,
            record?.sourceDocument ?? record?.document ?? null,
          );
          setOriginalPdfLoading(false);
        }
        const hasLayoutEdits =
          record?.document &&
          record.sourceDocument &&
          JSON.stringify(record.document) !== JSON.stringify(record.sourceDocument);
        if (
          !record ||
          !projectId ||
          !/\.docx$/i.test(record.filename) ||
          (record.document?.pages.length ?? 0) <= 1 ||
          hasLayoutEdits
        ) {
          return;
        }

        const refreshSavedDocxPreview = async () => {
          try {
            const sourceFile = new File([record.file], record.filename, {
              type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            });
            const parsed = await parseResumeUpload(sourceFile, { extractEditableText: false });
            if (!active || parsed.document.pages.length !== 1) return;
            const previewFile = createResumePreviewFile(sourceFile, parsed);
            const replaced = await replaceOriginalResumeDocxPreview(
              projectId,
              {
                filename: record.filename,
                sourceCsv: record.sourceCsv,
                document: record.document,
                sourceDocument: record.sourceDocument,
              },
              previewFile,
              parsed.document,
            );
            if (
              replaced &&
              active &&
              (record.sourceCsv === undefined ||
                isOriginalResumeCsvCurrent(record.sourceCsv, dataRef.current.resume.csv))
            ) {
              displayOriginalPdf(previewFile, parsed.document, parsed.document);
            }
          } catch {
            // Keep showing the saved preview if the parser is unavailable.
          }
        };
        void refreshSavedDocxPreview();
      })
      .catch((error) => {
        if (active) {
          displayOriginalPdf(null);
          setOriginalPdfLoading(false);
          console.warn("Could not load the original uploaded PDF", error);
        }
      });

    return () => {
      active = false;
    };
  }, [displayOriginalPdf, guestSession.resolved, requestedGuestProjectId, requestedProjectId]);
  useEffect(() => {
    const projectId = requestedGuestProjectId ?? requestedProjectId ?? getActiveGuestProjectId();
    if (!projectId) return;
    let active = true;
    const onOriginalResumeReady = (event: Event) => {
      const detail = (event as CustomEvent<{ projectId?: string; sourceCsv?: string }>).detail;
      if (
        detail?.projectId !== projectId ||
        !isOriginalResumeCsvCurrent(detail.sourceCsv, dataRef.current.resume.csv)
      ) {
        return;
      }
      void getOriginalResumeDocument(projectId)
        .then((record) => {
          if (active && isOriginalResumeCsvCurrent(detail.sourceCsv, dataRef.current.resume.csv)) {
            displayOriginalPdf(
              record?.previewFile ?? null,
              record?.document ?? null,
              record?.sourceDocument ?? record?.document ?? null,
            );
          }
        })
        .catch(() => {});
    };
    window.addEventListener("vizify:original-resume-ready", onOriginalResumeReady);
    return () => {
      active = false;
      window.removeEventListener("vizify:original-resume-ready", onOriginalResumeReady);
    };
  }, [displayOriginalPdf, requestedGuestProjectId, requestedProjectId]);
  useEffect(() => {
    if (!requestedProjectId || user || userLoading) return;

    const next = `/editor/${encodeURIComponent(requestedProjectId)}`;
    window.location.replace(signInHref(next));
  }, [requestedProjectId, signInHref, user, userLoading]);
  useEffect(() => {
    if (!requestedProjectId || !userId) return;
    let active = true;
    listProjects(userId)
      .then((projects) => {
        if (active) {
          setProjectCount(projects.length);
          setWorkspaceProjects({ userId, projects });
        }
      })
      .catch((error) => {
        console.error("Could not load project count", error);
      });
    return () => {
      active = false;
    };
  }, [requestedProjectId, userId]);
  useEffect(() => {
    if (userId || !guestSession.resolved) return;
    const timer = window.setTimeout(() => {
      setProjectCount(listGuestProjects().length);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [guestSession.resolved, requestedGuestProjectId, userId]);
  useLayoutEffect(() => {
    userIdRef.current = userId;
  }, [userId]);
  useEffect(() => {
    if (!openTailorPanel || userLoading || !guestSession.resolved) return;
    if (!userId) {
      router.replace(signInHref(tailorNextHref, undefined, "tailor_requires_sign_in"));
      return;
    }
    router.replace(tailorNextHref);
  }, [
    guestSession.resolved,
    openTailorPanel,
    router,
    signInHref,
    tailorNextHref,
    userId,
    userLoading,
  ]);

  // Synchronously hydrate guest project data from localStorage before the first
  // paint so the user never sees the default sample data flash on /editor?guestProject=…
  // useLayoutEffect runs before the browser commits the DOM, so the component
  // stays at opacity-0 until we've loaded the right data (< 1 ms in practice).
  useLayoutEffect(() => {
    if (!initialGuestProjectId) return;

    const guestResume = loadGuestResumeProject(initialGuestProjectId);
    if (guestResume) {
      const { project: guestProject } = guestResume;
      const projectCss =
        resolveResumeThemeCss(resumeThemes, guestProject.themeId, guestProject.css) ??
        guestProject.css;
      const next = {
        ...dataRef.current,
        resume: { csv: guestProject.csv, css: projectCss },
      };
      dataRef.current = next;
      setData(next);
      setView("resume");
      viewRef.current = "resume";
      setProjectName(guestProject.name);
      setNameDraft(guestProject.name);
      setResumeMode(getEditorResumeMode(guestProject.id, openDesignPanel));
      setResumeStyle(guestResume.style);
      if (guestResume.recoveryError) setResumeModeError(guestResume.recoveryError);
      photoRef.current = guestProject.photo;
      setPhoto(guestProject.photo);
      setStatus("saved");
      setLoaded(true);
    }

    setIsProjectReady(true);
    // We intentionally run this only once at mount — the values from the server
    // are stable and re-running would clobber user edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [cloudLoaded, setCloudLoaded] = useState(Boolean(initialProject));
  const cloudReady =
    cloudLoaded || Boolean((initialTemplate || requestedProfession) && !requestedProjectId);
  const projectPending = Boolean(
    requestedProjectId && ((!initialProject && userLoading) || (user && !cloudReady)),
  );
  const projectIds = useRef<Partial<Record<View, string>>>(
    initialProject ? { [initialProject.view]: initialProject.id } : {},
  );
  const dirty = useRef<Partial<Record<View, boolean>>>({});
  const etags = useRef<Partial<Record<View, string | null>>>(
    initialProject ? { [initialProject.view]: initialProject.etag ?? null } : {},
  );
  const updatedAts = useRef<Partial<Record<View, string>>>(
    initialProject?.updatedAt ? { [initialProject.view]: initialProject.updatedAt } : {},
  );
  const revisions = useRef<Partial<Record<View, number>>>({});
  const photoDirty = useRef(false);
  const dataRef = useRef(data);
  const photoRef = useRef(photo);
  const viewRef = useRef(view);
  const resumeClipboardRef = useRef<string[][]>([]);
  const resumeHistoryRef = useRef<{ past: string[]; future: string[] }>({
    past: [],
    future: [],
  });
  const applyingResumeHistoryRef = useRef(false);
  const themeIdRef = useRef<string | null>(initialProject?.themeId ?? null);
  const projectNameRef = useRef(projectName);
  const nameDraftRef = useRef(nameDraft);
  useLayoutEffect(() => {
    projectNameRef.current = projectName;
    nameDraftRef.current = nameDraft;
  }, [projectName, nameDraft]);
  const savePromise = useRef<Promise<boolean> | null>(null);
  const nameSavePromise = useRef<Promise<boolean> | null>(null);
  const flushPendingSaveRef = useRef<() => Promise<boolean>>(async () => false);

  useEffect(() => {
    if (!initialProject || initialProject.view !== "resume") return;
    const timer = window.setTimeout(() => {
      setResumeMode(getEditorResumeMode(initialProject.id, openDesignPanel));
      setResumeStyle(restoreResumeStyle(initialProject.id));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialProject, openDesignPanel]);
  const conflictSaveRef = useRef<ConflictSave | null>(null);
  const conflictNameRef = useRef<string | null>(null);
  const retryTimersRef = useRef<number[]>([]);
  const retryAttemptRef = useRef(0);

  useEffect(
    () => () => {
      retryTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    },
    [],
  );
  useEffect(() => {
    if (!["saving", "local", "failed", "offline", "conflict"].includes(status)) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [status]);

  const { csv, css } = data[view];
  // A CSV with one row per person becomes several resumes; the user picks which to preview.
  const candidates = useMemo(
    () => (view === "resume" ? importCandidateResumes(csv) : null),
    [view, csv],
  );
  const activeCandidateIndex =
    candidates && candidates.length > 0 ? Math.min(candidateIndex, candidates.length - 1) : 0;
  const resumeCsv = candidates?.[activeCandidateIndex]?.csv ?? csv;
  const resumePdfFilename = useMemo(() => {
    if (view !== "resume") return undefined;
    try {
      const profile = parseResume(resumeCsv).profile;
      return buildResumePdfFilename(profile.name, profile.title);
    } catch {
      return buildResumePdfFilename("", "");
    }
  }, [resumeCsv, view]);
  const inlineResumeCsvRef = useRef(resumeCsv);
  inlineResumeCsvRef.current = resumeCsv;
  const parsedResume = useMemo(() => {
    if (view !== "resume") return null;
    try {
      const formCsv = inlineEditDraft.length ? updateResumeCsvFields(csv, inlineEditDraft) : csv;
      return { data: parseResumeWithSampleStatus(formCsv), error: "" };
    } catch (error) {
      return {
        data: null,
        error:
          error instanceof ResumeCsvError ? error.message : "The resume CSV could not be read.",
      };
    }
  }, [csv, inlineEditDraft, view]);
  const sampleSections = useMemo(
    () => (view === "resume" && parsedResume?.data ? getResumeSampleSections(resumeCsv) : []),
    [parsedResume, resumeCsv, view],
  );
  const sampleDataBlocksExport = view === "resume" && sampleSections.length > 0;
  const csvPhoto = useMemo(
    () =>
      parseCsv(resumeCsv)
        .find((row) => row[0]?.trim().toLowerCase() === "photo")?.[4]
        ?.trim() ?? "",
    [resumeCsv],
  );
  const themeList: ThemeOption[] =
    view === "table"
      ? themes
      : view === "resume"
        ? resumeThemes
        : view === "idcard"
          ? ID_CARD_THEMES
          : view === "board"
            ? boardThemeOptions
            : view === "cards"
              ? cardsThemeOptions
              : certificatesThemeOptions;
  const matchedTheme = themeList.find((t) => t.css === css);
  const activeResumeThemeId = matchedTheme?.id ?? themeIdRef.current ?? DEFAULT_RESUME_THEME_ID;
  const theme =
    matchedTheme ??
    (view === "resume" ? resumeThemes.find((item) => item.id === activeResumeThemeId) : undefined);
  const themeId = view === "resume" ? (matchedTheme?.id ?? themeIdRef.current) : theme?.id;
  const resumeBaseCss =
    view === "resume" && !css.trim()
      ? resolveResumeThemeCss(resumeThemes, activeResumeThemeId, "")
      : css;
  const resumePreviewCss = view === "resume" ? applyResumeStyle(resumeBaseCss, resumeStyle) : css;
  useLayoutEffect(() => {
    if (themeId !== undefined) themeIdRef.current = themeId;
  }, [themeId]);
  const resumeLayout = theme?.ats
    ? "ats"
    : theme?.id === "resume-boardroom"
      ? "executive"
      : undefined;
  const resumeFallbackPhoto = "";
  const atsWarnings = useMemo(
    () =>
      theme?.ats
        ? checkAts(resumeCsv, {
            photo: Boolean(photo || csvPhoto),
            pageCount: atsPreviewMetrics.pageCount,
            longBulletCount: atsPreviewMetrics.longBulletCount,
          })
        : [],
    [atsPreviewMetrics, csvPhoto, photo, resumeCsv, theme?.ats],
  );

  // Restore saved work after mount (avoids SSR hydration mismatch).
  useEffect(() => {
    const restoredGuestMode = guestQueryMode || restoreGuestModeSession();
    if (guestQueryMode && persistGuestModeSession()) {
      router.replace(
        requestedGuestProjectId
          ? `/editor?guestProject=${encodeURIComponent(requestedGuestProjectId)}`
          : "/editor",
        { scroll: false },
      );
    }
    // Resolve session storage before allowing authenticated cloud loading.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGuestSession({ mode: restoredGuestMode, resolved: true });
  }, [guestQueryMode, requestedGuestProjectId, router]);

  useEffect(() => {
    if (requestedProjectId) return;

    if (requestedGuestProjectId) {
      const guestResume = loadGuestResumeProject(requestedGuestProjectId);
      if (!guestResume) {
        const timer = window.setTimeout(() => {
          setProjectLoadError("This guest project is not available in this browser.");
          setLoaded(true);
        }, 0);
        return () => window.clearTimeout(timer);
      }

      const { project: guestProject } = guestResume;
      const projectCss =
        resolveResumeThemeCss(resumeThemes, guestProject.themeId, guestProject.css) ??
        guestProject.css;
      const next = {
        ...dataRef.current,
        resume: { csv: guestProject.csv, css: projectCss },
      };
      dataRef.current = next;
      setData(next);
      setView("resume");
      viewRef.current = "resume";
      setProjectName(guestProject.name);
      setNameDraft(guestProject.name);
      setResumeMode(getEditorResumeMode(guestProject.id, openDesignPanel));
      setResumeStyle(guestResume.style);
      if (guestResume.recoveryError) setResumeModeError(guestResume.recoveryError);
      setPhoto(guestProject.photo);
      photoRef.current = guestProject.photo;
      setStatus("saved");
      setLoaded(true);
      return;
    }

    const saved = restore();
    // Restore browser-only preferences after hydration so the server and first client render match.
    setResumeMode(getEditorResumeMode("draft", openDesignPanel));
    setResumeStyle(restoreResumeStyle("draft"));
    const cssForTheme = (
      list: { id: string; css: string }[],
      savedCss: string | null,
      savedThemeId: string | null,
    ) => list.find((item) => item.id === savedThemeId)?.css ?? savedCss;

    setData((current) => {
      const restored: Work = {
        table: {
          csv: saved.work.table?.csv ?? current.table.csv,
          css:
            cssForTheme(themes, saved.work.table?.css ?? null, saved.work.table?.themeId ?? null) ??
            current.table.css,
        },
        resume: {
          csv: migrateLegacyResumeSampleCsv(saved.work.resume?.csv ?? current.resume.csv),
          css:
            resolveResumeThemeCss(
              resumeThemes,
              saved.work.resume?.themeId ?? null,
              saved.work.resume?.css ?? current.resume.css,
            ) ?? current.resume.css,
        },
        idcard: {
          csv: saved.work.idcard?.csv ?? current.idcard.csv,
          css: saved.work.idcard?.css ?? current.idcard.css,
        },
        board: {
          csv: saved.work.board?.csv ?? current.board.csv,
          css:
            cssForTheme(
              boardThemeOptions,
              saved.work.board?.css ?? null,
              saved.work.board?.themeId ?? null,
            ) ?? current.board.css,
        },
        cards: {
          csv:
            saved.work.cards?.csv?.replace(/\r\n/g, "\n") === LEGACY_CARDS_CSV
              ? CARDS_CSV
              : (saved.work.cards?.csv ?? current.cards.csv),
          css: migrateLegacyCardsThemeCss(
            cssForTheme(
              cardsThemeOptions,
              saved.work.cards?.css ?? null,
              saved.work.cards?.themeId ?? null,
            ) ?? current.cards.css,
          ),
        },
        certificates: {
          csv: saved.work.certificates?.csv ?? current.certificates.csv,
          css:
            cssForTheme(
              certificatesThemeOptions,
              saved.work.certificates?.css ?? null,
              saved.work.certificates?.themeId ?? null,
            ) ?? current.certificates.css,
        },
      };
      dataRef.current = restored;
      return restored;
    });

    // Only restore a saved view that is currently available.
    if (saved.view && isViewEnabled(saved.view)) {
      viewRef.current = saved.view;
      setView(saved.view);
    }
    if (
      saved.work.table ||
      saved.work.resume ||
      saved.work.idcard ||
      saved.work.board ||
      saved.work.cards ||
      saved.work.certificates
    )
      setStatus("saved");
    if (saved.sidebar) setSidebarWidth(saved.sidebar);
    photoRef.current = saved.photo;
    if (saved.photo) setPhoto(saved.photo);
    setLoaded(true);
  }, [openDesignPanel, requestedProjectId, requestedGuestProjectId, resumeThemes, themes]);

  useEffect(() => {
    if (
      userLoading ||
      userId ||
      !guestSession.resolved ||
      !loaded ||
      editorEntryMode === "localDraft" ||
      initialTemplate ||
      requestedProfession ||
      requestedProjectId ||
      requestedGuestProjectId
    ) {
      return;
    }

    const guestProjects = listGuestProjects();
    const activeProject = guestProjects.find((project) => project.id === getActiveGuestProjectId());
    if (activeProject) {
      router.replace(getGuestProjectHref(activeProject.id, editorEntryMode === "design"), {
        scroll: false,
      });
      return;
    }

    const resume = dataRef.current.resume;
    const created = createGuestProject({
      name: projectNameRef.current === "Untitled project" ? "Resume Draft" : projectNameRef.current,
      csv: resume.csv,
      css: resume.css,
      themeId: themeIdRef.current,
      photo: photoRef.current,
    });
    if (!created) {
      if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
        router.replace(guestProjectLimitSignInHref("/editor"), { scroll: false });
        return;
      }
      window.setTimeout(
        () => setProjectLoadError("Could not save your guest project in this browser."),
        0,
      );
      return;
    }

    router.replace(getGuestProjectHref(created.id, editorEntryMode === "design"), {
      scroll: false,
    });
  }, [
    guestSession.resolved,
    editorEntryMode,
    loaded,
    requestedProfession,
    requestedGuestProjectId,
    requestedProjectId,
    router,
    userId,
    userLoading,
    initialTemplate,
  ]);

  // Guests: autosave to localStorage shortly after the user stops typing.
  useEffect(() => {
    if (!loaded || userId || requestedProjectId) return;
    const t = setTimeout(() => {
      if (requestedGuestProjectId && view === "resume") {
        const project = getGuestProject(requestedGuestProjectId);
        const saved =
          project &&
          saveGuestProject({
            ...project,
            csv,
            css,
            themeId: themeId ?? null,
            photo: photoRef.current,
            updatedAt: new Date().toISOString(),
          });
        setRetryableFailure(!saved);
        setStatus(saved ? "saved" : "failed");
        return;
      }
      setStatus(persist(view, csv, css, themeId ?? "") ? "saved" : "failed");
    }, AUTOSAVE_MS);

    return () => clearTimeout(t);
  }, [view, csv, css, themeId, loaded, userId, requestedProjectId, requestedGuestProjectId, photo]);

  // Signed in: load the user's latest project for each view.
  useEffect(() => {
    if (!userId) return;
    if ((initialTemplate || requestedProfession) && !requestedProjectId) return;
    if (requestedProjectId && projectLoadAttempt === 0 && (initialProject || initialProjectError)) {
      return;
    }
    let cancelled = false;
    let projectLoadFailed = false;

    (async () => {
      try {
        if (requestedProjectId) {
          const project = await getProject(requestedProjectId);
          if (cancelled) return;
          if (!isViewEnabled(project.view)) {
            throw new Error("This project uses a view that is currently unavailable.");
          }
          projectIds.current[project.view] = project.id;
          dirty.current[project.view] = false;
          etags.current[project.view] = project.etag ?? null;
          if (project.updatedAt) updatedAts.current[project.view] = project.updatedAt;
          setData((previous) => {
            const next = {
              ...previous,
              [project.view]: {
                csv: project.csv ?? previous[project.view].csv,
                css:
                  project.view === "resume"
                    ? resolveResumeThemeCss(
                        resumeThemes,
                        project.themeId,
                        project.css ?? previous[project.view].css,
                      )
                    : (project.css ?? previous[project.view].css),
              },
            };
            dataRef.current = next;
            return next;
          });
          setProjectName(project.name);
          setNameDraft(project.name);
          photoDirty.current = false;
          photoRef.current = project.photo ?? "";
          setPhoto(project.photo ?? "");
          setCandidateIndex(0);
          viewRef.current = project.view;
          setView(project.view);
          if (project.view === "resume") {
            setResumeMode(getEditorResumeMode(project.id, openDesignPanel));
            setResumeStyle(restoreResumeStyle(project.id));
          }
          setStatus("saved");
          setLoaded(true);
        } else {
          const list = await listProjects(userId);
          setWorkspaceProjects({ userId, projects: list });
          setProjectCount(list.length);
          const latest = new Map<View, CloudProject>();
          for (const project of list) {
            if (VIEWS.includes(project.view) && !latest.has(project.view)) {
              latest.set(project.view, project);
            }
          }

          const full = await Promise.all(
            [...latest.values()].map((project) => getProject(project.id)),
          );
          if (cancelled) return;

          for (const project of full) {
            projectIds.current[project.view] = project.id;
            if (project.updatedAt) updatedAts.current[project.view] = project.updatedAt;
            etags.current[project.view] = project.etag ?? null;
          }
          setData((previous) => {
            const next = { ...previous };
            for (const project of full) {
              if (dirty.current[project.view]) continue;
              next[project.view] = {
                csv: project.csv ?? previous[project.view].csv,
                css:
                  project.view === "resume"
                    ? resolveResumeThemeCss(
                        resumeThemes,
                        project.themeId,
                        project.css ?? previous[project.view].css,
                      )
                    : (project.css ?? previous[project.view].css),
              };
            }
            dataRef.current = next;
            return next;
          });
          const resumeProject = full.find((project) => project.view === "resume");
          if (resumeProject) {
            setResumeMode(getEditorResumeMode(resumeProject.id, openDesignPanel));
            setResumeStyle(restoreResumeStyle(resumeProject.id));
          }
          if (!photoDirty.current) {
            photoRef.current = resumeProject?.photo ?? "";
            setPhoto(resumeProject?.photo ?? "");
          }
        }
      } catch (error) {
        if (requestedProjectId && !cancelled) {
          projectLoadFailed = true;
          setProjectLoadError(
            error instanceof TypeError
              ? "Could not connect to the project service. Check your connection and try again."
              : error instanceof Error
                ? error.message
                : "Could not open this project. It may have been deleted or you may no longer have access.",
          );
        }
      } finally {
        if (!cancelled && !projectLoadFailed) setCloudLoaded(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    userId,
    requestedProjectId,
    requestedProfession,
    initialTemplate,
    resumeThemes,
    projectLoadAttempt,
    initialProject,
    initialProjectError,
    openDesignPanel,
  ]);

  const applyRemoteProject = useCallback(
    (project: CloudProject) => {
      const viewKey = project.view;
      const savedFallback = getCloudSaveFallback(project.id);
      const pendingFallback = savedFallback?.view === viewKey ? savedFallback : null;
      const remoteCsvRaw = project.csv ?? dataRef.current[viewKey].csv;
      const remoteCsv =
        viewKey === "resume" ? migrateLegacyResumeSampleCsv(remoteCsvRaw) : remoteCsvRaw;
      const remoteCss = project.css ?? dataRef.current[viewKey].css;
      const remotePhoto = project.photo ?? "";
      const fallbackMatchesRemote =
        Boolean(pendingFallback) &&
        pendingFallback?.csv === remoteCsv &&
        pendingFallback?.css === remoteCss &&
        pendingFallback?.themeId === project.themeId &&
        pendingFallback?.photo === remotePhoto;
      const shouldRestoreFallback = Boolean(pendingFallback && !fallbackMatchesRemote);
      const canRetryFallback = Boolean(
        shouldRestoreFallback &&
        project.updatedAt &&
        pendingFallback?.baseUpdatedAt === project.updatedAt,
      );

      if (savedFallback && !shouldRestoreFallback) clearCloudSaveFallback(project.id);
      dirty.current[viewKey] = canRetryFallback;
      if (project.updatedAt) updatedAts.current[viewKey] = project.updatedAt;
      etags.current[viewKey] = project.etag ?? null;
      setData((d) => {
        const next = {
          ...d,
          [viewKey]: {
            csv:
              viewKey === "resume"
                ? migrateLegacyResumeSampleCsv(
                    shouldRestoreFallback ? pendingFallback!.csv : remoteCsv,
                  )
                : shouldRestoreFallback
                  ? pendingFallback!.csv
                  : remoteCsv,
            css:
              viewKey === "resume"
                ? resolveResumeThemeCss(
                    resumeThemes,
                    shouldRestoreFallback ? pendingFallback!.themeId : project.themeId,
                    shouldRestoreFallback ? pendingFallback!.css : remoteCss,
                  )
                : shouldRestoreFallback
                  ? pendingFallback!.css
                  : remoteCss,
          },
        };
        dataRef.current = next;
        return next;
      });
      if (viewKey === "resume") {
        const nextPhoto = shouldRestoreFallback ? pendingFallback!.photo : remotePhoto;
        photoDirty.current = canRetryFallback && nextPhoto !== remotePhoto;
        photoRef.current = nextPhoto;
        setPhoto(nextPhoto);
      }

      if (shouldRestoreFallback && pendingFallback) {
        if (viewRef.current === viewKey) themeIdRef.current = pendingFallback.themeId;
        if (canRetryFallback) {
          setStatus("local");
          setRetryableFailure(true);
        } else {
          conflictSaveRef.current = pendingFallback;
          setRetryableFailure(false);
          setStatus("conflict");
          setConflictOpen(true);
        }
      }
    },
    [resumeThemes],
  );

  useLayoutEffect(() => {
    if (initialProject) applyRemoteProject(initialProject);
  }, [applyRemoteProject, initialProject]);

  function scheduleSaveRetry() {
    if (!navigator.onLine) return;
    const delays = [2000, 5000, 15000];
    const attempt = retryAttemptRef.current;
    if (attempt >= delays.length) return;
    retryAttemptRef.current += 1;
    const timer = window.setTimeout(() => {
      retryTimersRef.current = retryTimersRef.current.filter((value) => value !== timer);
      void retrySave();
    }, delays[attempt]);
    retryTimersRef.current.push(timer);
  }

  async function cloudSave(
    viewToSave: View,
    csvToSave: string,
    cssToSave: string,
    themeIdToSave: string | null,
    photoToSave = photoRef.current,
  ): Promise<boolean> {
    if (savePromise.current) {
      const activeSave = savePromise.current;
      const completed = await activeSave;
      if (!completed) return false;
      if (savePromise.current === activeSave) savePromise.current = null;
      if (dirty.current[viewToSave]) {
        const latest = dataRef.current[viewToSave];
        return cloudSave(viewToSave, latest.csv, latest.css, themeIdToSave, photoRef.current);
      }
      return true;
    }

    const revision = revisions.current[viewToSave] ?? 0;
    const save = (async () => {
      setStatus("saving");
      setRetryableFailure(false);
      try {
        let id = projectIds.current[viewToSave];
        let updatedAt = updatedAts.current[viewToSave];
        const isNewProject = !id;
        const photoToPersist =
          viewToSave === "resume" && (photoDirty.current || (isNewProject && photoToSave !== ""))
            ? photoToSave
            : undefined;

        let saved: CloudProject;
        if (!id) {
          saved = await saveProject(
            undefined,
            viewToSave,
            csvToSave,
            cssToSave,
            themeIdToSave,
            undefined,
            photoToPersist,
          );
          id = saved.id;
          projectIds.current[viewToSave] = id;
          updatedAt = saved.updatedAt;
          if (updatedAt) updatedAts.current[viewToSave] = updatedAt;
        } else {
          if (!updatedAt) {
            throw new Error("The project version is unavailable. Reload and try again.");
          }
          try {
            saved = await saveProject(
              id,
              viewToSave,
              csvToSave,
              cssToSave,
              themeIdToSave,
              updatedAt,
              photoToPersist,
            );
          } catch (error) {
            if (error instanceof ProjectConflictError) {
              conflictSaveRef.current = {
                view: viewToSave,
                csv: csvToSave,
                css: cssToSave,
                themeId: themeIdToSave,
                photo: photoToPersist ?? photoToSave,
              };
              setStatus("conflict");
              setConflictOpen(true);
              throw new Error("The resume changed elsewhere.");
            }
            throw error;
          }
        }

        if (!saved.updatedAt) throw new Error("The project version is unavailable.");
        updatedAts.current[viewToSave] = saved.updatedAt;
        if (saved.etag !== undefined) etags.current[viewToSave] = saved.etag;
        const unchanged = (revisions.current[viewToSave] ?? 0) === revision;
        dirty.current[viewToSave] = !unchanged;
        if (photoToPersist !== undefined && photoRef.current === photoToPersist) {
          photoDirty.current = false;
        }
        conflictSaveRef.current = null;
        if (id) {
          if (unchanged) {
            clearCloudSaveFallback(id);
          } else {
            const latest = dataRef.current[viewToSave];
            saveCloudSaveFallback({
              projectId: id,
              view: viewToSave,
              csv: latest.csv,
              css: latest.css,
              themeId: viewRef.current === viewToSave ? themeIdRef.current : themeIdToSave,
              photo: photoRef.current,
              baseUpdatedAt: saved.updatedAt,
            });
          }
        }
        retryAttemptRef.current = 0;
        retryTimersRef.current.forEach((timer) => window.clearTimeout(timer));
        retryTimersRef.current = [];
        setRetryableFailure(false);
        setStatus(unchanged ? "saved" : "idle");
        return true;
      } catch (error) {
        const projectId = projectIds.current[viewToSave];
        const locallySaved = projectId
          ? saveCloudSaveFallback({
              projectId,
              view: viewToSave,
              csv: csvToSave,
              css: cssToSave,
              themeId: themeIdToSave,
              photo: photoToSave,
              baseUpdatedAt: updatedAts.current[viewToSave] ?? null,
            })
          : persistProjectLocally(
              viewToSave,
              csvToSave,
              cssToSave,
              themeIdToSave ?? "",
              photoToSave,
            );
        console.error("Project save failed", error);

        if (conflictSaveRef.current || error instanceof ProjectConflictError) {
          setRetryableFailure(false);
          setStatus("conflict");
        } else if (!locallySaved) {
          setStatus("failed");
          setRetryableFailure(isRetryableSaveFailure(error));
          if (isRetryableSaveFailure(error)) scheduleSaveRetry();
        } else if (!navigator.onLine) {
          setRetryableFailure(false);
          setStatus("offline");
        } else if (isRetryableSaveFailure(error)) {
          setStatus("local");
          setRetryableFailure(true);
          scheduleSaveRetry();
        } else {
          setStatus("local");
          setRetryableFailure(false);
        }
        return false;
      }
    })();

    savePromise.current = save;
    try {
      return await save;
    } finally {
      if (savePromise.current === save) savePromise.current = null;
    }
  }

  async function saveProjectName(): Promise<boolean> {
    if (nameSavePromise.current) return nameSavePromise.current;
    const name = nameDraft.trim();
    const id = requestedProjectId ?? projectIds.current[view];
    if (!name || name.length > 100) {
      setRetryableFailure(false);
      setStatus("failed");
      return false;
    }
    if (name === projectName) return true;
    if (!id) {
      setRetryableFailure(false);
      setStatus("failed");
      return false;
    }

    const saveName = (async () => {
      setRenaming(true);
      setStatus("saving");
      setRetryableFailure(false);
      try {
        let updated: CloudProject;
        try {
          const expected = updatedAts.current[view];
          if (!expected)
            throw new Error("The project version is unavailable. Reload and try again.");
          updated = await renameProject(id, name, expected);
        } catch (error) {
          if (!(error instanceof ProjectConflictError) || !error.updatedAt) throw error;
          conflictNameRef.current = name;
          setStatus("conflict");
          setConflictOpen(true);
          throw new Error("The resume changed elsewhere.");
        }
        setProjectName(updated.name);
        setNameDraft(updated.name);
        if (updated.updatedAt) updatedAts.current[view] = updated.updatedAt;
        setStatus(dirty.current[view] ? "idle" : "saved");
        return true;
      } catch (error) {
        console.error("Resume rename failed", error);
        if (!conflictNameRef.current) {
          const retryable = isRetryableSaveFailure(error);
          setRetryableFailure(retryable);
          setStatus("failed");
          if (retryable) scheduleSaveRetry();
        }
        return false;
      } finally {
        setRenaming(false);
      }
    })();

    nameSavePromise.current = saveName;
    try {
      return await saveName;
    } finally {
      if (nameSavePromise.current === saveName) nameSavePromise.current = null;
    }
  }

  async function flushPendingSave(): Promise<boolean> {
    if (conflictSaveRef.current || conflictNameRef.current) {
      setConflictOpen(true);
      return false;
    }

    const activeSave = savePromise.current;
    if (activeSave && !(await activeSave)) return false;
    if (nameDraft.trim() !== projectName && !(await saveProjectName())) return false;
    if (!dirty.current[view]) return true;
    const latest = dataRef.current[view];
    return cloudSave(view, latest.csv, latest.css, themeIdRef.current, photoRef.current);
  }

  useLayoutEffect(() => {
    flushPendingSaveRef.current = flushPendingSave;
  });

  async function leaveEditor(
    event: React.MouseEvent<HTMLAnchorElement>,
    destination = "/dashboard",
  ) {
    event.preventDefault();
    if (await flushPendingSave()) router.push(destination);
  }

  async function openAllProjects() {
    if (await flushPendingSave()) router.push("/dashboard");
  }

  async function openQuickSwitch() {
    if (await flushPendingSave()) setQuickSwitchOpen(true);
  }

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.key.toLowerCase() !== "s"
      ) {
        return;
      }

      event.preventDefault();
      const currentView = viewRef.current;
      const current = dataRef.current[currentView];
      const guestProject = requestedGuestProjectId
        ? getGuestProject(requestedGuestProjectId)
        : null;
      const saved =
        requestedGuestProjectId && currentView === "resume"
          ? guestProject
            ? saveGuestProject({
                ...guestProject,
                csv: current.csv,
                css: current.css,
                themeId: themeIdRef.current,
                photo: photoRef.current,
                updatedAt: new Date().toISOString(),
              })
            : false
          : persistProjectLocally(
              currentView,
              current.csv,
              current.css,
              themeIdRef.current ?? "",
              photoRef.current,
            );
      if (!saved) {
        setRetryableFailure(true);
        setStatus("failed");
        return;
      }
      if (userIdRef.current && cloudReady) {
        void flushPendingSaveRef.current();
      } else {
        setStatus("saved");
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cloudReady, requestedGuestProjectId]);

  useEffect(() => {
    return () => {
      const viewToSave = viewRef.current;
      if (!userIdRef.current) return;
      if (dirty.current[viewToSave] || nameDraftRef.current.trim() !== projectNameRef.current) {
        void flushPendingSaveRef.current();
      }
    };
  }, []);

  // Autosave cloud projects after the user edits and cloud data is loaded.
  useEffect(() => {
    if (!userId || !cloudReady || !dirty.current[view]) return;
    const timeout = setTimeout(
      () => void cloudSave(view, csv, css, themeId ?? null, photoRef.current),
      AUTOSAVE_MS,
    );
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, cloudReady, view, csv, css, photo, themeId]);

  useEffect(() => {
    if (!userId) return;

    function retryPendingSave() {
      if (
        !navigator.onLine ||
        !userIdRef.current ||
        conflictSaveRef.current ||
        conflictNameRef.current
      ) {
        return;
      }

      const currentView = viewRef.current;
      const hasPendingSave =
        dirty.current[currentView] || nameDraftRef.current.trim() !== projectNameRef.current;
      if (hasPendingSave) void flushPendingSaveRef.current();
    }

    function onOnline() {
      const pendingSave = savePromise.current ?? nameSavePromise.current;
      if (pendingSave) {
        void pendingSave.then(retryPendingSave, retryPendingSave);
      } else {
        retryPendingSave();
      }
    }

    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [userId]);

  // Pull S3 changes when the tab regains focus and every 30 s (skipped while there are unsaved edits).
  useEffect(() => {
    if (!userId || !cloudReady || projectId) return;
    let syncUnauthorized = false;
    let syncInFlight = false;
    const pull = async () => {
      if (syncUnauthorized || syncInFlight || userIdRef.current !== userId) return;
      const id = projectIds.current[view];
      if (!id || dirty.current[view]) return;
      const revision = revisions.current[view] ?? 0;
      syncInFlight = true;
      try {
        const res = await syncProject(id, undefined, etags.current[view] ?? null);
        if (dirty.current[view] || (revisions.current[view] ?? 0) !== revision) return;
        if (res.status === "pulled") {
          const project = await getProject(id);
          if (dirty.current[view] || (revisions.current[view] ?? 0) !== revision) return;
          applyRemoteProject(project);
        } else {
          if (res.etag) etags.current[view] = res.etag;
          if (res.updatedAt) updatedAts.current[view] = res.updatedAt;
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          syncUnauthorized = true;
        }
      } finally {
        syncInFlight = false;
      }
    };
    window.addEventListener("focus", pull);
    const timer = setInterval(pull, PULL_INTERVAL_MS);
    return () => {
      window.removeEventListener("focus", pull);
      clearInterval(timer);
    };
  }, [user, userId, cloudReady, view, projectId, applyRemoteProject]);

  function handleSignOut() {
    clearLocal();
    projectIds.current = {};
    dirty.current = {};
    etags.current = {};
    updatedAts.current = {};
    revisions.current = {};
    setCloudLoaded(false);
    photoDirty.current = false;
    photoRef.current = "";
    setPhoto("");
    const reset: Work = {
      table: { csv: DEFAULT_CSV, css: themes[0]?.css ?? "" },
      resume: {
        csv: DEFAULT_RESUME_CSV,
        css: resumeThemes.find((theme) => theme.id === DEFAULT_RESUME_THEME_ID)?.css ?? "",
      },
      idcard: { csv: DEFAULT_ID_CARD_CSV, css: ID_CARD_THEMES[0]?.css ?? "" },
      board: { csv: BOARD_CSV, css: boardThemeOptions[0]?.css ?? "" },
      cards: { csv: CARDS_CSV, css: cardsThemeOptions[0]?.css ?? "" },
      certificates: { csv: CERTIFICATES_CSV, css: certificatesThemeOptions[0]?.css ?? "" },
    };
    dataRef.current = reset;
    setData(reset);
    setStatus("idle");
  }

  function resizeSidebar(width: number) {
    const max = Math.max(SIDEBAR_MIN, window.innerWidth - PREVIEW_MIN);
    const next = Math.round(Math.min(Math.max(width, SIDEBAR_MIN), max));
    setSidebarWidth(next);
    saveSidebar(next);
  }

  function update(field: "csv" | "css", value: string) {
    if (!loaded || (requestedProjectId && !cloudReady)) return;
    if (field === "csv" && view === "resume" && !applyingResumeHistoryRef.current) {
      resumeHistoryRef.current = { past: [], future: [] };
    }
    if (field === "csv") setInlineEditDraft([]);
    dirty.current[view] = true;
    revisions.current[view] = (revisions.current[view] ?? 0) + 1;
    setStatus("idle");
    let updatedValue = value;
    if (field === "csv" && view === "resume") {
      try {
        const previousResume = parseResumeWithSampleStatus(dataRef.current.resume.csv);
        const editedResume = parseResumeWithSampleStatus(value);
        if (
          getResumeSampleSections(dataRef.current.resume.csv).length ||
          getResumeSampleSections(value).length
        ) {
          updatedValue = toCsv(clearChangedResumeSampleFields(previousResume, editedResume));
        }
      } catch (error) {
        if (!(error instanceof ResumeCsvError)) throw error;
      }
    }
    const next = {
      ...dataRef.current,
      [view]: { ...dataRef.current[view], [field]: updatedValue },
    };
    dataRef.current = next;
    setData(next);
  }

  const setCsv = (value: string) => update("csv", value);
  const setCsvFromQuickForm = (value: string) => {
    if (view === "resume" && originalPdfFile) {
      if (originalResumeDocument) {
        const updatedDocument = updateUploadedResumeText(
          originalResumeDocument,
          dataRef.current.resume.csv,
          value,
        );
        if (updatedDocument) onOriginalResumeDocumentChange(updatedDocument);
      }
      setShowOriginalPdf(true);
    }
    setCsv(value);
  };
  const setCss = (value: string) => update("css", value);
  const onCsvChange = setCsv;
  const onCssChange = (value: string) => {
    setCss(value);
    themeIdRef.current = themeList.find((item) => item.css === value)?.id ?? null;
  };
  const setCsvRef = useRef(setCsv);
  setCsvRef.current = setCsv;

  const updateResumeStyle = useCallback(
    (style: ResumeStyleSettings) => {
      const normalized = normalizeResumeStyle(style);
      setResumeStyle(normalized);
      const scope =
        requestedProjectId ?? requestedGuestProjectId ?? projectIds.current.resume ?? "draft";
      setResumeModeError(
        persistResumeStyle(scope, normalized)
          ? ""
          : "Your browser could not save this editor preference.",
      );
    },
    [requestedGuestProjectId, requestedProjectId],
  );

  function applyProfession(profession: string) {
    const preset = PROFESSION_PRESETS.find((item) => item.id === profession);
    if (!preset) return false;

    setCandidateIndex(0);
    updateResumeStyle(getProfessionResumeStyle(preset, resumeStyle));
    return true;
  }

  useEffect(() => {
    if (!initialTemplate) requestedTemplateApplied.current = null;
  }, [initialTemplate]);

  useEffect(() => {
    if (
      requestedTemplateApplied.current === initialTemplate ||
      !initialTemplate ||
      !loaded ||
      userLoading ||
      !guestSession.resolved ||
      requestedProjectId ||
      requestedGuestProjectId ||
      (userId && !cloudReady)
    ) {
      return;
    }

    requestedTemplateApplied.current = initialTemplate;
    const blueprint = getBlueprintById(initialTemplate);
    if (!blueprint) {
      router.replace("/editor", { scroll: false });
      return;
    }

    const selectedTheme = resumeThemes.find((theme) => theme.id === getBlueprintThemeId(blueprint));
    const currentCsv = dataRef.current.resume.csv;
    const nextCsv = resumeCsvForTemplateSwitch(currentCsv, blueprintToCsv(blueprint));
    const nextCss = selectedTheme?.css ?? dataRef.current.resume.css;
    const next = {
      ...dataRef.current,
      resume: {
        ...dataRef.current.resume,
        csv: nextCsv,
        css: nextCss,
      },
    };
    dataRef.current = next;
    setData(next);
    setCandidateIndex(0);
    viewRef.current = "resume";
    setView("resume");
    setStatus("idle");

    const style =
      blueprint.design.style === "editorial" || blueprint.design.style === "classic"
        ? "editorial"
        : blueprint.design.style === "modern"
          ? "modern"
          : "minimal";
    const nextStyle = normalizeResumeStyle({
      ...resumeStyle,
      accent: blueprint.design.accentColor,
      textSize: blueprint.design.bodySize,
      ...PROFESSION_STYLE_SETTINGS[style],
    });
    updateResumeStyle(nextStyle);
    setProjectName(blueprint.title);
    setNameDraft(blueprint.title);

    if (!userId) {
      photoRef.current = "";
      setPhoto("");
      const created = createGuestProject({
        name: blueprint.title,
        csv: nextCsv,
        css: nextCss,
        themeId: selectedTheme?.id ?? null,
        photo: "",
      });
      if (!created) {
        if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
          router.replace(guestProjectLimitSignInHref("/editor"), { scroll: false });
          return;
        }
        if (persistProjectLocally("resume", nextCsv, nextCss, selectedTheme?.id ?? "", "")) {
          setResumeModeError("");
          setStatus("saved");
          router.replace("/editor?localDraft=1", { scroll: false });
          return;
        }
        setResumeModeError("");
        router.replace(getTemplateSignInHref(initialTemplate), { scroll: false });
        return;
      }
      if (!persistResumeStyle(created.id, nextStyle)) {
        setResumeModeError("The template loaded, but its style could not be saved.");
      }
      router.replace(`/editor?guestProject=${encodeURIComponent(created.id)}`, {
        scroll: false,
      });
      return;
    }

    void saveProject(
      undefined,
      "resume",
      nextCsv,
      nextCss,
      selectedTheme?.id ?? null,
      undefined,
      "",
      false,
      blueprint.title,
    )
      .then((saved) => {
        projectIds.current.resume = saved.id;
        if (saved.updatedAt) updatedAts.current.resume = saved.updatedAt;
        if (saved.etag !== undefined) etags.current.resume = saved.etag;
        setStatus("saved");
        setCloudLoaded(true);
        router.replace(`/editor?p=${encodeURIComponent(saved.id)}`, { scroll: false });
      })
      .catch((error: unknown) => {
        setProjectLoadError(
          error instanceof Error ? error.message : "Could not create this resume.",
        );
      });
  }, [
    cloudReady,
    guestSession.resolved,
    initialTemplate,
    loaded,
    requestedProjectId,
    requestedGuestProjectId,
    resumeStyle,
    resumeThemes,
    router,
    updateResumeStyle,
    userId,
    userLoading,
  ]);

  useEffect(() => {
    if (!requestedProfession) requestedProfessionApplied.current = null;
  }, [requestedProfession]);

  useEffect(() => {
    if (
      requestedProfessionApplied.current === requestedProfession ||
      !requestedProfession ||
      !loaded ||
      userLoading ||
      !guestSession.resolved ||
      requestedProjectId ||
      (userId && !cloudReady)
    ) {
      return;
    }

    requestedProfessionApplied.current = requestedProfession;
    const preset = PROFESSION_PRESETS.find((item) => item.id === requestedProfession);
    if (!preset) {
      router.replace("/editor", { scroll: false });
      return;
    }

    const requestedResumeTheme = resumeThemes.find((item) => item.id === requestedTheme);
    const nextThemeId = requestedResumeTheme?.id ?? themeIdRef.current;
    const next = {
      ...dataRef.current,
      resume: {
        ...dataRef.current.resume,
        csv: preset.csv,
        ...(requestedResumeTheme ? { css: requestedResumeTheme.css } : {}),
      },
    };
    const nextStyle = getProfessionResumeStyle(preset, resumeStyle);
    const projectName = `${preset.label} Resume`;
    themeIdRef.current = nextThemeId;

    if (userId) {
      void saveProject(
        undefined,
        "resume",
        preset.csv,
        next.resume.css,
        nextThemeId,
        undefined,
        "",
        false,
        projectName,
      )
        .then((saved) => {
          projectIds.current.resume = saved.id;
          if (saved.updatedAt) updatedAts.current.resume = saved.updatedAt;
          if (saved.etag !== undefined) etags.current.resume = saved.etag;
          dataRef.current = next;
          setData(next);
          setCandidateIndex(0);
          viewRef.current = "resume";
          setView("resume");
          setResumeMode(getEditorResumeMode(saved.id, false));
          setResumeStyle(nextStyle);
          setProjectName(projectName);
          setNameDraft(projectName);
          setStatus("saved");
          setCloudLoaded(true);
          router.replace(`/editor?p=${encodeURIComponent(saved.id)}`, { scroll: false });
        })
        .catch((error: unknown) => {
          setProjectLoadError(
            error instanceof Error ? error.message : "Could not create this resume.",
          );
        });
      return;
    }

    const created = createGuestProject({
      name: projectName,
      csv: preset.csv,
      css: next.resume.css,
      themeId: nextThemeId,
      photo: "",
    });
    if (!created) {
      if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
        router.replace(guestProjectLimitSignInHref("/editor"), { scroll: false });
        return;
      }
      window.setTimeout(
        () => setProjectLoadError("Could not save your guest project in this browser."),
        0,
      );
      return;
    }

    dataRef.current = next;
    setData(next);
    setCandidateIndex(0);
    viewRef.current = "resume";
    setView("resume");
    setResumeMode(getEditorResumeMode(created.id, false));
    setResumeStyle(nextStyle);
    setProjectName(projectName);
    setNameDraft(projectName);
    setStatus("saved");
    if (!persistResumeStyle(created.id, nextStyle)) {
      setResumeModeError("The resume was created, but its style could not be saved.");
    }
    router.replace(`/editor?guestProject=${encodeURIComponent(created.id)}`, { scroll: false });
  }, [
    cloudReady,
    guestSession.resolved,
    loaded,
    requestedProfession,
    requestedTheme,
    requestedProjectId,
    resumeThemes,
    resumeStyle,
    router,
    updateResumeStyle,
    userId,
    userLoading,
  ]);

  function chooseResumeTheme(themeId: string, clearCustomCss = false) {
    const selected = resumeThemes.find((item) => item.id === themeId);
    if (!selected) return;
    setCss(selected.css);
    if (clearCustomCss && resumeStyle.customCss) {
      updateResumeStyle({ ...resumeStyle, customCss: "" });
    }
  }

  function chooseResumeMode(mode: ResumeEditorMode) {
    setResumeMode(mode);
    const scope = requestedProjectId ?? projectIds.current.resume ?? "draft";
    setResumeModeError(
      persistResumeMode(scope, mode) ? "" : "Your browser could not save this editor preference.",
    );
  }

  function chooseBuilderSection(section: ResumeBuilderSection) {
    if (section === "ai") {
      void openTailorPage();
      return;
    }

    setBuilderSection(section);
    setSimpleQuickFormOpen(true);
    setSimpleMobilePreview(false);
    if (resumeMode !== "simple") {
      chooseResumeMode("simple");
    }
  }

  function openTailorPage() {
    const currentResume = dataRef.current.resume;
    const projectId = userId ? (projectIds.current.resume ?? null) : null;
    try {
      sessionStorage.setItem(
        TAILOR_DRAFT_STORAGE_KEY,
        JSON.stringify({
          projectId,
          projectName: nameDraftRef.current.trim() || projectNameRef.current,
          csv: currentResume.csv,
          css: resumePreviewCss,
          themeId: themeIdRef.current,
          photo: photoRef.current,
        }),
      );
    } catch {
      setResumeModeError(
        "Could not prepare your resume for Tailor. Check browser storage and try again.",
      );
      return;
    }
    if (!userId) {
      router.push(signInHref("/tailor", undefined, "tailor_requires_sign_in"));
      return;
    }
    router.push(projectId ? `/tailor?projectId=${encodeURIComponent(projectId)}` : "/tailor");
  }

  function resetResumeStyle() {
    const defaultTheme = resumeThemes.find((item) => item.id === DEFAULT_RESUME_THEME_ID);
    if (defaultTheme) chooseResumeTheme(defaultTheme.id);
    updateResumeStyle(DEFAULT_RESUME_STYLE);
  }

  function changeView(nextView: View) {
    const previousView = viewRef.current;
    if (previousView !== nextView && dirty.current[previousView] && userId) {
      const pending = dataRef.current[previousView];
      void cloudSave(previousView, pending.csv, pending.css, themeIdRef.current, photoRef.current);
    }
    viewRef.current = nextView;
    setView(nextView);
  }

  const doc = useMemo(() => {
    const document =
      view === "table"
        ? withTools(buildDocument(csv, css))
        : view === "idcard"
          ? buildIdCardDocument(csv, css)
          : view === "board"
            ? buildBoardDocument(csv, css, themeId ?? undefined)
            : view === "cards"
              ? buildCardsDocument(csv, css, true, themeId ?? undefined)
              : view === "certificates"
                ? buildCertificatesDocument(csv, css, themeId ?? undefined)
                : buildResumeDocument(
                    resumeCsv,
                    resumePreviewCss,
                    photo,
                    resumeLayout,
                    resumeFallbackPhoto,
                  );
    return document.replace(/\r\n?/g, "\n");
  }, [
    view,
    csv,
    resumeCsv,
    css,
    resumePreviewCss,
    photo,
    resumeLayout,
    resumeFallbackPhoto,
    themeId,
  ]);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";

    if (!file) return;

    if (isResumeDocumentFile(file)) {
      if (view !== "resume") {
        setUploadError("Resume document uploads are only available in the resume editor.");
        return;
      }

      setUploadError("");
      importingPdfRef.current = true;
      setIsParsingResume(true);
      setResumeImportStage("Preparing upload…");
      try {
        const imported = await importResumeFile(file, { onProgress: setResumeImportStage });
        onCsvChange(imported.csv);
        const original = imported.originalDocument;
        const originalPdf = imported.originalPdf;
        const projectId =
          requestedGuestProjectId ?? requestedProjectId ?? getActiveGuestProjectId();
        if (original) displayOriginalPdf(original.previewFile, original.document);
        else if (originalPdf) displayOriginalPdf(originalPdf, null);
        if (projectId && original) {
          try {
            await saveOriginalResumeDocument(
              projectId,
              original.sourceFile,
              original.previewFile,
              original.document,
              file.name,
              imported.csv,
            );
          } catch (error) {
            setUploadError(
              error instanceof Error
                ? `The original resume is shown for this session, but could not be saved locally: ${error.message}`
                : "The original resume is shown for this session, but could not be saved locally.",
            );
          }
        } else if (projectId && originalPdf) {
          try {
            await saveOriginalResumeDocument(
              projectId,
              originalPdf,
              originalPdf,
              null,
              originalPdf.name,
              imported.csv,
            );
          } catch {
            setUploadError("The uploaded PDF is open, but could not be saved in this browser.");
          }
        }
        if (projectId && imported.originalDocumentReady) {
          saveOriginalResumeDocumentWhenReady(
            projectId,
            file.name,
            imported.csv,
            imported.originalDocumentReady,
          );
        }
      } catch (error) {
        setUploadError(
          error instanceof Error ? error.message : "The resume document could not be parsed.",
        );
      } finally {
        importingPdfRef.current = false;
        setIsParsingResume(false);
        setResumeImportStage("");
      }
      return;
    }

    if (view === "resume" && resumeMode === "simple") {
      setUploadError("Choose a PDF or DOCX file.");
      return;
    }

    setUploadError("");
    if (view === "resume") setCandidateIndex(0);
    onCsvChange(await file.text());
  }

  async function onPhoto(file: File) {
    try {
      const url = await fileToPhoto(file);
      photoRef.current = url;
      photoDirty.current = true;
      dirty.current[view] = true;
      revisions.current[view] = (revisions.current[view] ?? 0) + 1;
      setPhoto(url);
      const guestProject = requestedGuestProjectId
        ? getGuestProject(requestedGuestProjectId)
        : null;
      const saved = userId
        ? true
        : guestProject
          ? saveGuestProject({
              ...guestProject,
              photo: url,
              updatedAt: new Date().toISOString(),
            })
          : savePhoto(url);
      setRetryableFailure(!saved && !userId);
      setStatus(userId ? "idle" : saved ? "saved" : "failed");
    } catch {
      setRetryableFailure(false);
      setStatus("failed");
    }
  }

  function onRemovePhoto() {
    photoRef.current = "";
    photoDirty.current = true;
    dirty.current[view] = true;
    revisions.current[view] = (revisions.current[view] ?? 0) + 1;
    setPhoto("");
    const guestProject = requestedGuestProjectId ? getGuestProject(requestedGuestProjectId) : null;
    const saved = userId
      ? true
      : guestProject
        ? saveGuestProject({
            ...guestProject,
            photo: "",
            updatedAt: new Date().toISOString(),
          })
        : savePhoto("");
    setRetryableFailure(!saved && !userId);
    setStatus(userId ? "idle" : saved ? "saved" : "failed");
  }

  // PDF uses a static copy: all rows, no script.
  const staticDoc = () =>
    view === "resume"
      ? doc
      : view === "table"
        ? buildDocument(csv, css, false)
        : view === "idcard"
          ? buildIdCardDocument(csv, css)
          : view === "board"
            ? buildBoardDocument(csv, css, themeId ?? undefined, false)
            : view === "cards"
              ? buildCardsDocument(csv, css, false, themeId ?? undefined)
              : view === "certificates"
                ? buildCertificatesDocument(csv, css, themeId ?? undefined, false)
                : buildResumeDocument(
                    resumeCsv,
                    theme?.ats
                      ? resumePreviewCss
                      : `${resumePreviewCss}\n${RESPONSIVE_RESUME_PREVIEW_CSS}`,
                    photo,
                    resumeLayout,
                    resumeFallbackPhoto,
                  );

  const simpleResumeMode = view === "resume" && resumeMode === "simple";
  const guestResumeMode =
    simpleResumeMode &&
    loaded &&
    (forceGuestMode || (guestSession.resolved && !userId && !userLoading));
  const guestSignInNext = requestedGuestProjectId
    ? `/dashboard?openGuestProject=${encodeURIComponent(requestedGuestProjectId)}`
    : "/dashboard";
  const guestHeaderPending =
    (!guestSession.resolved && !guestQueryMode) || Boolean(requestedGuestProjectId && !loaded);
  const templatePending = Boolean(
    initialTemplate &&
    !requestedProjectId &&
    !requestedGuestProjectId &&
    requestedTemplateApplied.current !== initialTemplate,
  );
  const professionPending = Boolean(
    requestedProfession &&
    !requestedProjectId &&
    !requestedGuestProjectId &&
    requestedProfessionApplied.current !== requestedProfession,
  );
  const guestResumeRole = parsedResume?.data?.profile.title?.trim();
  const guestResumePreset = PROFESSION_PRESETS.find(
    (preset) => preset.title.toLocaleLowerCase() === guestResumeRole?.toLocaleLowerCase(),
  );
  const guestProjectTitle = guestResumeRole
    ? `${guestResumePreset?.label ?? guestResumeRole.toLocaleLowerCase().replace(/\b[a-z]/g, (letter: string) => letter.toLocaleUpperCase())} Resume`
    : "Software Engineer Resume";
  const previewPaperSize = theme?.ats ? "A4" : resumeStyle.paperSize;
  const previewOrientation = theme?.ats ? "portrait" : resumeStyle.orientation;
  const portraitPreviewPageWidth = 800;
  const portraitPreviewScale = portraitPreviewPageWidth / 420;
  const simplePreviewPageWidth =
    previewOrientation === "landscape"
      ? previewPaperSize === "A4"
        ? 594
        : 544
      : portraitPreviewPageWidth;
  const simplePreviewPageHeight =
    previewOrientation === "landscape"
      ? 420
      : Math.round((previewPaperSize === "A4" ? 594 : 544) * portraitPreviewScale);
  const simplePreviewFrameHeight = Math.max(simplePreviewPageHeight, simplePreviewContentHeight);
  const simplePreviewScale = simplePreviewZoom / 100;
  const simplePreviewRenderWidth = Math.min(
    simplePreviewPageWidth,
    simplePreviewViewportWidth || simplePreviewPageWidth,
  );
  const activeBuilderSection = resumeMode === "advanced" ? "advanced" : builderSection;
  const activeBuilderContent = resumeBuilderCopy[activeBuilderSection];
  const simplePreviewDocument = useMemo(() => buildResumePreviewDocument(""), []);
  const simplePreviewHtml = useMemo(
    () =>
      resumeToHtml(
        resumeCsv,
        photo,
        resumeLayout,
        resumeFallbackPhoto,
        resumeCsv === csv,
        resumeStyle.hiddenSections,
      ),
    [csv, resumeCsv, photo, resumeLayout, resumeFallbackPhoto, resumeStyle.hiddenSections],
  );
  const simplePreviewUpdate = useMemo(
    () => ({
      html: simplePreviewHtml,
      css: resumePreviewCss,
      layout: resumeLayout,
      fitToWidth: true,
      fitToPage: Boolean(originalPdfFile),
      pageWidth: simplePreviewRenderWidth,
      pageHeight: simplePreviewPageHeight,
    }),
    [
      simplePreviewHtml,
      resumeLayout,
      resumePreviewCss,
      simplePreviewRenderWidth,
      simplePreviewPageHeight,
      originalPdfFile,
    ],
  );

  useLayoutEffect(() => {
    if (!simpleResumeMode) return;
    const viewport = simplePreviewViewportRef.current;
    if (!viewport) return;

    const updateWidth = () => {
      const style = window.getComputedStyle(viewport);
      const width = Math.floor(
        viewport.clientWidth -
          Number.parseFloat(style.paddingLeft) -
          Number.parseFloat(style.paddingRight),
      );
      if (width > 0)
        setSimplePreviewViewportWidth((current) => (current === width ? current : width));
    };
    const observer = new ResizeObserver(updateWidth);
    observer.observe(viewport);
    window.addEventListener("resize", updateWidth);
    updateWidth();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateWidth);
    };
  }, [simpleMobilePreview, simpleResumeMode, templatePending]);

  useLayoutEffect(() => {
    if (!simpleResumeMode) return;

    function setResumeCsvFromHistory(value: string) {
      applyingResumeHistoryRef.current = true;
      try {
        setCsvRef.current(value);
      } finally {
        applyingResumeHistoryRef.current = false;
      }
    }

    function applyResumeCsv(nextCsv: string) {
      const currentCsv = dataRef.current.resume.csv;
      if (currentCsv === nextCsv) return;
      const history = resumeHistoryRef.current;
      history.past.push(currentCsv);
      if (history.past.length > 50) history.past.shift();
      history.future = [];
      setResumeCsvFromHistory(nextCsv);
    }

    function isIntegerArray(value: unknown): value is number[] {
      return (
        Array.isArray(value) &&
        value.every(
          (rowIndex: unknown) => typeof rowIndex === "number" && Number.isInteger(rowIndex),
        )
      );
    }

    function handleInlineResumeEdit(event: MessageEvent) {
      const requestId = event.data?.requestId;
      if (
        event.source !== previewFrameRef.current?.contentWindow ||
        event.data?.type !== "vizify:resume-inline-edit" ||
        typeof requestId !== "string"
      ) {
        return;
      }

      const respond = (ok: boolean, error?: string) => {
        previewFrameRef.current?.contentWindow?.postMessage(
          {
            type: "vizify:resume-inline-edit-result",
            requestId,
            ok,
            ...(error ? { error } : {}),
          },
          "*",
        );
      };

      try {
        const currentCsv = dataRef.current.resume.csv;
        if (inlineResumeCsvRef.current !== currentCsv) {
          throw new Error("Inline editing is unavailable for a multi-resume import.");
        }
        const updatesValue: unknown = event.data.updates;
        if (!Array.isArray(updatesValue)) {
          throw new Error("This resume field could not be edited.");
        }
        const updates = updatesValue.filter(isResumeInlineEdit);
        if (updates.length === 0 || updates.length !== updatesValue.length) {
          throw new Error("This resume field could not be edited.");
        }

        const nextCsv = updateResumeCsvFields(currentCsv, updates);
        applyResumeCsv(nextCsv);
        setInlineEditDraft([]);
        setInlineEditError("");
        respond(true);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "The resume edit could not be saved.";
        setInlineEditError(message);
        respond(false, message);
      }
    }

    function handleInlineResumeEditDraft(event: MessageEvent) {
      if (
        event.source !== previewFrameRef.current?.contentWindow ||
        event.data?.type !== "vizify:resume-inline-edit-draft" ||
        !Array.isArray(event.data.updates)
      ) {
        return;
      }
      const updates = event.data.updates;
      if (updates.length === 0) {
        setInlineEditDraft([]);
        return;
      }
      if (updates.every(isResumeInlineEdit)) setInlineEditDraft(updates);
    }

    function handleResumeBlockCommand(event: MessageEvent) {
      const requestId = event.data?.requestId;
      const actionValue: unknown = event.data?.action;
      const actions = new Set(["copy", "paste", "duplicate", "delete", "undo", "redo"]);
      if (
        event.source !== previewFrameRef.current?.contentWindow ||
        event.data?.type !== "vizify:resume-block-command" ||
        typeof requestId !== "string" ||
        typeof actionValue !== "string" ||
        !actions.has(actionValue)
      ) {
        return;
      }
      const action = actionValue;

      const respond = (ok: boolean, error?: string, insertedRowIndices?: number[]) => {
        previewFrameRef.current?.contentWindow?.postMessage(
          {
            type: "vizify:resume-block-command-result",
            requestId,
            ok,
            ...(error ? { error } : {}),
            ...(insertedRowIndices ? { insertedRowIndices } : {}),
          },
          "*",
        );
      };

      try {
        const currentCsv = dataRef.current.resume.csv;
        if (inlineResumeCsvRef.current !== currentCsv) {
          throw new Error("Block commands are unavailable for a multi-resume import.");
        }
        const rowIndicesValue: unknown = event.data.rowIndices;
        if (!isIntegerArray(rowIndicesValue)) {
          throw new Error("The selected resume block could not be found.");
        }
        const rowIndices = rowIndicesValue;
        if (action === "copy") {
          resumeClipboardRef.current = copyResumeCsvRows(currentCsv, rowIndices);
        } else if (action === "duplicate" || action === "paste") {
          const copiedRows =
            action === "duplicate"
              ? copyResumeCsvRows(currentCsv, rowIndices)
              : resumeClipboardRef.current;
          const afterIndex =
            action === "paste" && typeof event.data.afterIndex === "number"
              ? event.data.afterIndex
              : action === "duplicate"
                ? Math.max(...rowIndices)
                : undefined;
          const result = insertResumeCsvRows(currentCsv, copiedRows, afterIndex);
          applyResumeCsv(result.csv);
          setInlineEditError("");
          respond(true, undefined, result.insertedRowIndices);
          return;
        } else if (action === "delete") {
          applyResumeCsv(deleteResumeCsvRows(currentCsv, rowIndices));
        } else if (action === "undo") {
          const previousCsv = resumeHistoryRef.current.past.pop();
          if (!previousCsv) throw new Error("There is no resume edit to undo.");
          resumeHistoryRef.current.future.push(currentCsv);
          setResumeCsvFromHistory(previousCsv);
        } else {
          const nextCsv = resumeHistoryRef.current.future.pop();
          if (!nextCsv) throw new Error("There is no resume edit to redo.");
          resumeHistoryRef.current.past.push(currentCsv);
          setResumeCsvFromHistory(nextCsv);
        }
        setInlineEditError("");
        respond(true);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "The resume block command could not be completed.";
        setInlineEditError(message);
        respond(false, message);
      }
    }

    function handleInlineResumeEditError(event: MessageEvent) {
      if (
        event.source !== previewFrameRef.current?.contentWindow ||
        event.data?.type !== "vizify:resume-inline-edit-error" ||
        typeof event.data.message !== "string"
      ) {
        return;
      }
      setInlineEditError(event.data.message);
    }

    window.addEventListener("message", handleInlineResumeEdit);
    window.addEventListener("message", handleInlineResumeEditDraft);
    window.addEventListener("message", handleResumeBlockCommand);
    window.addEventListener("message", handleInlineResumeEditError);
    return () => {
      window.removeEventListener("message", handleInlineResumeEdit);
      window.removeEventListener("message", handleInlineResumeEditDraft);
      window.removeEventListener("message", handleResumeBlockCommand);
      window.removeEventListener("message", handleInlineResumeEditError);
    };
  }, [simpleResumeMode]);

  useLayoutEffect(() => {
    if (!simpleResumeMode) return;

    function handlePreviewHeight(event: MessageEvent) {
      const height = event.data?.height;
      if (
        event.source !== previewFrameRef.current?.contentWindow ||
        event.data?.type !== "vizify:resume-preview-height" ||
        typeof height !== "number" ||
        !Number.isFinite(height) ||
        height <= 0
      ) {
        return;
      }

      const nextHeight = Math.ceil(height);
      setSimplePreviewContentHeight((current) => (current === nextHeight ? current : nextHeight));
      const pageCount = event.data?.pageCount;
      const longBulletCount = event.data?.longBulletCount;
      if (
        typeof pageCount === "number" &&
        Number.isFinite(pageCount) &&
        typeof longBulletCount === "number" &&
        Number.isFinite(longBulletCount)
      ) {
        setAtsPreviewMetrics((current) =>
          current.pageCount === pageCount && current.longBulletCount === longBulletCount
            ? current
            : { pageCount, longBulletCount },
        );
      }
    }

    window.addEventListener("message", handlePreviewHeight);
    return () => window.removeEventListener("message", handlePreviewHeight);
  }, [simpleResumeMode]);

  useLayoutEffect(() => {
    if (!simpleResumeMode) return;

    function handlePreviewReady(event: MessageEvent) {
      if (
        event.source !== previewFrameRef.current?.contentWindow ||
        event.data?.type !== "vizify:resume-preview-ready"
      ) {
        return;
      }

      previewFrameRef.current?.contentWindow?.postMessage(
        {
          type: "vizify:resume-preview",
          ...simplePreviewUpdate,
        },
        "*",
      );
    }

    window.addEventListener("message", handlePreviewReady);
    return () => window.removeEventListener("message", handlePreviewReady);
  }, [simplePreviewUpdate, simpleResumeMode]);

  useLayoutEffect(() => {
    if (simpleResumeMode) {
      previewFrameRef.current?.contentWindow?.postMessage(
        {
          type: "vizify:resume-preview",
          ...simplePreviewUpdate,
        },
        "*",
      );
    }
  }, [simplePreviewUpdate, simpleResumeMode]);

  async function retrySave() {
    if (status === "conflict") {
      setConflictOpen(true);
      return;
    }
    if (conflictSaveRef.current) {
      await overwriteConflict();
      return;
    }
    if (nameDraft.trim() !== projectName) {
      if (!(await saveProjectName())) return;
      if (dirty.current[view]) {
        await cloudSave(
          view,
          dataRef.current[view].csv,
          dataRef.current[view].css,
          themeIdRef.current,
          photoRef.current,
        );
      }
      return;
    }
    if (userId) {
      const currentView = viewRef.current;
      const latest = dataRef.current[currentView];
      await cloudSave(currentView, latest.csv, latest.css, themeIdRef.current, photoRef.current);
      return;
    }
    if (requestedGuestProjectId && view === "resume") {
      const project = getGuestProject(requestedGuestProjectId);
      const saved =
        project &&
        saveGuestProject({
          ...project,
          csv,
          css,
          themeId: themeId ?? null,
          photo: photoRef.current,
          updatedAt: new Date().toISOString(),
        });
      setRetryableFailure(!saved);
      setStatus(saved ? "saved" : "failed");
      return;
    }
    const saved = persistProjectLocally(view, csv, css, themeId ?? "", photo);
    setRetryableFailure(!saved);
    setStatus(saved ? "saved" : "failed");
  }

  function startGuestProject() {
    let activeProject = requestedGuestProjectId
      ? getGuestProject(requestedGuestProjectId)
      : listGuestProjects().find((project) => project.id === getActiveGuestProjectId());
    const currentResume = dataRef.current.resume;

    if (activeProject) {
      activeProject = {
        ...activeProject,
        csv: currentResume.csv,
        css: currentResume.css,
        themeId: themeIdRef.current,
        photo: photoRef.current,
        updatedAt: new Date().toISOString(),
      };
      if (!saveGuestProject(activeProject)) {
        setStatus("failed");
        return;
      }
    } else {
      activeProject = createGuestProject({
        name:
          projectNameRef.current === "Untitled project" ? "Resume Draft" : projectNameRef.current,
        csv: currentResume.csv,
        css: currentResume.css,
        themeId: themeIdRef.current,
        photo: photoRef.current,
      });
      if (!activeProject) {
        if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
          router.push(guestProjectLimitSignInHref("/editor"));
        } else {
          setStatus("failed");
        }
        return;
      }
    }

    if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
      router.push(guestProjectLimitSignInHref("/editor"));
      return;
    }

    const copy = createGuestProject({
      name: `Copy of ${activeProject.name}`.slice(0, 100),
      csv: currentResume.csv,
      css: currentResume.css,
      themeId: themeIdRef.current,
      photo: photoRef.current,
    });
    if (!copy) {
      if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
        router.push(guestProjectLimitSignInHref("/editor"));
      } else {
        setStatus("failed");
      }
      return;
    }
    router.push(`/editor?guestProject=${encodeURIComponent(copy.id)}`);
  }

  async function overwriteConflict() {
    const conflict = conflictSaveRef.current;
    const conflictName = conflictNameRef.current;
    setConflictOpen(false);
    try {
      if (conflict) {
        const id = projectIds.current[conflict.view];
        if (!id) throw new Error("The project is unavailable.");
        const latest = await getProject(id);
        if (!latest.updatedAt) throw new Error("The latest project version is unavailable.");
        const saved = await saveProject(
          id,
          conflict.view,
          conflict.csv,
          conflict.css,
          conflict.themeId,
          latest.updatedAt,
          conflict.photo,
          true,
        );
        if (!saved.updatedAt) throw new Error("The saved project version is unavailable.");
        const current = dataRef.current[conflict.view];
        const unchanged =
          viewRef.current === conflict.view &&
          current.csv === conflict.csv &&
          current.css === conflict.css &&
          themeIdRef.current === conflict.themeId &&
          photoRef.current === conflict.photo;
        updatedAts.current[conflict.view] = saved.updatedAt;
        if (saved.etag !== undefined) etags.current[conflict.view] = saved.etag;
        dirty.current[conflict.view] = !unchanged;
        if (unchanged) photoDirty.current = false;
        conflictSaveRef.current = null;
        if (unchanged) {
          clearCloudSaveFallback(id);
        } else if (viewRef.current === conflict.view) {
          saveCloudSaveFallback({
            projectId: id,
            view: conflict.view,
            csv: current.csv,
            css: current.css,
            themeId: themeIdRef.current,
            photo: photoRef.current,
            baseUpdatedAt: saved.updatedAt,
          });
        }
        setRetryableFailure(false);
        retryAttemptRef.current = 0;
        retryTimersRef.current.forEach((timer) => window.clearTimeout(timer));
        retryTimersRef.current = [];
        setStatus(unchanged ? "saved" : "idle");
        if (!unchanged && viewRef.current === conflict.view) {
          void cloudSave(
            conflict.view,
            current.csv,
            current.css,
            themeIdRef.current,
            photoRef.current,
          );
        }
      } else if (conflictName) {
        const id = requestedProjectId ?? projectIds.current[view];
        if (!id) throw new Error("The project is unavailable.");
        const latest = await getProject(id);
        if (!latest.updatedAt) throw new Error("The latest project version is unavailable.");
        const updated = await renameProject(id, conflictName, latest.updatedAt);
        setProjectName(updated.name);
        setNameDraft(updated.name);
        if (!updated.updatedAt) throw new Error("The renamed project version is unavailable.");
        updatedAts.current[view] = updated.updatedAt;
        conflictNameRef.current = null;
        setRetryableFailure(false);
        setStatus(dirty.current[view] ? "idle" : "saved");
        if (dirty.current[view]) {
          const current = dataRef.current[view];
          void cloudSave(view, current.csv, current.css, themeIdRef.current, photoRef.current);
        }
      }
    } catch (error) {
      console.error("Resume conflict resolution failed", error);
      if (error instanceof ProjectConflictError) {
        setRetryableFailure(false);
        setStatus("conflict");
        setConflictOpen(true);
        return;
      }
      const retryable = isRetryableSaveFailure(error);
      setRetryableFailure(retryable);
      setStatus("failed");
      if (retryable) scheduleSaveRetry();
    }
  }

  async function reloadConflict() {
    const id = requestedProjectId ?? projectIds.current[view];
    setConflictOpen(false);
    if (!id) return;
    try {
      const latest = await getProject(id);
      clearCloudSaveFallback(id);
      applyRemoteProject(latest);
      setProjectName(latest.name);
      setNameDraft(latest.name);
      conflictSaveRef.current = null;
      conflictNameRef.current = null;
      setStatus("saved");
    } catch (error) {
      console.error("Resume reload failed", error);
      setStatus("offline");
    }
  }

  if (requestedProjectId && !user && !userLoading) {
    return (
      <main aria-busy="true" aria-label="Opening sign-in" className="min-h-dvh bg-[#ffffff]">
        <div className="sr-only" role="status">
          Opening sign-in
        </div>
      </main>
    );
  }
  if (requestedProjectId && projectLoadError) {
    return (
      <main className="grid min-h-screen place-items-center bg-sunken p-[24px]">
        <StateCard
          headingLevel="h1"
          title="Could not open this project"
          description={projectLoadError}
          variant="error"
          primaryAction={{
            label: "Try again",
            onClick: () => {
              setProjectLoadError("");
              setProjectLoadAttempt((attempt) => attempt + 1);
            },
          }}
          secondaryAction={{ label: "Back to My Resumes", href: "/dashboard" }}
        />
      </main>
    );
  }
  if (requestedProjectId && projectPending) {
    return <EditorShellSkeleton immediate />;
  }
  if (!isProjectReady) {
    return <EditorShellSkeleton immediate />;
  }
  if (templatePending) {
    return <EditorShellSkeleton immediate />;
  }
  if (professionPending) {
    return <EditorShellSkeleton immediate />;
  }
  return (
    <div
      aria-busy={!loaded || projectPending || !guestSession.resolved}
      inert={!loaded || projectPending || !guestSession.resolved}
      className={
        simpleResumeMode
          ? "flex h-dvh min-h-0 flex-col overflow-hidden bg-[#F7F8FC]"
          : "flex h-dvh flex-col overflow-hidden bg-[#F7F8FC]"
      }
    >
      <header
        aria-hidden={guestHeaderPending}
        className={
          simpleResumeMode
            ? "sticky top-0 z-40 flex h-auto min-h-[56px] shrink-0 items-center border-b border-[#0B1220]/[0.08] bg-[#EFF7FF]/95 px-4 text-[#0B1220] backdrop-blur-md sm:px-8 lg:px-6"
            : "sticky top-0 z-40 flex min-h-[58px] shrink-0 items-center bg-[#0B1220] px-4 text-white shadow-sm sm:px-8 lg:px-6"
        }
      >
        {simpleResumeMode ? (
          <>
            <input
              ref={fileInput}
              type="file"
              accept={RESUME_DOCUMENT_ACCEPT}
              hidden
              disabled={isParsingResume}
              onChange={onUpload}
            />
            <div className="resume-fluid-shell relative mx-auto grid min-h-[64px] w-full grid-cols-[minmax(220px,auto)_1fr_auto] items-center gap-x-4 max-[640px]:grid-rows-[44px_36px] min-[641px]:h-16">
              <div className="col-start-1 flex min-w-0 items-center gap-3">
                <Link href="/" aria-label="Vizify home" className="shrink-0 rounded-md">
                  <Logo size="sm" />
                </Link>
                <span aria-hidden="true" className="h-8 w-px shrink-0 bg-[#D8E1DF]" />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-[14px] font-semibold text-[#0B1220]">
                    {nameDraft.trim() || projectName || "Untitled Resume"}
                  </p>
                  <p
                    className="truncate text-[11px] text-[#64748B]"
                    role="status"
                    aria-live="polite"
                  >
                    {status === "saving"
                      ? "Saving…"
                      : status === "failed"
                        ? "Save failed"
                        : guestResumeMode
                          ? "Saved locally"
                          : userId
                            ? "Saved to your workspace"
                            : "Saved locally"}
                  </p>
                </div>
              </div>
              <nav
                aria-label="Editor tools"
                className="col-start-2 flex items-center gap-0.5 justify-self-center rounded-full border border-[#D8E4DF] bg-[#EAF1EE] p-1 max-[640px]:col-span-3 max-[640px]:row-start-2 max-[640px]:min-w-0 max-[640px]:w-full max-[640px]:justify-center max-[640px]:overflow-x-auto"
              >
                {[
                  { id: "content" as const, label: "Edit", enabled: true },
                  { id: "design" as const, label: "Design", enabled: true },
                ].map(({ id, label, enabled }) => {
                  const designSelected = builderSection === "design" || builderSection === "layout";
                  const selected =
                    enabled &&
                    (id === "content"
                      ? !["ats", "ai", "design", "layout"].includes(builderSection)
                      : id === "design"
                        ? designSelected
                        : builderSection === id);
                  return (
                    <button
                      key={id}
                      type="button"
                      id={`resume-builder-tab-${id}`}
                      disabled={!enabled}
                      aria-pressed={selected}
                      onClick={() => {
                        if (!enabled) return;
                        if (id === "content") {
                          setBuilderSection("content");
                          setSimpleQuickFormOpen(false);
                          setSimpleMobilePreview(true);
                        } else if (designSelected && simpleQuickFormOpen) {
                          setSimpleQuickFormOpen(false);
                          setSimpleMobilePreview(true);
                        } else {
                          chooseBuilderSection(id);
                        }
                      }}
                      className={`whitespace-nowrap rounded-[9px] px-3.5 py-2 text-[14px] font-medium transition-colors ${
                        selected
                          ? "bg-white text-[#0B1220] shadow-sm"
                          : enabled
                            ? "text-[#526077] hover:bg-white/60 hover:text-[#0B1220]"
                            : "cursor-not-allowed text-[#a0a0a0]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-pressed={
                    simpleQuickFormOpen &&
                    builderSection !== "design" &&
                    builderSection !== "layout"
                  }
                  aria-expanded={simpleQuickFormOpen}
                  aria-controls="resume-builder-panel"
                  onClick={() => {
                    setBuilderSection("content");
                    setSimpleQuickFormOpen(true);
                    setSimpleMobilePreview(false);
                  }}
                  className={`whitespace-nowrap rounded-[9px] px-3.5 py-2 text-[14px] font-medium transition-colors ${
                    simpleQuickFormOpen &&
                    builderSection !== "design" &&
                    builderSection !== "layout"
                      ? "bg-white text-[#0B1220] shadow-sm"
                      : "text-[#526077] hover:bg-white/60 hover:text-[#0B1220]"
                  }`}
                >
                  Quick Form
                </button>
              </nav>
              <div className="col-start-3 row-start-1 ml-auto flex shrink-0 items-center gap-2 max-[900px]:gap-1">
                <button
                  type="button"
                  disabled={isParsingResume}
                  onClick={() => fileInput.current?.click()}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[#334155] transition-colors hover:bg-white/75 disabled:opacity-60 max-[900px]:px-2"
                >
                  <UploadIcon />
                  <span className="hidden min-[720px]:inline">Upload</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printHtml(staticDoc(), {
                      fitResumeToPage: true,
                      onePage: true,
                      filename: resumePdfFilename,
                      onAfterPrint: resumePdfPrompt.afterPrintClosed,
                    })
                  }
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#C8D8D3] bg-white px-3.5 text-[13px] font-medium text-[#1F2937] transition-colors hover:bg-[#F8FBFA] max-[900px]:px-2.5"
                >
                  <DownloadIcon />
                  <span className="hidden min-[420px]:inline">Download PDF</span>
                  <span className="min-[420px]:hidden">PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => void openTailorPage()}
                  className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#245B6C] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#194655] max-[900px]:hidden"
                >
                  Tailor to job{" "}
                  <span className="ml-2" aria-hidden="true">
                    →
                  </span>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div
            className={`resume-fluid-shell mx-auto flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2 ${
              guestHeaderPending ? "invisible" : ""
            }`}
          >
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-3">
              <Link href="/" aria-label="Vizify home" className="shrink-0 rounded-md">
                <Logo onDark />
              </Link>
              <span aria-hidden="true" className="hidden text-white/45 sm:inline">
                ›
              </span>
              {projectId ? (
                <Link
                  href="/dashboard"
                  onClick={(event) => void leaveEditor(event)}
                  className="flex shrink-0 items-center gap-[6px] text-[13px] font-medium text-white/75 hover:text-white"
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="size-[14px]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    aria-hidden="true"
                  >
                    <path d="M1.75 4.25h4l1.5 1.5h7v6.5h-12.5z" />
                  </svg>
                  My Resumes
                  {projectCount !== null && <span className="text-white/55">({projectCount})</span>}
                </Link>
              ) : userId ? (
                <Link
                  href="/dashboard"
                  onClick={(event) => void leaveEditor(event)}
                  className="flex shrink-0 items-center gap-[6px] text-[13px] font-medium text-white/75 hover:text-white"
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="size-[14px]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    aria-hidden="true"
                  >
                    <path d="M1.75 4.25h4l1.5 1.5h7v6.5h-12.5z" />
                  </svg>
                  My Resumes
                  {projectCount !== null && <span className="text-white/55">({projectCount})</span>}
                </Link>
              ) : (
                <Link
                  href={guestResumeMode ? signInHref(guestSignInNext) : "/dashboard"}
                  className="flex shrink-0 items-center gap-[6px] text-[13px] font-medium text-white/75 hover:text-white"
                >
                  {guestResumeMode && (
                    <svg
                      viewBox="0 0 16 16"
                      className="mr-1 inline size-3.5 align-[-2px]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      aria-hidden="true"
                    >
                      <rect x="3.25" y="7" width="9.5" height="7" rx="1.5" />
                      <path d="M5.25 7V5a2.75 2.75 0 0 1 5.5 0v2" />
                    </svg>
                  )}
                  {!guestResumeMode && (
                    <svg
                      viewBox="0 0 16 16"
                      className="size-[14px]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      aria-hidden="true"
                    >
                      <path d="M1.75 4.25h4l1.5 1.5h7v6.5h-12.5z" />
                    </svg>
                  )}
                  My Resumes
                  {projectCount !== null && <span className="text-white/55">({projectCount})</span>}
                </Link>
              )}
              <span aria-hidden="true" className="hidden text-white/45 sm:inline">
                ›
              </span>
              {projectId ? (
                <input
                  aria-label="Resume title"
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  onBlur={() => void saveProjectName()}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                    if (event.key === "Escape") {
                      setNameDraft(projectName);
                      event.currentTarget.blur();
                    }
                  }}
                  disabled={!cloudReady || renaming}
                  maxLength={100}
                  className="min-w-0 max-w-[360px] basis-full border-b border-transparent bg-transparent px-1 text-[14px] font-semibold text-white outline-none placeholder:text-white/60 focus:border-white/70 sm:basis-auto"
                />
              ) : (
                <span className="hidden min-w-0 basis-full truncate text-[14px] font-semibold sm:block sm:basis-auto">
                  {guestResumeMode
                    ? guestProjectTitle
                    : view === "resume"
                      ? parsedResume?.data?.profile.title || "Resume"
                      : view}
                </span>
              )}
              <ViewSwitch value={view} onChange={changeView} />
              {!simpleResumeMode && (
                <SaveStatus
                  state={status}
                  retryable={retryableFailure}
                  savedLabel={projectId ? "✓ Synced" : "☁ Saved locally"}
                  dark
                  onRetry={() => (status === "conflict" ? setConflictOpen(true) : void retrySave())}
                />
              )}
            </div>

            <input
              ref={fileInput}
              type="file"
              accept={CSV_ACCEPT}
              hidden
              disabled={isParsingResume}
              onChange={onUpload}
            />
            {sampleDataBlocksExport && (
              <div className="w-full basis-full">
                <SampleDataNotice
                  sections={sampleSections}
                  editHref={
                    requestedProjectId
                      ? `/editor/${encodeURIComponent(requestedProjectId)}`
                      : requestedGuestProjectId
                        ? `/editor?guestProject=${encodeURIComponent(requestedGuestProjectId)}`
                        : "/editor"
                  }
                />
              </div>
            )}
            <div className="flex w-full min-w-0 flex-wrap items-center justify-start gap-1 overflow-visible sm:justify-end sm:gap-2 lg:w-auto">
              {guestResumeMode && status === "saved" ? (
                <Link
                  href={signInHref(
                    requestedGuestProjectId || guestResumeMode
                      ? guestSignInNext
                      : requestedProjectId
                        ? `/editor/${encodeURIComponent(requestedProjectId)}`
                        : "/editor",
                  )}
                  aria-label="Saved locally. Sign in to save."
                  className="inline-flex h-8 shrink-0 items-center gap-[6px] rounded-[9px] px-3 text-[12px] font-medium text-white/85 transition-colors hover:bg-[#242424] focus-visible:bg-[#242424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="size-[14px] shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    aria-hidden="true"
                  >
                    <path d="M13.25 10.8H4.4a3.1 3.1 0 1 1 .42-6.17A4.1 4.1 0 0 1 12.75 6a2.45 2.45 0 0 1 .5 4.8Z" />
                  </svg>
                  <span role="status" aria-live="polite">
                    Saved locally
                  </span>
                  <span aria-hidden="true" className="text-white/50">
                    ·
                  </span>
                  <span>Sign in to save</span>
                </Link>
              ) : simpleResumeMode ? (
                <SaveStatus
                  state={status}
                  retryable={retryableFailure}
                  savedLabel={
                    guestResumeMode ? "☁ Saved locally" : projectId ? "✓ Synced" : "✓ Saved locally"
                  }
                  dark
                  onRetry={() => (status === "conflict" ? setConflictOpen(true) : void retrySave())}
                />
              ) : null}
              {!userId && !guestResumeMode && (
                <Link
                  href={signInHref(
                    requestedGuestProjectId || guestResumeMode
                      ? guestSignInNext
                      : requestedProjectId
                        ? `/editor/${encodeURIComponent(requestedProjectId)}`
                        : "/editor",
                  )}
                  className="hidden h-9 shrink-0 items-center rounded-md border border-[#276ef1]/50 px-3 text-[13px] font-medium text-[#276ef1] transition-colors hover:bg-[#276ef1]/10 sm:inline-flex"
                >
                  Sign in to save
                </Link>
              )}
              {guestResumeMode && (
                <button
                  type="button"
                  onClick={startGuestProject}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[8px] border border-white/15 bg-white/[0.08] px-3 text-[13px] font-medium text-white transition-colors hover:bg-white/[0.14]"
                >
                  <span aria-hidden="true">＋</span>
                  New project
                </button>
              )}
              {userId && (
                <Link
                  href="/dashboard?newProject=1"
                  onClick={(event) => void leaveEditor(event, "/dashboard?newProject=1")}
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[8px] border border-white/15 bg-white/[0.08] px-3 text-[13px] font-medium text-white transition-colors hover:bg-white/[0.14]"
                >
                  <span aria-hidden="true">＋</span>
                  New project
                </Link>
              )}
              {view === "resume" && (
                <button
                  type="button"
                  aria-label="Preview resume"
                  title="Preview"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[8px] border border-white/15 px-3 text-[13px] font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <EyeIcon className="size-[18px]" />
                  Preview
                </button>
              )}
              <button
                type="button"
                disabled={sampleDataBlocksExport}
                onClick={() =>
                  !sampleDataBlocksExport &&
                  download(staticDoc(), "text/html;charset=utf-8", `vizify-${view}.html`)
                }
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[8px] border border-white/15 px-3 text-[13px] font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span aria-hidden="true">▧</span>
                HTML
              </button>
              <Button
                variant="outline"
                disabled={sampleDataBlocksExport}
                className="!h-11 !min-w-[150px] !shrink-0 !justify-center !gap-2 !rounded-[10px] !border-[#e2e2e2] !bg-white !px-5 !text-[14px] !font-semibold !text-[#111111] transition-colors hover:!bg-[#ededed]"
                onClick={() =>
                  !sampleDataBlocksExport &&
                  printHtml(staticDoc(), {
                    fitResumeToPage: view === "resume",
                    fitTableWidth: view === "table",
                    onePage: view === "resume",
                    filename: resumePdfFilename,
                    onAfterPrint: view === "resume" ? resumePdfPrompt.afterPrintClosed : undefined,
                  })
                }
              >
                <DownloadIcon />
                Export PDF
              </Button>
              {!simpleResumeMode && (
                <>
                  <ExportMenu
                    view={view}
                    html={doc}
                    csv={csv}
                    staticHtml={staticDoc()}
                    sampleSections={view === "resume" ? sampleSections : []}
                    editHref={
                      requestedProjectId
                        ? `/editor/${encodeURIComponent(requestedProjectId)}`
                        : requestedGuestProjectId
                          ? `/editor?guestProject=${encodeURIComponent(requestedGuestProjectId)}`
                          : "/editor"
                    }
                    pdfFilename={resumePdfFilename}
                    onResumePdfPrintClosed={resumePdfPrompt.afterPrintClosed}
                    buttonLabel="More"
                    buttonVariant="ghost"
                    buttonClassName="!text-white hover:bg-white/10"
                  />
                  <Menu>
                    <MenuButton className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md px-3 text-[13px] font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white">
                      Tools
                      <ChevronDownIcon className="size-4" />
                    </MenuButton>
                    <MenuItems
                      anchor="bottom end"
                      className="z-50 w-[220px] rounded-[10px] border border-line bg-surface p-1.5 shadow-xl [--anchor-gap:6px] focus:outline-none"
                    >
                      <MenuItem>
                        <button
                          type="button"
                          onClick={() => fileInput.current?.click()}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-[13px] text-ink data-focus:bg-sunken"
                        >
                          <UploadIcon />
                          Upload CSV
                        </button>
                      </MenuItem>
                      {view === "resume" && (
                        <MenuItem>
                          <button
                            type="button"
                            onClick={() =>
                              download(
                                DEFAULT_RESUME_CSV,
                                "text/csv;charset=utf-8",
                                "resume-template.csv",
                              )
                            }
                            className="w-full rounded-md px-3 py-2 text-left text-[13px] text-ink data-focus:bg-sunken"
                          >
                            Download template
                          </button>
                        </MenuItem>
                      )}
                      {!userId && (
                        <MenuItem>
                          <button
                            type="button"
                            onClick={() => void retrySave()}
                            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-[13px] text-ink data-focus:bg-sunken"
                          >
                            <SaveIcon />
                            Save now
                          </button>
                        </MenuItem>
                      )}
                    </MenuItems>
                  </Menu>
                  {!userId && (
                    <Link
                      href={signInHref(guestResumeMode ? guestSignInNext : "/editor")}
                      className="inline-flex h-9 shrink-0 items-center rounded-md border border-white/25 px-3 text-[13px] font-medium text-white transition-colors hover:bg-white/10"
                    >
                      Sign in
                    </Link>
                  )}
                </>
              )}
              {user && (
                <AuthButton
                  user={user}
                  projectCount={projectCount ?? undefined}
                  activeResumeHref={
                    requestedProjectId
                      ? `/editor/${encodeURIComponent(requestedProjectId)}`
                      : projectIds.current.resume
                        ? `/editor/${encodeURIComponent(projectIds.current.resume)}`
                        : "/editor"
                  }
                  onOpenProjects={() => void openAllProjects()}
                  onQuickSwitch={() => void openQuickSwitch()}
                  onSignOut={handleSignOut}
                />
              )}
            </div>
          </div>
        )}
      </header>

      {quickSwitchOpen && user && (
        <Dashboard
          defaultResumeCss={defaultResumeTheme?.css ?? ""}
          defaultResumeThemeId={defaultResumeTheme?.id ?? null}
          mode="panel"
          initialUser={user}
          initialProjects={
            workspaceProjects?.userId === user.id ? workspaceProjects.projects : undefined
          }
          activeProjectId={requestedProjectId ?? undefined}
          onClose={() => setQuickSwitchOpen(false)}
          onOpenProject={(id) => {
            setQuickSwitchOpen(false);
            router.push(`/editor/${encodeURIComponent(id)}`);
          }}
        />
      )}

      {guestResumeMode && guestDraftBannerVisible && !simpleResumeMode && (
        <div className="flex min-h-[44px] shrink-0 items-center gap-3 border-b border-[#e2e2e2] bg-[#f6f6f6] px-4 py-2 text-[12px] text-[#545454] sm:px-8 lg:px-6">
          <span className="size-[7px] shrink-0 rounded-full bg-[#31A66A]" aria-hidden="true" />
          <p className="min-w-0 flex-1">
            <span className="font-semibold text-[#000000]">Saved locally</span>
            <span className="text-[#757575]"> · </span>
            Edit and export free. Sign in to keep multiple role-specific versions safe.
          </p>
          <Link
            href={signInHref(
              guestResumeMode
                ? guestSignInNext
                : requestedProjectId
                  ? `/editor/${encodeURIComponent(requestedProjectId)}`
                  : "/editor",
            )}
            className="inline-flex h-[28px] shrink-0 items-center rounded-[7px] bg-black px-3 text-[12px] font-semibold text-white hover:bg-[#292929]"
          >
            Sign in
          </Link>
          <button
            type="button"
            aria-label="Dismiss guest draft notice"
            onClick={() => setGuestDraftBannerVisible(false)}
            className="grid size-7 shrink-0 place-items-center rounded text-[18px] leading-none text-[#545454] hover:bg-black/5"
          >
            ×
          </button>
        </div>
      )}

      {view === "resume" && resumeModeError && (
        <p role="alert" className="shrink-0 bg-red-50 px-4 py-2 text-[12px] text-red-700">
          {resumeModeError}
        </p>
      )}

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} className="relative z-50">
        <DialogPanel className="fixed inset-0 flex flex-col bg-[#f6f6f6]">
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#e2e2e2] bg-white px-4">
            <DialogTitle className="text-[14px] font-semibold text-[#000000]">
              Resume preview
            </DialogTitle>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-md px-3 py-2 text-[13px] font-medium text-[#000000] hover:bg-[#f6f6f6]"
            >
              Close preview
            </button>
          </header>
          <iframe
            title="Full-screen resume preview"
            sandbox="allow-scripts"
            srcDoc={staticDoc()}
            className="min-h-0 min-w-0 flex-1 border-0 bg-white"
          />
        </DialogPanel>
      </Dialog>

      <Dialog open={conflictOpen} onClose={() => setConflictOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-[16px]">
          <DialogPanel className="w-full max-w-[420px] rounded-[12px] bg-surface p-[24px] shadow-xl">
            <DialogTitle className="text-[18px] font-semibold text-ink">
              This project changed elsewhere
            </DialogTitle>
            <p className="mt-[8px] text-[14px] text-ink3">
              Review the latest version or keep your current edits.
            </p>
            <div className="mt-[20px] flex justify-end gap-[8px]">
              <Button variant="ghost" onClick={() => void reloadConflict()}>
                Load latest
              </Button>
              <Button onClick={() => void overwriteConflict()}>Keep my edits</Button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>

      {view === "resume" && (
        <section
          className={
            simpleResumeMode
              ? "w-full shrink-0 px-4 pt-2 min-[900px]:hidden"
              : "resume-fluid-shell mx-auto w-full shrink-0 bg-[#F7F8FC] px-4 pt-6 sm:px-8 lg:px-6"
          }
          aria-label="Resume builder"
        >
          {!simpleResumeMode && (
            <div className="flex flex-col items-start gap-3">
              <div className="min-w-0">
                <h1 className="font-sans text-[32px] leading-[1.12] tracking-[-0.02em] text-[#0B1220] sm:text-[34px]">
                  {activeBuilderContent.title}
                </h1>
                <p className="mt-1 text-[13.5px] text-[#526077] sm:text-[14.5px]">
                  {activeBuilderContent.description}
                </p>
              </div>
            </div>
          )}
          {simpleResumeMode && (
            <div
              role="group"
              aria-label="Resume editor view"
              className="mt-2 grid grid-cols-2 gap-1 rounded-xl border border-[#0B1220]/[0.08] bg-[#EAF3F7] p-1 min-[900px]:hidden"
            >
              <button
                type="button"
                aria-pressed={!simpleMobilePreview}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uber-accent ${
                  simpleMobilePreview
                    ? "text-[#526077] hover:text-[#0B1220]"
                    : "bg-white text-[#0B1220] shadow-sm"
                }`}
                onClick={() => {
                  setSimpleQuickFormOpen(true);
                  setSimpleMobilePreview(false);
                }}
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m13.6 3.4 3 3L7 16l-4 1 1-4 9.6-9.6Z" />
                  <path d="m11.9 5.1 3 3" />
                </svg>
                Edit Resume
              </button>
              <button
                type="button"
                aria-pressed={simpleMobilePreview}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uber-accent ${
                  simpleMobilePreview
                    ? "bg-white text-[#0B1220] shadow-sm"
                    : "text-[#526077] hover:text-[#0B1220]"
                }`}
                onClick={() => {
                  setSimpleQuickFormOpen(false);
                  setSimpleMobilePreview(true);
                }}
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M1.8 10s2.9-5.2 8.2-5.2 8.2 5.2 8.2 5.2-2.9 5.2-8.2 5.2S1.8 10 1.8 10Z" />
                  <circle cx="10" cy="10" r="2.3" />
                </svg>
                Live Preview
              </button>
            </div>
          )}
          {!simpleResumeMode && (
            <nav
              aria-label="Resume builder sections"
              role="tablist"
              className="mt-5 flex w-fit max-w-full min-w-0 gap-1 overflow-x-auto rounded-xl border border-[#0B1220]/[0.08] bg-[#EAF3F7] p-1"
            >
              {visibleResumeBuilderSections.map(({ id, label, icon }) => {
                const selected =
                  id === "advanced"
                    ? resumeMode === "advanced"
                    : resumeMode === "simple" && builderSection === id;

                return (
                  <button
                    key={id}
                    type="button"
                    id={`resume-builder-tab-${id}`}
                    role="tab"
                    aria-controls="resume-builder-panel"
                    aria-selected={selected}
                    onClick={() => chooseBuilderSection(id)}
                    className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#276ef1] sm:px-4 sm:text-[13.5px] ${
                      selected
                        ? "bg-white font-semibold text-[#0B1220] shadow-sm"
                        : "font-medium text-[#526077] hover:bg-white/70 hover:text-[#0B1220]"
                    }`}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      width={18}
                      height={18}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      {icon}
                    </svg>
                    {label}
                  </button>
                );
              })}
            </nav>
          )}
        </section>
      )}

      <main
        className={
          simpleResumeMode
            ? "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-[#F7F8FC] px-4 pb-5 sm:px-8 lg:overflow-hidden lg:px-6"
            : "flex min-h-0 flex-1 flex-col gap-[8px] overflow-y-auto bg-[#F7F8FC] p-[8px] lg:flex-row lg:gap-0 lg:overflow-hidden"
        }
      >
        {simpleResumeMode && <span className="sr-only">Simple resume editor</span>}
        <div
          className={
            simpleResumeMode
              ? `simple-resume-layout resume-fluid-shell mx-auto grid min-h-0 min-w-0 w-full flex-1 grid-cols-1 items-stretch gap-4 min-[900px]:gap-6 ${
                  simpleQuickFormOpen
                    ? "min-[900px]:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]"
                    : ""
                }`
              : "flex min-h-0 min-w-0 flex-1 flex-col gap-[8px] overflow-y-auto lg:flex-row lg:gap-0 lg:overflow-hidden"
          }
          data-preview-orientation={simpleResumeMode ? resumeStyle.orientation : undefined}
          data-quick-form={simpleResumeMode ? (simpleQuickFormOpen ? "open" : "closed") : undefined}
        >
          <div
            style={{ "--sidebar-w": `${sidebarWidth}px` } as React.CSSProperties}
            id={view === "resume" ? "resume-builder-panel" : undefined}
            role={view === "resume" ? "tabpanel" : undefined}
            aria-labelledby={
              view === "resume" ? `resume-builder-tab-${activeBuilderSection}` : undefined
            }
            tabIndex={view === "resume" ? 0 : undefined}
            className={
              simpleResumeMode
                ? `min-w-0 flex-col self-stretch min-[900px]:min-h-0 min-[900px]:overflow-y-auto ${
                    simpleQuickFormOpen ? "flex min-[900px]:order-1" : "hidden"
                  }`
                : "flex min-h-[480px] w-full shrink-0 flex-col gap-[8px] sm:min-h-[560px] lg:min-h-0 lg:w-(--sidebar-w) lg:flex-none"
            }
            aria-hidden={simpleResumeMode ? !simpleQuickFormOpen : undefined}
          >
            <div
              className={
                simpleResumeMode
                  ? "min-h-max min-w-0 flex flex-1 flex-col min-[900px]:min-h-0"
                  : "min-h-0 min-w-0 flex flex-1 flex-col"
              }
            >
              {view === "resume" &&
              resumeMode === "simple" &&
              builderSection !== "ai" &&
              builderSection !== "ats" &&
              builderSection !== "sections" &&
              builderSection !== "advanced" ? (
                parsedResume?.data ? (
                  <SimpleResumeForm
                    data={parsedResume.data}
                    onChange={(next) => setCsvFromQuickForm(toCsv(next))}
                    onProfessionChange={applyProfession}
                    onManageSections={() => setBuilderSection("sections")}
                    style={resumeStyle}
                    onStyleChange={updateResumeStyle}
                    themeId={theme?.id}
                    onThemeChange={(id) => chooseResumeTheme(id, true)}
                    onResetStyle={resetResumeStyle}
                    customCss={!theme}
                    themes={resumeThemes.map(({ id, name, hint, category, ats }) => ({
                      id,
                      name,
                      hint,
                      category,
                      ats,
                    }))}
                    photoSet={Boolean(photo || csvPhoto)}
                    activeTab={
                      builderSection === "design" || builderSection === "layout"
                        ? "design"
                        : "content"
                    }
                    showTabs={false}
                    styleView={
                      builderSection === "layout"
                        ? "layout"
                        : builderSection === "design"
                          ? "design"
                          : "all"
                    }
                  />
                ) : (
                  <section className="rounded-[12px] border border-line bg-white p-[20px]">
                    <h2 className="text-[15px] font-bold text-ink">Fix your CSV first</h2>
                    <p role="alert" className="mt-[8px] text-[13px] text-red-700">
                      {parsedResume?.error ?? "The resume CSV could not be read."}
                    </p>
                    <button
                      type="button"
                      className="mt-[12px] text-[13px] font-semibold text-accent-light hover:underline"
                      onClick={() => chooseResumeMode("advanced")}
                    >
                      Open Advanced mode
                    </button>
                  </section>
                )
              ) : view === "resume" && resumeMode === "simple" && builderSection === "sections" ? (
                parsedResume?.data ? (
                  <SectionsPanel
                    data={parsedResume.data}
                    style={resumeStyle}
                    onStyleChange={updateResumeStyle}
                    onDataChange={(next) => setCsv(toCsv(next))}
                  />
                ) : (
                  <section className="m-4 rounded-xl border border-[#e2e2e2] bg-white p-5">
                    <h2 className="text-lg font-semibold text-ink">Sections are unavailable</h2>
                    <p role="alert" className="mt-2 text-sm text-red-700">
                      {parsedResume?.error ?? "The resume CSV could not be read."}
                    </p>
                  </section>
                )
              ) : view === "resume" &&
                resumeMode === "simple" &&
                ((builderSection === "ai" && Boolean(userId)) ||
                  (builderSection === "ats" && ATS_OBSERVER_ENABLED)) ? (
                builderSection === "ai" ? (
                  <GuidedTailorPanel
                    csv={csv}
                    css={resumePreviewCss}
                    layout={resumeLayout}
                    themeId={themeId ?? null}
                    photo={photo}
                    projectName={projectName}
                    signedIn={Boolean(userId)}
                    onUseSingleColumn={() => {
                      const atsTheme = resumeThemes.find((item) => item.ats);
                      if (!atsTheme) return;
                      themeIdRef.current = atsTheme.id;
                      setCss(atsTheme.css);
                    }}
                  />
                ) : (
                  <AtsObserverPanel
                    csv={csv}
                    style={resumeStyle}
                    aiEnabled={AI_TAILOR_ENABLED}
                    onCsvChange={setCsv}
                    onOpenAITailor={() => chooseBuilderSection("ai")}
                  />
                )
              ) : view === "resume" && resumeMode === "simple" && builderSection === "advanced" ? (
                <AdvancedPanel
                  csv={csv}
                  style={resumeStyle}
                  onStyleChange={updateResumeStyle}
                  onCsvChange={setCsv}
                />
              ) : (
                <>
                  <EditorPane
                    label="DATA"
                    filename={`${view === "table" ? "data" : view}.csv`}
                    action={
                      view === "resume" ? (
                        <div className="flex items-center gap-[6px]">
                          {candidates && candidates.length > 1 && (
                            <Select
                              label="Candidate"
                              value={String(activeCandidateIndex)}
                              display={`Candidate: ${candidates[activeCandidateIndex]?.name ?? ""}`}
                              onChange={(value) => setCandidateIndex(Number(value))}
                              options={candidates.map((candidate, index) => ({
                                value: String(index),
                                label: candidate.name,
                              }))}
                            />
                          )}
                          {theme?.id !== "resume-ledger" && (
                            <PhotoButton
                              hasPhoto={photo !== "" || csvPhoto !== ""}
                              canRemove={photo !== ""}
                              onPick={onPhoto}
                              onRemove={onRemovePhoto}
                            />
                          )}
                        </div>
                      ) : undefined
                    }
                    language="plaintext"
                    value={csv}
                    collapsed={dataCollapsed}
                    onToggle={() => setDataCollapsed((c) => !c)}
                    onChange={onCsvChange}
                  />

                  <EditorPane
                    label="CSS"
                    filename="styles.css"
                    action={
                      <Select
                        label="Theme"
                        value={theme?.id ?? ""}
                        display={`Theme: ${theme?.name ?? ""}`}
                        onChange={(id) => {
                          const nextTheme = themeList.find((t) => t.id === id);

                          if (!nextTheme) return;

                          if (view === "resume") chooseResumeTheme(id, true);
                          else setCss(nextTheme.css);
                        }}
                        options={[
                          ...themeList.map((t) => ({
                            value: t.id,
                            label: t.name,
                            hint: t.hint ?? (t.pro ? "free account" : undefined),
                          })),
                        ]}
                      />
                    }
                    language="css"
                    value={css}
                    collapsed={cssCollapsed}
                    onToggle={() => setCssCollapsed((c) => !c)}
                    onChange={onCssChange}
                  />
                </>
              )}
            </div>
          </div>

          {!simpleResumeMode && (
            <ResizeHandle
              value={sidebarWidth}
              min={SIDEBAR_MIN}
              onChange={resizeSidebar}
              onReset={() => resizeSidebar(SIDEBAR_DEFAULT)}
            />
          )}

          <section
            className={`${
              simpleResumeMode
                ? `min-h-0 min-w-0 w-full flex flex-col self-stretch overflow-hidden bg-transparent ${
                    simpleQuickFormOpen ? "min-[900px]:order-2" : "min-[900px]:order-1"
                  } ${simpleMobilePreview ? "flex" : "hidden min-[900px]:flex"}`
                : "flex min-h-[65vh] min-w-px shrink-0 flex-col overflow-clip rounded-[12px] bg-surface lg:min-h-0 lg:flex-1"
            }`}
          >
            <div
              className={`flex shrink-0 border-b border-[#e2e2e2] bg-white ${
                simpleResumeMode
                  ? "hidden"
                  : "h-10 items-center justify-between gap-2 bg-[#ffffff] px-4 font-mono text-[12px] text-ink3"
              }`}
            >
              {simpleResumeMode ? (
                <div className="resume-preview-toolbar mx-auto flex w-full max-w-full flex-col items-stretch justify-center gap-1 px-3 sm:px-4">
                  <div className="resume-preview-toolbar__details flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3">
                    {status === "idle" ? (
                      <span className="truncate text-[#757575]">
                        {guestResumeMode
                          ? "Saved in this browser only"
                          : userId
                            ? "Saved to your workspace"
                            : "Saved locally"}
                      </span>
                    ) : (
                      <SaveStatus
                        state={status}
                        retryable={retryableFailure}
                        savedLabel={
                          guestResumeMode
                            ? "Saved in this browser only"
                            : userId
                              ? "Saved to your workspace"
                              : "Saved locally"
                        }
                        onRetry={() =>
                          status === "conflict" ? setConflictOpen(true) : void retrySave()
                        }
                      />
                    )}
                  </div>
                  <div className="resume-preview-toolbar__actions flex min-w-0 max-w-full flex-wrap items-center justify-start gap-1 sm:gap-1.5">
                    <button
                      type="button"
                      disabled={isParsingResume}
                      onClick={() => fileInput.current?.click()}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md border border-[#e2e2e2] bg-white px-3 text-[12px] font-medium text-[#3d3d3d] hover:border-[#cbcbcb] hover:bg-[#f6f6f6] disabled:cursor-wait disabled:opacity-60"
                    >
                      <UploadIcon />
                      {isParsingResume ? (
                        resumeImportStage || "Parsing resume..."
                      ) : (
                        <>
                          <span className="hidden min-[420px]:inline">Upload PDF/DOCX</span>
                          <span className="min-[420px]:hidden">Upload</span>
                        </>
                      )}
                    </button>
                    {originalPdfFile && (
                      <div
                        aria-label="Resume preview mode"
                        className="flex shrink-0 items-center gap-0.5 rounded-md border border-[#e2e2e2] bg-white p-0.5"
                        role="group"
                      >
                        <button
                          type="button"
                          aria-pressed={showOriginalPdf}
                          onClick={() => setShowOriginalPdf(true)}
                          className={`h-7 rounded px-2 text-[11px] font-medium ${
                            showOriginalPdf
                              ? "bg-[#eef2f6] text-[#172b4d]"
                              : "text-[#545454] hover:bg-[#f6f6f6]"
                          }`}
                        >
                          Original layout
                        </button>
                        <button
                          type="button"
                          aria-pressed={!showOriginalPdf}
                          onClick={() => setShowOriginalPdf(false)}
                          className={`h-7 rounded px-2 text-[11px] font-medium ${
                            !showOriginalPdf
                              ? "bg-[#eef2f6] text-[#172b4d]"
                              : "text-[#545454] hover:bg-[#f6f6f6]"
                          }`}
                        >
                          Structured view
                        </button>
                      </div>
                    )}
                    <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-[#e2e2e2] bg-white p-0.5">
                      <button
                        type="button"
                        aria-label="Zoom out"
                        disabled={simplePreviewZoom <= 50}
                        onClick={() => setSimplePreviewZoom((zoom) => Math.max(50, zoom - 10))}
                        className="size-8 rounded text-base text-[#545454] hover:bg-[#f6f6f6] disabled:opacity-40"
                      >
                        -
                      </button>
                      <span className="min-w-11 text-center text-[12px] font-medium tabular-nums text-[#545454]">
                        {simplePreviewZoom}%
                      </span>
                      <button
                        type="button"
                        aria-label="Zoom in"
                        disabled={simplePreviewZoom >= 150}
                        onClick={() => setSimplePreviewZoom((zoom) => Math.min(150, zoom + 10))}
                        className="size-8 rounded text-base text-[#545454] hover:bg-[#f6f6f6] disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <span className="font-medium tracking-[0.72px]">PREVIEW</span>
                  <div className="flex items-center gap-3">
                    {originalPdfFile && (
                      <div
                        aria-label="Resume preview mode"
                        className="flex items-center gap-0.5 rounded-md border border-[#e2e2e2] bg-white p-0.5 font-sans"
                        role="group"
                      >
                        <button
                          type="button"
                          aria-pressed={showOriginalPdf}
                          onClick={() => setShowOriginalPdf(true)}
                          className={`h-7 rounded px-2 text-[11px] font-medium ${
                            showOriginalPdf ? "bg-[#eef2f6] text-[#172b4d]" : "hover:bg-[#f6f6f6]"
                          }`}
                        >
                          Original layout
                        </button>
                        <button
                          type="button"
                          aria-pressed={!showOriginalPdf}
                          onClick={() => setShowOriginalPdf(false)}
                          className={`h-7 rounded px-2 text-[11px] font-medium ${
                            !showOriginalPdf ? "bg-[#eef2f6] text-[#172b4d]" : "hover:bg-[#f6f6f6]"
                          }`}
                        >
                          Structured view
                        </button>
                      </div>
                    )}
                    <span className="flex items-center gap-[6px]">
                      <Image src={liveDot} alt="" width={6} height={6} />
                      Live
                    </span>
                  </div>
                </>
              )}
            </div>

            {inlineEditError && (
              <p
                role="alert"
                className="shrink-0 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700"
              >
                {inlineEditError}
              </p>
            )}

            {uploadError && (
              <p
                role="alert"
                className="shrink-0 border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700"
              >
                {uploadError}
              </p>
            )}

            {isParsingResume && (
              <p
                role="status"
                className="shrink-0 border-b border-[#e2e2e2] bg-white px-4 py-2 text-xs text-[#526077]"
              >
                {resumeImportStage || "Starting the resume reader"}. This can take a minute.
              </p>
            )}

            {theme?.ats && builderSection === "ats" && (
              <div
                aria-live="polite"
                className="shrink-0 border-b border-[#e2e2e2] bg-white px-3 py-2 text-xs sm:px-4"
              >
                {atsWarnings.length > 0 ? (
                  <ul className="space-y-1 text-amber-800">
                    {atsWarnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-emerald-800">ATS check: no common issues found.</p>
                )}
              </div>
            )}

            <div
              ref={simplePreviewViewportRef}
              className={
                simpleResumeMode
                  ? `viz-scroll flex min-h-0 flex-1 overflow-auto bg-[#F7F8FC] py-2 ${
                      resumeStyle.orientation === "landscape" ? "px-0" : "px-2"
                    }`
                  : "flex min-h-0 flex-1"
              }
            >
              {originalPdfLoading ? (
                <div className="grid min-h-48 flex-1 place-items-center text-sm text-[#667085]">
                  Loading uploaded resume…
                </div>
              ) : originalPdfFile && showOriginalPdf ? (
                <OriginalPdfPreview
                  file={originalPdfFile}
                  zoom={simplePreviewZoom}
                  document={originalResumeDocument}
                  sourceDocument={originalResumeSourceDocument}
                  onDocumentChange={onOriginalResumeDocumentChange}
                />
              ) : simpleResumeMode ? (
                // The wrapper clips overflow so the full-size iframe (transform:scale
                // doesn't shrink layout box) never bleeds outside the container.
                // No visibility guard — that caused the blank preview on reload because
                // resumeMode is restored asynchronously, so simplePreviewViewportWidth
                // could stay 0 and hide the iframe indefinitely.
                <div
                  className="mx-auto shrink-0 self-start overflow-hidden"
                  style={{
                    width: `${simplePreviewRenderWidth * simplePreviewScale}px`,
                    height: `${simplePreviewFrameHeight * simplePreviewScale}px`,
                  }}
                >
                  <iframe
                    ref={previewFrameRef}
                    title="Preview"
                    sandbox="allow-scripts"
                    scrolling="no"
                    srcDoc={loaded ? simplePreviewDocument : ""}
                    onLoad={() => {
                      previewFrameRef.current?.contentWindow?.postMessage(
                        {
                          type: "vizify:resume-preview",
                          ...simplePreviewUpdate,
                        },
                        "*",
                      );
                    }}
                    className="block origin-top-left bg-white shadow-lg"
                    style={{
                      width: `${simplePreviewRenderWidth}px`,
                      height: `${simplePreviewFrameHeight}px`,
                      transform: `scale(${simplePreviewScale})`,
                      transformOrigin: "top left",
                    }}
                  />
                </div>
              ) : (
                <iframe
                  ref={previewFrameRef}
                  title="Preview"
                  sandbox="allow-scripts"
                  srcDoc={loaded ? doc : ""}
                  onLoad={() => undefined}
                  className="min-h-0 flex-1 bg-white"
                />
              )}
            </div>
          </section>
        </div>
      </main>
      {simpleResumeMode && AI_TAILOR_ENABLED && (
        <AiResumeHelper
          csv={csv}
          signedIn={Boolean(userId)}
          enabled={AI_TAILOR_ENABLED}
          onApply={setCsv}
        />
      )}
      {!simpleResumeMode && <LegalFooter />}
      <ResumePdfSuccessPrompt
        open={resumePdfPrompt.open}
        onClose={resumePdfPrompt.close}
        onDismiss={resumePdfPrompt.dismiss}
        onComplete={resumePdfPrompt.complete}
        signedIn={Boolean(userId)}
        themeId={themeId ?? null}
        job={{ kind: "no_job", onOpenBoard: () => router.push("/tracker") }}
      />
    </div>
  );
}
