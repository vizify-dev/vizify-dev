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
import { download, printHtml } from "@/lib/export";
import { ChevronDownIcon, DownloadIcon, EyeIcon, SaveIcon, UploadIcon } from "@/components/Icons";
import LegalFooter from "@/components/LegalFooter";
import Logo from "@/components/Logo";
import PhotoButton from "@/components/PhotoButton";
import ResizeHandle from "@/components/ResizeHandle";
import Select from "@/components/Select";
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
import { AiTailorPanel, AtsObserverPanel } from "@/components/simple-resume/ResumeToolsPanels";
import AdvancedPanel from "@/components/simple-resume/AdvancedPanel";
import { useUser } from "@/app/hooks/useUser";
import { DEFAULT_CSV } from "@/lib/table/defaults";
import { fileToPhoto } from "@/lib/resume/photo";
import { buildDocument } from "@/lib/table/preview";
import { buildResumeDocument, buildResumePreviewDocument, resumeToHtml } from "@/lib/resume";
import { parseCsv } from "@/lib/csv-parser";
import { importCandidateResumes } from "@/lib/resume/import-csv";
import {
  parseResume,
  ResumeCsvError,
  toCsv,
  applyResumeStyle,
  DEFAULT_RESUME_STYLE,
  normalizeResumeStyle,
  type ResumeEditorMode,
  type NormalizedResumeStyleSettings,
  type ResumeStyleSettings,
} from "@/lib/resume/form";
import { PROFESSION_PRESETS, type ProfessionTemplateStyle } from "@/lib/resume/presets";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DEFAULT_RESUME_CSV,
  DEFAULT_RESUME_THEME_ID,
  isResumeSample,
  resolveResumeThemeCss,
  type ThemeOption,
} from "@/lib/resume/resume";
import { DEFAULT_ID_CARD_CSV, ID_CARD_THEMES, buildIdCardDocument } from "@/lib/cards";
import {
  clearLocal,
  createGuestProject,
  getActiveGuestProjectId,
  getGuestProject,
  listGuestProjects,
  persistGuestModeSession,
  persist,
  persistResumeMode,
  persistResumeStyle,
  restore,
  restoreGuestModeSession,
  restoreResumeMode,
  restoreResumeStyle,
  saveGuestProject,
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

const CSV_ACCEPT = ".csv,text/csv,text/plain";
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
const PROFESSION_STYLE_SETTINGS = {
  minimal: {
    typography: "minimal",
    headingFont: "DM Sans",
    bodyFont: "DM Sans",
  },
  editorial: {
    typography: "editorial-pair",
    headingFont: "Fraunces",
    bodyFont: "Source Sans 3",
  },
  modern: {
    typography: "modern-sans",
    headingFont: "Plus Jakarta Sans",
    bodyFont: "Plus Jakarta Sans",
  },
} satisfies Record<
  ProfessionTemplateStyle,
  Pick<NormalizedResumeStyleSettings, "typography" | "headingFont" | "bodyFont">
>;

type ConflictSave = {
  view: View;
  csv: string;
  css: string;
  themeId: string | null;
  photo: string;
  expectedUpdatedAt: string;
};

type ResumeBuilderSection =
  "content" | "design" | "layout" | "sections" | "advanced" | "ai" | "ats";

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

const visibleResumeBuilderSections = resumeBuilderSections.filter(
  ({ id }) => id !== "ats" && (id !== "ai" || AI_TAILOR_ENABLED),
);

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
      csv: project?.view === "resume" ? (project.csv ?? EMPTY_RESUME_CSV) : DEFAULT_RESUME_CSV,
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
      csv: project.csv ?? previous.csv,
      css:
        project.view === "resume"
          ? resolveResumeThemeCss(resumeThemes, project.themeId, project.css ?? previous.css)
          : (project.css ?? previous.css),
    };
  }

  return work;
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
  const requestedProjectId = projectId ?? searchParams.get("p");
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
  const [builderSection, setBuilderSection] = useState<ResumeBuilderSection>("content");
  const [resumeStyle, setResumeStyle] =
    useState<NormalizedResumeStyleSettings>(DEFAULT_RESUME_STYLE);
  const [simpleMobilePreview, setSimpleMobilePreview] = useState(false);
  const [simplePreviewContentHeight, setSimplePreviewContentHeight] = useState(0);
  const [simplePreviewViewportWidth, setSimplePreviewViewportWidth] = useState(0);
  const [simplePreviewZoom, setSimplePreviewZoom] = useState(100);
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT);
  const [guestDraftBannerVisible, setGuestDraftBannerVisible] = useState(true);
  const router = useRouter();
  const guestQueryMode = searchParams.get("guest") === "1";
  const [guestSession, setGuestSession] = useState({ mode: false, resolved: !guestQueryMode });
  const [quickSwitchOpen, setQuickSwitchOpen] = useState(false);
  // When a guestProject is known at render time (server-passed prop), we can
  // read localStorage synchronously in useLayoutEffect — before the browser
  // paints — so the user never sees the default "Alex Morgan" data flash.
  // isProjectReady starts false only when we have a guest project id to load.
  const [isProjectReady, setIsProjectReady] = useState(!initialGuestProjectId);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const simplePreviewViewportRef = useRef<HTMLDivElement>(null);
  const forceGuestMode = guestQueryMode || guestSession.mode;
  const requestedProfession = searchParams.get("profession");
  const requestedProfessionApplied = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { user, loading: userLoading } = useUser();
  const userId = forceGuestMode || !guestSession.resolved ? null : (user?.id ?? null);
  const userIdRef = useRef(userId);
  useEffect(() => {
    if (!requestedProjectId || user || userLoading) return;

    const next = `/editor/${encodeURIComponent(requestedProjectId)}`;
    window.location.replace(`/sign-in?next=${encodeURIComponent(next)}`);
  }, [requestedProjectId, user, userLoading]);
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

  // Synchronously hydrate guest project data from localStorage before the first
  // paint so the user never sees the default sample data flash on /editor?guestProject=…
  // useLayoutEffect runs before the browser commits the DOM, so the component
  // stays at opacity-0 until we've loaded the right data (< 1 ms in practice).
  useLayoutEffect(() => {
    if (!initialGuestProjectId) return;

    const guestProject = getGuestProject(initialGuestProjectId);
    if (guestProject) {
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
  const [cloudReady, setCloudReady] = useState(Boolean(initialProject));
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
      setResumeMode(restoreResumeMode(initialProject.id));
      setResumeStyle(restoreResumeStyle(initialProject.id));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialProject]);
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
    if (!["saving", "failed", "offline", "conflict"].includes(status)) return;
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
  const parsedResume = useMemo(() => {
    if (view !== "resume") return null;
    try {
      return { data: parseResume(csv, { preserveWhitespace: true }), error: "" };
    } catch (error) {
      return {
        data: null,
        error:
          error instanceof ResumeCsvError ? error.message : "The resume CSV could not be read.",
      };
    }
  }, [csv, view]);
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
  const theme = themeList.find((t) => t.css === css);
  const themeId = theme?.id;
  const resumePreviewCss = view === "resume" ? applyResumeStyle(css, resumeStyle) : css;
  useLayoutEffect(() => {
    themeIdRef.current = themeId ?? null;
  }, [themeId]);
  const resumeLayout = theme?.id === "resume-boardroom" ? "executive" : undefined;
  const resumeFallbackPhoto = "";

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
      const guestProject = getGuestProject(requestedGuestProjectId);
      if (!guestProject) {
        const timer = window.setTimeout(() => {
          setProjectLoadError("This guest project is not available in this browser.");
          setLoaded(true);
        }, 0);
        return () => window.clearTimeout(timer);
      }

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
      setResumeMode(restoreResumeMode(guestProject.id));
      setResumeStyle(restoreResumeStyle(guestProject.id));
      setPhoto(guestProject.photo);
      photoRef.current = guestProject.photo;
      setStatus("saved");
      setLoaded(true);
      return;
    }

    const saved = restore();
    // Restore browser-only preferences after hydration so the server and first client render match.
    setResumeMode(restoreResumeMode("draft"));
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
          csv: saved.work.resume?.csv ?? current.resume.csv,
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
  }, [requestedProjectId, requestedGuestProjectId, resumeThemes, themes]);

  useEffect(() => {
    if (
      userLoading ||
      userId ||
      !guestSession.resolved ||
      !loaded ||
      requestedProjectId ||
      requestedGuestProjectId
    ) {
      return;
    }

    const guestProjects = listGuestProjects();
    const activeProject = guestProjects.find((project) => project.id === getActiveGuestProjectId());
    if (activeProject) {
      router.replace(`/editor?guestProject=${encodeURIComponent(activeProject.id)}`, {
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
      setProjectLoadError("Could not save your guest project in this browser.");
      return;
    }

    router.replace(`/editor?guestProject=${encodeURIComponent(created.id)}`, { scroll: false });
  }, [
    guestSession.resolved,
    loaded,
    requestedGuestProjectId,
    requestedProjectId,
    router,
    userId,
    userLoading,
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
            setResumeMode(restoreResumeMode(project.id));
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
            setResumeMode(restoreResumeMode(resumeProject.id));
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
        if (!cancelled && !projectLoadFailed) setCloudReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    userId,
    requestedProjectId,
    resumeThemes,
    projectLoadAttempt,
    initialProject,
    initialProjectError,
  ]);

  const applyRemoteProject = useCallback(
    (project: CloudProject) => {
      const viewKey = project.view;
      dirty.current[viewKey] = false;
      if (project.updatedAt) updatedAts.current[viewKey] = project.updatedAt;
      etags.current[viewKey] = project.etag ?? null;
      setData((d) => {
        const next = {
          ...d,
          [viewKey]: {
            csv: project.csv ?? d[viewKey].csv,
            css:
              viewKey === "resume"
                ? resolveResumeThemeCss(
                    resumeThemes,
                    project.themeId,
                    project.css ?? d[viewKey].css,
                  )
                : (project.css ?? d[viewKey].css),
          },
        };
        dataRef.current = next;
        return next;
      });
      if (viewKey === "resume") {
        photoDirty.current = false;
        photoRef.current = project.photo ?? "";
        setPhoto(project.photo ?? "");
      }
    },
    [resumeThemes],
  );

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
        if (!id) {
          const created = await saveProject(
            undefined,
            viewToSave,
            csvToSave,
            cssToSave,
            themeIdToSave,
          );
          id = created.id;
          projectIds.current[viewToSave] = id;
          updatedAt = created.updatedAt;
          if (updatedAt) updatedAts.current[viewToSave] = updatedAt;
        }

        if (!updatedAt) {
          throw new Error("The project version is unavailable. Reload and try again.");
        }
        const photoToPersist =
          viewToSave === "resume" && (photoDirty.current || (isNewProject && photoToSave !== ""))
            ? photoToSave
            : undefined;

        let saved: CloudProject;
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
          if (error instanceof ProjectConflictError && error.updatedAt) {
            conflictSaveRef.current = {
              view: viewToSave,
              csv: csvToSave,
              css: cssToSave,
              themeId: themeIdToSave,
              photo: photoToPersist ?? photoToSave,
              expectedUpdatedAt: error.updatedAt,
            };
            setStatus("conflict");
            setConflictOpen(true);
            throw new Error("The resume changed elsewhere.");
          }
          throw error;
        }

        if (saved.updatedAt) updatedAts.current[viewToSave] = saved.updatedAt;
        if (saved.etag !== undefined) etags.current[viewToSave] = saved.etag;
        const unchanged = (revisions.current[viewToSave] ?? 0) === revision;
        dirty.current[viewToSave] = !unchanged;
        if (photoToPersist !== undefined && photoRef.current === photoToPersist) {
          photoDirty.current = false;
        }
        conflictSaveRef.current = null;
        retryAttemptRef.current = 0;
        retryTimersRef.current.forEach((timer) => window.clearTimeout(timer));
        retryTimersRef.current = [];
        setRetryableFailure(false);
        setStatus(unchanged ? "saved" : "idle");
        return true;
      } catch (error) {
        persist(viewToSave, csvToSave, cssToSave);
        if (viewToSave === "resume") savePhoto(photoToSave);
        console.error("Resume save failed", error);

        if (conflictSaveRef.current || error instanceof ProjectConflictError) {
          setRetryableFailure(false);
          setStatus("conflict");
        } else if (!navigator.onLine) {
          setRetryableFailure(false);
          setStatus("offline");
        } else if (isRetryableSaveFailure(error)) {
          setStatus("failed");
          setRetryableFailure(true);
          scheduleSaveRetry();
        } else {
          setStatus("failed");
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
          : persist(currentView, current.csv, current.css, themeIdRef.current ?? "") &&
            (currentView !== "resume" || savePhoto(photoRef.current));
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
    setCloudReady(false);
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
    dirty.current[view] = true;
    revisions.current[view] = (revisions.current[view] ?? 0) + 1;
    setStatus("idle");
    const next = {
      ...dataRef.current,
      [view]: { ...dataRef.current[view], [field]: value },
    };
    dataRef.current = next;
    setData(next);
  }

  const setCsv = (value: string) => update("csv", value);
  const setCss = (value: string) => update("css", value);
  const onCsvChange = setCsv;
  const onCssChange = setCss;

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
    onCsvChange(preset.csv);
    updateResumeStyle({
      ...resumeStyle,
      accent: preset.accentColor,
      ...PROFESSION_STYLE_SETTINGS[preset.defaultStyle],
    });
    return true;
  }

  useEffect(() => {
    if (
      requestedProfessionApplied.current ||
      !requestedProfession ||
      !loaded ||
      userLoading ||
      requestedProjectId ||
      (userId && !cloudReady)
    ) {
      return;
    }

    requestedProfessionApplied.current = true;
    const preset = PROFESSION_PRESETS.find((item) => item.id === requestedProfession);
    if (!preset) {
      router.replace("/editor", { scroll: false });
      return;
    }

    const next = {
      ...dataRef.current,
      resume: { ...dataRef.current.resume, csv: preset.csv },
    };
    dataRef.current = next;
    setData(next);
    setCandidateIndex(0);
    viewRef.current = "resume";
    setView("resume");
    setStatus("idle");
    updateResumeStyle({
      ...resumeStyle,
      accent: preset.accentColor,
      ...PROFESSION_STYLE_SETTINGS[preset.defaultStyle],
    });
    router.replace("/editor", { scroll: false });
  }, [
    cloudReady,
    loaded,
    requestedProfession,
    requestedProjectId,
    resumeStyle,
    router,
    updateResumeStyle,
    userId,
    userLoading,
  ]);

  function chooseResumeTheme(themeId: string) {
    const selected = resumeThemes.find((item) => item.id === themeId);
    if (selected) setCss(selected.css);
  }

  function chooseResumeMode(mode: ResumeEditorMode) {
    setResumeMode(mode);
    const scope = requestedProjectId ?? projectIds.current.resume ?? "draft";
    setResumeModeError(
      persistResumeMode(scope, mode) ? "" : "Your browser could not save this editor preference.",
    );
  }

  function chooseBuilderSection(section: ResumeBuilderSection) {
    setBuilderSection(section);
    if (resumeMode !== "simple") {
      chooseResumeMode("simple");
    }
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
            ? buildBoardDocument(csv, css, themeId)
            : view === "cards"
              ? buildCardsDocument(csv, css, true, themeId)
              : view === "certificates"
                ? buildCertificatesDocument(csv, css, themeId)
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
    view === "table"
      ? buildDocument(csv, css, false)
      : view === "idcard"
        ? buildIdCardDocument(csv, css)
        : view === "board"
          ? buildBoardDocument(csv, css, themeId, false)
          : view === "cards"
            ? buildCardsDocument(csv, css, false, themeId)
            : view === "certificates"
              ? buildCertificatesDocument(csv, css, themeId, false)
              : buildResumeDocument(
                  resumeCsv,
                  `${resumePreviewCss}\n${RESPONSIVE_RESUME_PREVIEW_CSS}`,
                  photo,
                  resumeLayout,
                  resumeFallbackPhoto,
                );

  const simpleResumeMode = view === "resume" && resumeMode === "simple";
  const guestResumeMode =
    simpleResumeMode &&
    loaded &&
    (forceGuestMode || (guestSession.resolved && !userId && !userLoading));
  const guestHeaderPending =
    (!guestSession.resolved && !guestQueryMode) || Boolean(requestedGuestProjectId && !loaded);
  const guestResumeRole = parsedResume?.data?.profile.title?.trim();
  const guestResumePreset = PROFESSION_PRESETS.find(
    (preset) => preset.title.toLocaleLowerCase() === guestResumeRole?.toLocaleLowerCase(),
  );
  const guestProjectTitle = guestResumeRole
    ? `${guestResumePreset?.label ?? guestResumeRole.toLocaleLowerCase().replace(/\b[a-z]/g, (letter) => letter.toLocaleUpperCase())} Resume`
    : "Software Engineer Resume";
  const simplePreviewPageWidth =
    resumeStyle.paperSize === "A4"
      ? resumeStyle.orientation === "landscape"
        ? 1123
        : 794
      : resumeStyle.orientation === "landscape"
        ? 1056
        : 816;
  const simplePreviewPageHeight =
    resumeStyle.paperSize === "A4"
      ? resumeStyle.orientation === "landscape"
        ? 794
        : 1123
      : resumeStyle.orientation === "landscape"
        ? 816
        : 1056;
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
    () => resumeToHtml(resumeCsv, photo, resumeLayout, resumeFallbackPhoto),
    [resumeCsv, photo, resumeLayout, resumeFallbackPhoto],
  );
  const simplePreviewUpdate = useMemo(
    () => ({
      html: simplePreviewHtml,
      css: resumePreviewCss,
      layout: resumeLayout,
      fitToWidth: true,
      pageWidth: simplePreviewRenderWidth,
      pageHeight: simplePreviewPageHeight,
    }),
    [
      simplePreviewHtml,
      resumeLayout,
      resumePreviewCss,
      simplePreviewRenderWidth,
      simplePreviewPageHeight,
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
    updateWidth();
    return () => observer.disconnect();
  }, [simpleMobilePreview, simpleResumeMode]);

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
    const saved = persist(view, csv, css, themeId ?? "") && (view !== "resume" || savePhoto(photo));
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
        router.push("/sign-in?next=%2Fdashboard&intent=new-project");
        return;
      }
    }

    if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
      router.push("/sign-in?next=%2Fdashboard&intent=new-project");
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
      router.push("/sign-in?next=%2Fdashboard&intent=new-project");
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
        const saved = await saveProject(
          id,
          conflict.view,
          conflict.csv,
          conflict.css,
          conflict.themeId,
          conflict.expectedUpdatedAt,
          conflict.photo,
          true,
        );
        if (saved.updatedAt) updatedAts.current[conflict.view] = saved.updatedAt;
        conflictSaveRef.current = null;
        setStatus("saved");
      } else if (conflictName) {
        const id = requestedProjectId ?? projectIds.current[view];
        if (!id) throw new Error("The project is unavailable.");
        const latest = await getProject(id);
        if (!latest.updatedAt) throw new Error("The latest project version is unavailable.");
        const updated = await renameProject(id, conflictName, latest.updatedAt);
        setProjectName(updated.name);
        setNameDraft(updated.name);
        if (updated.updatedAt) updatedAts.current[view] = updated.updatedAt;
        conflictNameRef.current = null;
        setStatus("saved");
      }
    } catch (error) {
      console.error("Resume conflict resolution failed", error);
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
    return <EditorShellSkeleton immediate />;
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
  return (
    <div
      aria-busy={!loaded || projectPending || (!guestQueryMode ? false : !guestSession.resolved)}
      inert={!loaded || projectPending || (!guestQueryMode ? false : !guestSession.resolved)}
      className={
        simpleResumeMode
          ? "flex min-h-dvh flex-col overflow-x-clip bg-[#f6f6f6]"
          : "flex h-dvh flex-col overflow-hidden bg-[#f6f6f6]"
      }
    >
      <header
        aria-hidden={guestHeaderPending}
        className="sticky top-0 z-40 flex min-h-[58px] shrink-0 items-center bg-[#0D0D0D] px-4 text-white shadow-sm sm:px-8 lg:px-6"
      >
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
                My projects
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
                My projects
                {projectCount !== null && <span className="text-white/55">({projectCount})</span>}
              </Link>
            ) : (
              <Link
                href={guestResumeMode ? "/sign-in?next=%2Fdashboard" : "/dashboard"}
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
                My projects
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

          <input ref={fileInput} type="file" accept={CSV_ACCEPT} hidden onChange={onUpload} />
          <div className="flex w-full min-w-0 flex-wrap items-center justify-start gap-1 overflow-visible sm:justify-end sm:gap-2 lg:w-auto">
            {guestResumeMode && status === "saved" ? (
              <Link
                href={`/sign-in?next=${encodeURIComponent(requestedGuestProjectId || guestResumeMode ? "/dashboard" : requestedProjectId ? `/editor/${encodeURIComponent(requestedProjectId)}` : "/editor")}`}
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
                href={`/sign-in?next=${encodeURIComponent(requestedGuestProjectId || guestResumeMode ? "/dashboard" : requestedProjectId ? `/editor/${encodeURIComponent(requestedProjectId)}` : "/editor")}`}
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
              onClick={() =>
                download(staticDoc(), "text/html;charset=utf-8", `vizify-${view}.html`)
              }
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-[8px] border border-white/15 px-3 text-[13px] font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span aria-hidden="true">▧</span>
              HTML
            </button>
            <Button
              variant="outline"
              className="!h-11 !min-w-[150px] !shrink-0 !justify-center !gap-2 !rounded-[10px] !border-[#e2e2e2] !bg-white !px-5 !text-[14px] !font-semibold !text-[#111111] transition-colors hover:!bg-[#ededed]"
              onClick={() =>
                printHtml(staticDoc(), {
                  fitResumeToPage: view === "resume",
                  fitTableWidth: view === "table",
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
                    href="/sign-in?next=%2Feditor"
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

      {guestResumeMode && guestDraftBannerVisible && (
        <div className="flex min-h-[44px] shrink-0 items-center gap-3 border-b border-[#e2e2e2] bg-[#f6f6f6] px-4 py-2 text-[12px] text-[#545454] sm:px-8 lg:px-6">
          <span className="size-[7px] shrink-0 rounded-full bg-[#31A66A]" aria-hidden="true" />
          <p className="min-w-0 flex-1">
            <span className="font-semibold text-[#000000]">Saved locally</span>
            <span className="text-[#757575]"> · </span>
            Edit and export free. Sign in to keep multiple role-specific versions safe.
          </p>
          <Link
            href={`/sign-in?next=${encodeURIComponent(requestedProjectId ? `/editor/${encodeURIComponent(requestedProjectId)}` : "/editor")}`}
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
          className="resume-fluid-shell mx-auto w-full shrink-0 bg-[#f6f6f6] px-4 pt-6 sm:px-8 lg:px-6"
          aria-label="Resume builder"
        >
          <div className="flex flex-col items-start gap-3">
            <div className="min-w-0">
              <h1 className="font-sans text-[32px] leading-[1.12] tracking-[-0.02em] text-black sm:text-[34px]">
                {activeBuilderContent.title}
              </h1>
              <p className="mt-1 text-[13.5px] text-[#545454] sm:text-[14.5px]">
                {activeBuilderContent.description}
              </p>
            </div>
          </div>
          {simpleResumeMode && (
            <div
              role="group"
              aria-label="Resume editor view"
              className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-[#e2e2e2] bg-[#eeeeee] p-1 min-[900px]:hidden"
            >
              <button
                type="button"
                aria-pressed={!simpleMobilePreview}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-uber-accent ${
                  simpleMobilePreview
                    ? "text-[#545454] hover:text-black"
                    : "bg-white text-black shadow-sm"
                }`}
                onClick={() => setSimpleMobilePreview(false)}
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
                    ? "bg-white text-black shadow-sm"
                    : "text-[#545454] hover:text-black"
                }`}
                onClick={() => setSimpleMobilePreview(true)}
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
          <nav
            aria-label="Resume builder sections"
            role="tablist"
            className="mt-5 flex w-fit max-w-full min-w-0 gap-1 overflow-x-auto rounded-xl border border-[#e2e2e2] bg-[#eeeeee] p-1"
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
                      ? "bg-white font-semibold text-ink shadow-sm"
                      : "font-medium text-ink3 hover:bg-white/70 hover:text-ink"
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
        </section>
      )}

      <main
        className={
          simpleResumeMode
            ? "flex min-h-max flex-1 flex-col gap-3 bg-[#f6f6f6] px-4 pt-4 pb-5 sm:px-8 lg:px-6"
            : "flex min-h-0 flex-1 flex-col gap-[8px] overflow-y-auto p-[8px] lg:flex-row lg:gap-0 lg:overflow-hidden"
        }
      >
        {simpleResumeMode && <span className="sr-only">Simple resume editor</span>}
        <div
          className={
            simpleResumeMode
              ? "simple-resume-layout resume-fluid-shell mx-auto grid min-h-max min-w-0 w-full flex-1 grid-cols-1 items-start gap-4 min-[900px]:gap-6"
              : "flex min-h-0 min-w-0 flex-1 flex-col gap-[8px] overflow-y-auto lg:flex-row lg:gap-0 lg:overflow-hidden"
          }
          data-preview-orientation={simpleResumeMode ? resumeStyle.orientation : undefined}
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
                ? `min-w-0 flex flex-col self-stretch min-[900px]:order-2 ${
                    simpleMobilePreview && resumeStyle.orientation === "portrait"
                      ? "hidden min-[900px]:flex"
                      : simpleMobilePreview && resumeStyle.orientation === "landscape"
                        ? "hidden min-[900px]:flex"
                        : "flex"
                  }`
                : "flex min-h-[480px] w-full shrink-0 flex-col gap-[8px] sm:min-h-[560px] lg:min-h-0 lg:w-(--sidebar-w) lg:flex-none"
            }
          >
            <div
              className={
                simpleResumeMode
                  ? "min-h-max min-w-0 flex flex-1 flex-col"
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
                    onChange={(next) => setCsv(toCsv(next))}
                    onProfessionChange={applyProfession}
                    onManageSections={() => setBuilderSection("sections")}
                    style={resumeStyle}
                    onStyleChange={updateResumeStyle}
                    themeId={theme?.id}
                    onThemeChange={chooseResumeTheme}
                    onResetStyle={resetResumeStyle}
                    customCss={!theme}
                    themes={resumeThemes.map(({ id, name, hint }) => ({ id, name, hint }))}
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
                ((builderSection === "ai" && AI_TAILOR_ENABLED) ||
                  (builderSection === "ats" && ATS_OBSERVER_ENABLED)) ? (
                builderSection === "ai" ? (
                  <AiTailorPanel csv={csv} signedIn={Boolean(userId)} onApply={setCsv} />
                ) : (
                  <AtsObserverPanel
                    csv={csv}
                    style={resumeStyle}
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

                          setCss(nextTheme.css);

                          if (view === "resume" && nextTheme.sample && isResumeSample(csv)) {
                            setCsv(nextTheme.sample);
                          }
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
                ? `min-h-0 min-w-0 flex flex-col self-start overflow-hidden rounded-xl border border-[#e2e2e2] bg-[#f6f6f6] min-[900px]:order-1 ${
                    resumeStyle.orientation === "portrait"
                      ? "h-[calc(100dvh-104px)] min-[900px]:sticky min-[900px]:top-[84px]"
                      : "w-full"
                  } ${simpleMobilePreview ? "flex" : "hidden min-[900px]:flex"}`
                : "flex min-h-[65vh] min-w-px shrink-0 flex-col overflow-clip rounded-[12px] bg-surface lg:min-h-0 lg:flex-1"
            }`}
          >
            <div
              className={`flex shrink-0 border-b border-[#e2e2e2] bg-white ${
                simpleResumeMode
                  ? "min-h-10 flex-col items-stretch justify-center gap-1 px-3 py-1 font-mono text-[11px] text-[#545454] sm:h-10 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-0"
                  : "h-10 items-center justify-between gap-2 bg-[#ffffff] px-4 font-mono text-[12px] text-ink3"
              }`}
            >
              {simpleResumeMode ? (
                <>
                  <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <span className="shrink-0 font-semibold tracking-[0.12em] text-[#545454]">
                      LIVE PREVIEW
                    </span>
                    <span className="truncate text-[#757575]">
                      {resumeStyle.paperSize === "Letter" ? "US Letter" : "A4"}
                    </span>
                    {resumeStyle.columns === "single" && (
                      <>
                        <span aria-hidden="true" className="text-[#a0a0a0]">
                          ·
                        </span>
                        <span className="shrink-0 font-medium text-[#16834d]">ATS-friendly</span>
                      </>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    <button
                      type="button"
                      aria-label="Zoom out"
                      disabled={simplePreviewZoom <= 50}
                      onClick={() => setSimplePreviewZoom((zoom) => Math.max(50, zoom - 10))}
                      className="size-7 rounded text-[#545454] hover:bg-[#f6f6f6] disabled:opacity-40"
                    >
                      -
                    </button>
                    <span className="min-w-10 text-center tabular-nums text-[#545454]">
                      {simplePreviewZoom}%
                    </span>
                    <button
                      type="button"
                      aria-label="Zoom in"
                      disabled={simplePreviewZoom >= 150}
                      onClick={() => setSimplePreviewZoom((zoom) => Math.min(150, zoom + 10))}
                      className="size-7 rounded text-[#545454] hover:bg-[#f6f6f6] disabled:opacity-40"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimplePreviewZoom(100)}
                      className="rounded-md border border-[#e2e2e2] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3d3d3d] hover:bg-[#f6f6f6]"
                    >
                      Actual size
                    </button>
                    <span className="ml-1 inline-flex items-center gap-1.5 text-[#545454]">
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#1f9d55]" />
                      Live
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <span className="font-medium tracking-[0.72px]">PREVIEW</span>
                  <span className="flex items-center gap-[6px]">
                    <Image src={liveDot} alt="" width={6} height={6} />
                    Live
                  </span>
                </>
              )}
            </div>

            <div
              ref={simplePreviewViewportRef}
              className={
                simpleResumeMode
                  ? `viz-scroll flex min-h-0 flex-1 overflow-auto bg-[#f6f6f6] py-4 ${
                      resumeStyle.orientation === "landscape" ? "px-0" : "px-2"
                    }`
                  : "flex min-h-0 flex-1"
              }
            >
              <iframe
                ref={previewFrameRef}
                title="Preview"
                sandbox="allow-scripts"
                scrolling={simpleResumeMode ? "no" : undefined}
                srcDoc={loaded ? (simpleResumeMode ? simplePreviewDocument : doc) : ""}
                onLoad={() => {
                  if (simpleResumeMode) {
                    previewFrameRef.current?.contentWindow?.postMessage(
                      {
                        type: "vizify:resume-preview",
                        ...simplePreviewUpdate,
                      },
                      "*",
                    );
                  }
                }}
                className={
                  simpleResumeMode
                    ? "mx-auto block shrink-0 self-start bg-white shadow-lg"
                    : "min-h-0 flex-1 bg-white"
                }
                style={
                  simpleResumeMode
                    ? {
                        width: `${simplePreviewRenderWidth}px`,
                        height: `${simplePreviewFrameHeight}px`,
                        zoom: simplePreviewScale,
                        transformOrigin: "top center",
                      }
                    : undefined
                }
              />
            </div>
          </section>
        </div>
      </main>
      {!simpleResumeMode && <LegalFooter />}
    </div>
  );
}
