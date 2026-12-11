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
import Button, { buttonClass } from "@/components/Button";
import EditorPane from "@/components/EditorPane";
import ExportMenu from "@/components/ExportMenu";
import { download, printHtml } from "@/lib/export";
import { ChevronDownIcon, SaveIcon, UploadIcon } from "@/components/Icons";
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
import Dashboard from "@/components/Dashboard";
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
import { PROFESSION_PRESETS } from "@/lib/resume/presets";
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
  persist,
  persistResumeMode,
  persistResumeStyle,
  restore,
  restoreResumeMode,
  restoreResumeStyle,
  savePhoto,
  saveSidebar,
  VIEWS,
  type Work,
} from "@/lib/storage";
import {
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
  ({ id }) => (id !== "ai" || AI_TAILOR_ENABLED) && (id !== "ats" || ATS_OBSERVER_ENABLED),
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

export default function Playground({
  themes,
  resumeThemes,
  projectId,
}: {
  themes: Theme[];
  resumeThemes: ThemeOption[];
  projectId?: string;
}) {
  const [view, setView] = useState<View>(DEFAULT_VIEW);
  const defaultResumeTheme =
    resumeThemes.find((theme) => theme.id === DEFAULT_RESUME_THEME_ID) ?? resumeThemes[0];
  const [data, setData] = useState<Work>({
    table: { csv: DEFAULT_CSV, css: themes[0]?.css ?? "" },
    resume: { csv: DEFAULT_RESUME_CSV, css: defaultResumeTheme?.css ?? "" },
    idcard: {
      csv: DEFAULT_ID_CARD_CSV,
      css: ID_CARD_THEMES[0]?.css ?? "",
    },
    board: { csv: BOARD_CSV, css: boardThemeOptions[0]?.css ?? "" },
    cards: { csv: CARDS_CSV, css: cardsThemeOptions[0]?.css ?? "" },
    certificates: { csv: CERTIFICATES_CSV, css: certificatesThemeOptions[0]?.css ?? "" },
  });
  const [photo, setPhoto] = useState("");
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<SaveState>("idle");
  const [retryableFailure, setRetryableFailure] = useState(false);
  const [projectLoadError, setProjectLoadError] = useState("");
  const [projectName, setProjectName] = useState("Untitled project");
  const [nameDraft, setNameDraft] = useState("Untitled project");
  const [renaming, setRenaming] = useState(false);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [dataCollapsed, setDataCollapsed] = useState(false);
  const [cssCollapsed, setCssCollapsed] = useState(false);
  const [resumeMode, setResumeMode] = useState<ResumeEditorMode>(() => restoreResumeMode("draft"));
  const [resumeModeError, setResumeModeError] = useState("");
  const [builderSection, setBuilderSection] = useState<ResumeBuilderSection>("content");
  const [resumeStyle, setResumeStyle] = useState<NormalizedResumeStyleSettings>(() =>
    restoreResumeStyle("draft"),
  );
  const [simpleMobilePreview, setSimpleMobilePreview] = useState(false);
  const [simplePreviewHeight, setSimplePreviewHeight] = useState(() =>
    resumeStyle.paperSize === "A4"
      ? resumeStyle.orientation === "landscape"
        ? 794
        : 1123
      : resumeStyle.orientation === "landscape"
        ? 816
        : 1056,
  );
  const [simplePreviewBounds, setSimplePreviewBounds] = useState({
    width: 0,
    height: 0,
  });
  const [simplePreviewZoom, setSimplePreviewZoom] = useState(100);
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT);
  const [projectManagerOpen, setProjectManagerOpen] = useState(false);
  const previewFrameRef = useRef<HTMLIFrameElement>(null);
  const simplePreviewCanvasRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedProjectId = projectId ?? searchParams.get("p");
  const requestedProfession = searchParams.get("profession");
  const requestedProfessionApplied = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const { user, loading: userLoading } = useUser();
  const userId = user?.id ?? null;
  const userIdRef = useRef(userId);
  useLayoutEffect(() => {
    userIdRef.current = userId;
  }, [userId]);
  const [cloudReady, setCloudReady] = useState(false);
  const projectIds = useRef<Partial<Record<View, string>>>({});
  const dirty = useRef<Partial<Record<View, boolean>>>({});
  const etags = useRef<Partial<Record<View, string | null>>>({});
  const updatedAts = useRef<Partial<Record<View, string>>>({});
  const revisions = useRef<Partial<Record<View, number>>>({});
  const photoDirty = useRef(false);
  const dataRef = useRef(data);
  const photoRef = useRef(photo);
  const viewRef = useRef(view);
  const themeIdRef = useRef<string | null>(null);
  const projectNameRef = useRef(projectName);
  const nameDraftRef = useRef(nameDraft);
  useLayoutEffect(() => {
    projectNameRef.current = projectName;
    nameDraftRef.current = nameDraft;
  }, [projectName, nameDraft]);
  const savePromise = useRef<Promise<boolean> | null>(null);
  const nameSavePromise = useRef<Promise<boolean> | null>(null);
  const flushPendingSaveRef = useRef<() => Promise<boolean>>(async () => false);
  const conflictSaveRef = useRef<ConflictSave | null>(null);
  const conflictNameRef = useRef<string | null>(null);
  const retryTimersRef = useRef<number[]>([]);
  const retryAttemptRef = useRef(0);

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
    const saved = restore();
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
  }, [resumeThemes, themes]);

  // Guests: autosave to localStorage shortly after the user stops typing.
  useEffect(() => {
    if (!loaded || userId || requestedProjectId) return;
    const t = setTimeout(
      () => setStatus(persist(view, csv, css, themeId ?? "") ? "saved" : "idle"),
      AUTOSAVE_MS,
    );

    return () => clearTimeout(t);
  }, [view, csv, css, themeId, loaded, userId, requestedProjectId]);

  // Signed in: load the user's latest project for each view.
  useEffect(() => {
    if (!userId) return;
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
        } else {
          const list = await listProjects();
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
          photoDirty.current = false;
          photoRef.current = resumeProject?.photo ?? "";
          setPhoto(resumeProject?.photo ?? "");
        }
      } catch (error) {
        if (requestedProjectId && !cancelled) {
          projectLoadFailed = true;
          setProjectLoadError(
            error instanceof Error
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
  }, [userId, requestedProjectId, resumeThemes]);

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
      const saved =
        persist(currentView, current.csv, current.css, themeIdRef.current ?? "") &&
        (currentView !== "resume" || savePhoto(photoRef.current));
      if (!saved) {
        setRetryableFailure(false);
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
  }, [cloudReady]);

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
    const pull = async () => {
      const id = projectIds.current[view];
      if (!id || dirty.current[view]) return;
      const revision = revisions.current[view] ?? 0;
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
      } catch {
        // offline or S3 hiccup: try again next time
      }
    };
    window.addEventListener("focus", pull);
    const timer = setInterval(pull, PULL_INTERVAL_MS);
    return () => {
      window.removeEventListener("focus", pull);
      clearInterval(timer);
    };
  }, [userId, cloudReady, view, projectId, applyRemoteProject]);

  function handleSignOut() {
    clearLocal();
    projectIds.current = {};
    dirty.current = {};
    etags.current = {};
    updatedAts.current = {};
    revisions.current = {};
    setProjectManagerOpen(false);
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
      const scope = requestedProjectId ?? projectIds.current.resume ?? "draft";
      setResumeModeError(
        persistResumeStyle(scope, normalized)
          ? ""
          : "Your browser could not save this editor preference.",
      );
    },
    [requestedProjectId],
  );

  function isStarterCsv(value: string) {
    return (
      value.trim() === EMPTY_RESUME_CSV.trim() ||
      isResumeSample(value) ||
      PROFESSION_PRESETS.some((preset) => preset.csv === value)
    );
  }

  function applyProfession(profession: string) {
    const preset = PROFESSION_PRESETS.find((item) => item.id === profession);
    if (!preset) return false;
    if (
      !isStarterCsv(csv) &&
      !window.confirm("This replaces your current resume content. Continue?")
    ) {
      return false;
    }

    setCandidateIndex(0);
    setCsv(preset.csv);
    updateResumeStyle({
      ...resumeStyle,
      accent: preset.accentColor,
      typography:
        preset.defaultStyle === "modern"
          ? "modern-sans"
          : preset.defaultStyle === "editorial"
            ? "editorial-pair"
            : "minimal",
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
      typography:
        preset.defaultStyle === "modern"
          ? "modern-sans"
          : preset.defaultStyle === "editorial"
            ? "editorial-pair"
            : "minimal",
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
      const saved = userId ? true : savePhoto(url);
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
    const saved = userId ? true : savePhoto("");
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
                  resumePreviewCss,
                  photo,
                  resumeLayout,
                  resumeFallbackPhoto,
                );

  const simpleResumeMode = view === "resume" && resumeMode === "simple";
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
  const simplePreviewWidthScale =
    simplePreviewBounds.width > 0
      ? Math.min(1, simplePreviewBounds.width / simplePreviewPageWidth)
      : 1;
  const simplePreviewScale = (simplePreviewWidthScale * simplePreviewZoom) / 100;
  const simplePreviewFitPageZoom =
    simplePreviewBounds.width > 0 && simplePreviewBounds.height > 0
      ? Math.max(
          10,
          Math.min(
            100,
            Math.floor(
              (Math.min(
                simplePreviewWidthScale,
                simplePreviewBounds.height / simplePreviewPageHeight,
              ) /
                simplePreviewWidthScale) *
                100,
            ),
          ),
        )
      : 100;
  const simplePreviewPageCount = Math.max(
    1,
    Math.ceil(simplePreviewHeight / simplePreviewPageHeight),
  );
  const activeBuilderSection = resumeMode === "advanced" ? "advanced" : builderSection;
  const activeBuilderContent = resumeBuilderCopy[activeBuilderSection];
  const simplePreviewDocument = useMemo(() => buildResumePreviewDocument(""), []);
  const simplePreviewHtml = useMemo(
    () => resumeToHtml(resumeCsv, photo, resumeLayout, resumeFallbackPhoto),
    [resumeCsv, photo, resumeLayout, resumeFallbackPhoto],
  );
  const simplePreviewUpdate = useMemo(
    () => ({ html: simplePreviewHtml, css: resumePreviewCss, layout: resumeLayout }),
    [simplePreviewHtml, resumeLayout, resumePreviewCss],
  );

  useEffect(() => {
    if (!simpleResumeMode) return;

    function onPreviewMessage(event: MessageEvent) {
      const frame = previewFrameRef.current;
      const message = event.data as { type?: unknown; height?: unknown } | null;
      if (
        !frame ||
        event.source !== frame.contentWindow ||
        !message ||
        message.type !== "vizify:resume-preview-height" ||
        typeof message.height !== "number" ||
        !Number.isFinite(message.height) ||
        message.height <= 0 ||
        message.height > 10000
      ) {
        return;
      }

      setSimplePreviewHeight(Math.ceil(message.height));
    }

    window.addEventListener("message", onPreviewMessage);
    return () => window.removeEventListener("message", onPreviewMessage);
  }, [simpleResumeMode]);

  useLayoutEffect(() => {
    if (!simpleResumeMode || !loaded) return;
    const canvas = simplePreviewCanvasRef.current;
    if (!canvas) return;

    function updateBounds() {
      const currentCanvas = simplePreviewCanvasRef.current;
      if (!currentCanvas) return;
      const width = Math.max(0, currentCanvas.clientWidth - 32);
      const height = Math.max(160, currentCanvas.clientHeight - 32);
      setSimplePreviewBounds((current) =>
        current.width === width && current.height === height ? current : { width, height },
      );
    }

    updateBounds();
    const observer = new ResizeObserver(updateBounds);
    observer.observe(canvas);
    window.addEventListener("resize", updateBounds);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateBounds);
    };
  }, [loaded, simpleMobilePreview, simpleResumeMode]);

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
      await cloudSave(view, csv, css, themeId ?? null, photoRef.current);
      return;
    }
    const saved = persist(view, csv, css, themeId ?? "") && (view !== "resume" || savePhoto(photo));
    setRetryableFailure(!saved);
    setStatus(saved ? "saved" : "failed");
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

  if (!loaded) {
    return (
      <main className="grid min-h-screen place-items-center text-ink3">Loading workspace…</main>
    );
  }
  if (projectId && userLoading) {
    return <main className="grid min-h-screen place-items-center text-ink3">Loading account…</main>;
  }
  if (projectId && !user) {
    const next = `/editor/${encodeURIComponent(projectId)}`;
    return (
      <main className="grid min-h-screen place-items-center bg-sunken p-[24px]">
        <section className="w-full max-w-[440px] rounded-[16px] border border-line bg-surface p-[32px] text-center shadow-sm">
          <h1 className="text-[24px] font-bold text-ink">Sign in to edit this project</h1>
          <Link
            href={`/sign-in?next=${encodeURIComponent(next)}`}
            className={`${buttonClass("primary")} mt-[24px]`}
          >
            Sign in
          </Link>
        </section>
      </main>
    );
  }
  if (projectId && projectLoadError) {
    return (
      <main className="grid min-h-screen place-items-center bg-sunken p-[24px]">
        <section className="w-full max-w-[520px] rounded-[16px] border border-line bg-surface p-[32px] text-center shadow-sm">
          <h1 className="text-[24px] font-bold text-ink">Could not open this project</h1>
          <p role="alert" className="mt-[12px] text-[14px] text-red-700">
            {projectLoadError}
          </p>
          <Link href="/dashboard" className={`${buttonClass("primary")} mt-[24px]`}>
            Back to My Resumes
          </Link>
        </section>
      </main>
    );
  }
  if (projectId && !cloudReady) {
    return <main className="grid min-h-screen place-items-center text-ink3">Loading resume…</main>;
  }
  if (!requestedProjectId && userLoading) {
    return (
      <main className="grid min-h-screen place-items-center text-ink3">Loading workspace…</main>
    );
  }
  if (!requestedProjectId && userId && !cloudReady) {
    return (
      <main className="grid min-h-screen place-items-center text-ink3">
        Loading your latest resume…
      </main>
    );
  }

  return (
    <div
      className={
        simpleResumeMode
          ? "flex min-h-dvh flex-col bg-[#f1efe7]"
          : "flex h-dvh flex-col overflow-hidden bg-[#f1efe7]"
      }
    >
      <header className="sticky top-0 z-40 flex min-h-[64px] shrink-0 items-center bg-[#172820] px-4 text-white shadow-sm sm:px-8 lg:px-6">
        <div className="mx-auto flex w-full max-w-[1406px] flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Link href="/" aria-label="Vizify home" className="shrink-0 rounded-md">
              <Logo onDark />
            </Link>
            <span aria-hidden="true" className="text-white/45">
              {simpleResumeMode ? "›" : "/"}
            </span>
            {projectId ? (
              <Link
                href="/dashboard"
                onClick={(event) => void leaveEditor(event)}
                className="shrink-0 text-[13px] font-medium text-white/75 hover:text-white"
              >
                My resumes
              </Link>
            ) : userId ? (
              <button
                type="button"
                onClick={() => setProjectManagerOpen(true)}
                className="shrink-0 text-[13px] font-medium text-white/75 hover:text-white"
              >
                My resumes
              </button>
            ) : (
              <Link
                href="/sign-in?next=%2Fdashboard"
                className="shrink-0 text-[13px] font-medium text-white/75 hover:text-white"
              >
                My resumes
              </Link>
            )}
            <span aria-hidden="true" className="text-white/45">
              /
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
                className="min-w-0 max-w-[220px] border-b border-transparent bg-transparent px-1 text-[14px] font-semibold text-white outline-none placeholder:text-white/60 focus:border-white/70"
              />
            ) : (
              <span className="truncate text-[14px] font-semibold">
                {view === "resume" ? parsedResume?.data?.profile.title || "Resume" : view}
              </span>
            )}
            <ViewSwitch value={view} onChange={changeView} />
            {!simpleResumeMode && (
              <SaveStatus
                state={status}
                retryable={retryableFailure}
                savedLabel={projectId ? "✓ Saved" : "✓ Saved locally"}
                dark
                onRetry={() => (status === "conflict" ? setConflictOpen(true) : void retrySave())}
              />
            )}
          </div>

          <input ref={fileInput} type="file" accept={CSV_ACCEPT} hidden onChange={onUpload} />
          <div className="flex w-full shrink-0 items-center justify-end gap-1 overflow-x-auto sm:w-auto sm:gap-2">
            {simpleResumeMode && (
              <SaveStatus
                state={status}
                retryable={retryableFailure}
                savedLabel={projectId ? "✓ Saved" : "✓ Saved locally"}
                dark
                onRetry={() => (status === "conflict" ? setConflictOpen(true) : void retrySave())}
              />
            )}
            {view === "resume" && (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[8px] border border-white/15 px-3 text-[13px] font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
              >
                <span aria-hidden="true">◉</span>
                Preview
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                download(staticDoc(), "text/html;charset=utf-8", `vizify-${view}.html`)
              }
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-[8px] border border-white/15 px-3 text-[13px] font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
            >
              <span aria-hidden="true">▧</span>
              HTML
            </button>
            <Button
              variant="primary"
              className="h-9 shrink-0 rounded-[8px] !bg-[#d8e78f] px-4 text-[13px] !text-[#172820] hover:!bg-[#c8d878]"
              onClick={() =>
                printHtml(staticDoc(), {
                  fitResumeToPage: view === "resume",
                  fitTableWidth: view === "table",
                })
              }
            >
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
                          onClick={() => {
                            const saved = persist(view, csv, css, themeId ?? "");
                            setRetryableFailure(!saved);
                            setStatus(saved ? "saved" : "failed");
                          }}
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
                {user && <AuthButton user={user} onSignOut={handleSignOut} />}
              </>
            )}
          </div>
        </div>
      </header>

      {view === "resume" && resumeModeError && (
        <p role="alert" className="shrink-0 bg-red-50 px-4 py-2 text-[12px] text-red-700">
          {resumeModeError}
        </p>
      )}

      <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} className="relative z-50">
        <DialogPanel className="fixed inset-0 flex flex-col bg-[#f3f4ef]">
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#dfe3da] bg-white px-4">
            <DialogTitle className="text-[14px] font-semibold text-[#183a2d]">
              Resume preview
            </DialogTitle>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              className="rounded-md px-3 py-2 text-[13px] font-medium text-[#183a2d] hover:bg-[#edf1e8]"
            >
              Close preview
            </button>
          </header>
          <iframe
            title="Full-screen resume preview"
            sandbox="allow-scripts"
            srcDoc={staticDoc()}
            className="min-h-0 flex-1 border-0 bg-white"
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
          className="mx-auto w-full max-w-[1406px] shrink-0 bg-[#f1efe7] px-4 pt-6 sm:px-8 lg:px-6"
          aria-label="Resume builder"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-[family-name:var(--font-fraunces)] text-[32px] leading-[1.08] tracking-[-0.02em] text-[#13211A] sm:text-[40px]">
                {activeBuilderContent.title}
              </h1>
              <p className="mt-1 text-[13.5px] text-[#5B6760] sm:text-[14.5px]">
                {activeBuilderContent.description}
              </p>
            </div>
            <Link
              href="/"
              onClick={projectId ? (event) => void leaveEditor(event, "/") : undefined}
              className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-ink3 transition-colors hover:text-ink"
            >
              <span aria-hidden="true">←</span>
              <span className="hidden sm:inline">Back to landing page</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </div>
          <nav
            aria-label="Resume builder sections"
            role="tablist"
            className="mt-6 flex w-fit max-w-full min-w-0 gap-1 overflow-x-auto rounded-xl border border-[#e2e0d6] bg-[#eeede5] p-1"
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
                  className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg px-3 text-[13px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#284c3e] sm:px-4 sm:text-[13.5px] ${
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
            ? "flex min-h-max flex-1 flex-col gap-3 bg-[#f1efe7] px-4 pt-4 pb-5 sm:px-8 lg:px-6"
            : "flex min-h-0 flex-1 flex-col gap-[8px] overflow-y-auto p-[8px] lg:flex-row lg:gap-0 lg:overflow-hidden"
        }
      >
        {simpleResumeMode && <span className="sr-only">Simple resume editor</span>}
        <div
          className={
            simpleResumeMode
              ? "simple-resume-layout mx-auto grid min-h-max min-w-0 w-full max-w-[1406px] flex-1 grid-cols-1 items-start gap-4 min-[900px]:gap-6"
              : "flex min-h-0 min-w-0 flex-1 flex-col gap-[8px] overflow-y-auto lg:flex-row lg:gap-0 lg:overflow-hidden"
          }
        >
          {simpleResumeMode && (
            <div
              role="group"
              aria-label="Resume editor view"
              className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-white p-1 min-[900px]:hidden"
            >
              <button
                type="button"
                aria-pressed={!simpleMobilePreview}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  simpleMobilePreview ? "text-ink3" : "bg-[#284c3e] text-white"
                }`}
                onClick={() => setSimpleMobilePreview(false)}
              >
                Edit details
              </button>
              <button
                type="button"
                aria-pressed={simpleMobilePreview}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  simpleMobilePreview ? "bg-[#284c3e] text-white" : "text-ink3"
                }`}
                onClick={() => setSimpleMobilePreview(true)}
              >
                Live preview
              </button>
            </div>
          )}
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
                ? `min-w-0 flex flex-col self-stretch min-[900px]:order-2 ${simpleMobilePreview ? "hidden min-[900px]:flex" : "flex"}`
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
                  <section className="m-4 rounded-xl border border-[#e1e6dc] bg-white p-5">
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
                ? `h-[calc(100dvh-104px)] min-h-0 min-w-0 flex flex-col self-start overflow-hidden rounded-xl border border-[#e1e6dc] bg-[#edf1e8] min-[900px]:sticky min-[900px]:top-[84px] min-[900px]:order-1 ${simpleMobilePreview ? "flex" : "hidden min-[900px]:flex"}`
                : "flex min-h-[65vh] min-w-px shrink-0 flex-col overflow-clip rounded-[12px] bg-surface lg:min-h-0 lg:flex-1"
            }`}
          >
            <div
              className={`flex shrink-0 items-center justify-between gap-2 border-b border-[#e5e2d9] bg-white px-4 ${
                simpleResumeMode
                  ? "h-10 font-mono text-[11px] text-[#526056]"
                  : "h-[40px] bg-[#faf9f5] font-mono text-[12px] text-ink3"
              }`}
            >
              {simpleResumeMode ? (
                <>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0 font-semibold tracking-[0.12em] text-[#425148]">
                      LIVE PREVIEW
                    </span>
                    <span className="truncate text-[#778078]">
                      {resumeStyle.paperSize === "Letter" ? "US Letter" : "A4"} ·{" "}
                      {simplePreviewPageCount} {simplePreviewPageCount === 1 ? "page" : "pages"}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Zoom out"
                      disabled={simplePreviewZoom <= 50}
                      onClick={() => setSimplePreviewZoom((zoom) => Math.max(50, zoom - 10))}
                      className="size-7 rounded text-[#59665e] hover:bg-[#f1f3ef] disabled:opacity-40"
                    >
                      -
                    </button>
                    <span className="min-w-10 text-center tabular-nums text-[#526056]">
                      {simplePreviewZoom}%
                    </span>
                    <button
                      type="button"
                      aria-label="Zoom in"
                      disabled={simplePreviewZoom >= 150}
                      onClick={() => setSimplePreviewZoom((zoom) => Math.min(150, zoom + 10))}
                      className="size-7 rounded text-[#59665e] hover:bg-[#f1f3ef] disabled:opacity-40"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimplePreviewZoom(simplePreviewFitPageZoom)}
                      className="rounded-md border border-[#e1e5df] bg-white px-2.5 py-1 text-[11px] font-medium text-[#36443b] hover:bg-[#f6f7f4]"
                    >
                      Fit page
                    </button>
                    <span className="ml-1 inline-flex items-center gap-1.5 text-[#526056]">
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
              ref={simplePreviewCanvasRef}
              className={
                simpleResumeMode
                  ? "viz-scroll flex min-h-0 flex-1 justify-center overflow-auto bg-[#edf1e8] p-4"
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
                        html: simplePreviewHtml,
                        css: resumePreviewCss,
                        layout: resumeLayout,
                      },
                      "*",
                    );
                  }
                }}
                className={
                  simpleResumeMode
                    ? "mx-auto block min-w-0 self-start bg-white shadow-lg"
                    : "min-h-0 flex-1 bg-white"
                }
                style={
                  simpleResumeMode
                    ? {
                        width: `${simplePreviewPageWidth}px`,
                        height: `${simplePreviewHeight}px`,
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
      {projectManagerOpen && (
        <Dashboard
          mode="panel"
          defaultResumeCsv={DEFAULT_RESUME_CSV}
          defaultResumeCss={
            resumeThemes.find((resumeTheme) => resumeTheme.id === "resume-classic")?.css ??
            resumeThemes[0]?.css ??
            ""
          }
          defaultResumeThemeId={
            resumeThemes.find((resumeTheme) => resumeTheme.id === "resume-classic")?.id ??
            resumeThemes[0]?.id ??
            null
          }
          onClose={() => setProjectManagerOpen(false)}
          onOpenProject={(id) => {
            setProjectManagerOpen(false);
            router.push(`/editor/${encodeURIComponent(id)}`);
          }}
        />
      )}
      {!simpleResumeMode && <LegalFooter />}
    </div>
  );
}
