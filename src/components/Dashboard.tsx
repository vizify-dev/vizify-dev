"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import type { User } from "@supabase/supabase-js";
import AuthButton from "@/components/AuthButton";
import Button from "@/components/Button";
import Logo from "@/components/Logo";
import { useUser } from "@/app/hooks/useUser";
import {
  ApiError,
  deleteProject,
  duplicateProject,
  getProject,
  listProjectsWithQuota,
  renameProject,
  saveProject,
  type CloudProject,
} from "@/lib/cloud";
import type { View } from "@/components/ViewSwitch";
import {
  clearGuestProjects,
  restore,
  clearLocal,
  createGuestProject,
  listGuestProjects,
  saveGuestProject,
  GUEST_PROJECT_LIMIT,
  VIEWS as STORAGE_VIEWS,
  type GuestProject,
} from "@/lib/storage";
import { PROFESSION_PRESETS, type ProfessionPresetId } from "@/lib/resume/presets";
import { buildResumeDocument } from "@/lib/resume";
import { parseResume } from "@/lib/resume/form";
import {
  copyOriginalResumePdf,
  saveOriginalResumeDocument,
  saveOriginalResumeDocumentWhenReady,
} from "@/lib/resume/original-pdf-storage";
import { importResumeFile } from "@/lib/resume/import-file";
import { buildResumePdfFilename, download, printHtml } from "@/lib/export";
import { buildProjectExportDocument, getProjectExportFilename } from "@/lib/project-export";
import { guestProjectLimitSignInHref } from "@/lib/guest-project-limit";
import ResumePdfSuccessPrompt, {
  useFirstResumePdfPrompt,
} from "@/components/ResumePdfSuccessPrompt";
import SampleDataNotice from "@/components/simple-resume/SampleDataNotice";
import { getResumeSampleSections } from "@/lib/resume/sample-data";

type Props = {
  defaultResumeCss: string;
  defaultResumeThemeId: string | null;
  mode?: "page" | "panel";
  onClose?: () => void;
  onOpenProject?: (id: string) => void;
  openNewProjectOnLoad?: boolean;
  openGuestProjectId?: string | null;
  activeProjectId?: string;
  initialUser?: User;
  initialProjects?: CloudProject[];
  initialLoadError?: string;
};

type SortOrder = "updated" | "name";
type ProjectFilter = "all" | "master" | "tailored";
type CreationMode = "master" | "tailored";
type StartingStructure = ProfessionPresetId | "blank";
const BLANK_RESUME_CSV = "section,title,subtitle,date,details\n";
const guestProjectSaveCache = new Map<
  string,
  { promise: Promise<CloudProject>; expiresAt: number | null }
>();

function saveGuestProjectToCloudOnce(userId: string, guestProject: GuestProject) {
  const key = `${userId}:${guestProject.id}:${guestProject.updatedAt}`;
  const cached = guestProjectSaveCache.get(key);
  if (cached && (cached.expiresAt === null || cached.expiresAt > Date.now())) {
    return cached.promise;
  }

  const promise = saveProject(
    undefined,
    "resume",
    guestProject.csv,
    guestProject.css,
    guestProject.themeId,
    undefined,
    guestProject.photo || undefined,
    false,
    guestProject.name,
  );
  guestProjectSaveCache.set(key, { promise, expiresAt: null });
  void promise.then(
    () => {
      guestProjectSaveCache.set(key, { promise, expiresAt: Date.now() + 30_000 });
    },
    () => {
      guestProjectSaveCache.set(key, { promise, expiresAt: Date.now() + 2_000 });
    },
  );
  return promise;
}

const viewNames: Record<View, string> = {
  table: "Table",
  resume: "Resume",
  idcard: "ID Card",
  board: "Jira Board",
  cards: "ID Cards",
  certificates: "Certificates",
};

function formatUpdatedAt(updatedAt?: string) {
  if (!updatedAt) return "Recently updated";
  const timestamp = Date.parse(updatedAt);
  if (!Number.isFinite(timestamp)) return "Recently updated";
  const minutes = Math.max(1, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 60) return `Updated ${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Updated ${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Updated ${days}d ago`;
  return `Updated ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(timestamp)}`;
}

function getProjectDisplayName(project: CloudProject) {
  if (project.name && !/^untitled(?: project)?$/i.test(project.name.trim())) {
    return project.name;
  }

  if (project.csv) {
    try {
      const resume = parseResume(project.csv);
      const job = resume.jobs[0];
      if (job?.role && job?.company) {
        const role = job.role.replace(/\b(senior|junior)\s+/i, "").trim();
        const company = job.company.split("|")[0]?.trim();
        if (role && company) return `${role} – ${company}`;
      }
    } catch {
      // Keep the project name fallback for malformed legacy CSV.
    }
  }

  return "Software Engineer Resume";
}

function ResumeProjectThumbnail({
  csv,
  css,
  defaultCss,
}: {
  csv?: string;
  css?: string;
  defaultCss: string;
}) {
  const fallbackCsv = PROFESSION_PRESETS[0]?.csv ?? "";
  const srcDoc = useMemo(
    () =>
      buildResumeDocument(csv || fallbackCsv, css || defaultCss).replace(
        "</head>",
        "<style>html,body{margin:0!important;padding:0!important;overflow:hidden!important;background:#ecebe3!important}body{min-height:0!important}.resume{margin:0 auto!important;background:#fff!important;box-shadow:none!important}</style></head>",
      ),
    [csv, css, defaultCss, fallbackCsv],
  );

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f6f6f6]">
      <iframe
        title="Resume project preview"
        sandbox=""
        scrolling="no"
        srcDoc={srcDoc}
        className="absolute left-1/2 top-[10px] h-[872px] w-[794px] border-0 origin-top"
        style={{ transform: "translateX(-50%) scale(0.25)" }}
      />
    </div>
  );
}

export default function Dashboard({
  defaultResumeCss,
  defaultResumeThemeId,
  mode = "page",
  onClose,
  onOpenProject,
  openNewProjectOnLoad = false,
  openGuestProjectId,
  activeProjectId,
  initialUser,
  initialProjects,
  initialLoadError = "",
}: Props) {
  const router = useRouter();
  const { user, loading: userLoading } = useUser(initialUser);
  const resumePdfPrompt = useFirstResumePdfPrompt(Boolean(user));
  const [resumePdfThemeId, setResumePdfThemeId] = useState<string | null>(defaultResumeThemeId);
  const [projects, setProjects] = useState<CloudProject[]>(initialProjects ?? []);
  const [loading, setLoading] = useState(initialProjects === undefined);
  const [loadError, setLoadError] = useState(initialLoadError);
  const [actionError, setActionError] = useState("");
  const [sampleExportBlock, setSampleExportBlock] = useState<{
    projectId: string;
    sections: string[];
  } | null>(null);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("updated");
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>("all");
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CloudProject | null>(null);
  const [creationMode, setCreationMode] = useState<CreationMode>("master");
  const [startingStructure, setStartingStructure] = useState<StartingStructure>("engineer");
  const [newProjectName, setNewProjectName] = useState("Software Engineer Resume");
  const [uploadStage, setUploadStage] = useState("");
  const [targetCompany, setTargetCompany] = useState("");
  const [sourceProjectId, setSourceProjectId] = useState("");
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editProjectName, setEditProjectName] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [migratingDraft, setMigratingDraft] = useState(false);
  const [migrationNotice, setMigrationNotice] = useState("");
  const [guestProjects, setGuestProjects] = useState<GuestProject[]>([]);
  const newProjectRequestHandled = useRef(false);
  const recentlyMigratedProjectIds = useRef(new Set<string>());
  const projectLoadRequest = useRef<{
    key: string;
    promise: ReturnType<typeof listProjectsWithQuota>;
  } | null>(null);
  const newProjectFileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!openNewProjectOnLoad || !user || userLoading || newProjectRequestHandled.current) return;
    newProjectRequestHandled.current = true;
    setNewProjectOpen(true);
  }, [openNewProjectOnLoad, user, userLoading]);

  useEffect(() => {
    if (userLoading || user) return;
    const timer = window.setTimeout(() => {
      let localProjects = listGuestProjects();
      if (localProjects.length === 0) {
        const saved = restore();
        const starter = PROFESSION_PRESETS[0];
        const created = createGuestProject({
          name: "Software Engineer Resume",
          csv: saved.work.resume?.csv ?? starter?.csv ?? "",
          css: saved.work.resume?.css ?? defaultResumeCss,
          themeId: saved.work.resume?.themeId ?? defaultResumeThemeId,
          photo: saved.photo,
        });
        if (created) localProjects = [created];
      }
      setGuestProjects(localProjects);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [defaultResumeCss, defaultResumeThemeId, user, userLoading]);

  useEffect(() => {
    if (userLoading || !user) return;
    let active = true;

    const requestKey = `${user.id}:${refreshKey}`;
    if (projectLoadRequest.current?.key !== requestKey) {
      projectLoadRequest.current = { key: requestKey, promise: listProjectsWithQuota() };
    }
    const request = projectLoadRequest.current.promise;

    request
      .then(({ projects: result, projectLimit }) => {
        if (active) {
          setProjects((current) => {
            const resultIds = new Set(result.map((project) => project.id));
            const locallyCreated = current.filter(
              (project) =>
                !resultIds.has(project.id) && recentlyMigratedProjectIds.current.has(project.id),
            );
            for (const id of resultIds) recentlyMigratedProjectIds.current.delete(id);
            return [...result, ...locallyCreated];
          });
          setLoadError("");

          void Promise.all(
            result
              .filter((project) => project.view === "resume")
              .map(async (project) => {
                try {
                  return { id: project.id, project: await getProject(project.id), missing: false };
                } catch (error) {
                  return {
                    id: project.id,
                    project,
                    missing: error instanceof ApiError && error.status === 404,
                  };
                }
              }),
          ).then((detailedProjects) => {
            if (!active) return;
            const detailsById = new Map(
              detailedProjects
                .filter(({ missing }) => !missing)
                .map(({ project }) => [project.id, project]),
            );
            const missingIds = new Set(
              detailedProjects.filter(({ missing }) => missing).map(({ id }) => id),
            );
            setProjects((current) =>
              current
                .filter((project) => !missingIds.has(project.id))
                .map((project) => detailsById.get(project.id) ?? project),
            );
          });

          const saved = restore();
          const localGuestProjects = listGuestProjects();
          const existingViews = new Set(result.map((project) => project.view));
          const draftViews = STORAGE_VIEWS.filter(
            (view) =>
              !(view === "resume" && localGuestProjects.length > 0) &&
              Boolean(saved.work[view]) &&
              (saved.work[view]?.csv !== null || saved.work[view]?.css !== null),
          );

          // Guest projects that already have a cloudId pointing to an existing
          // cloud project don't need migrating — skip them so they don't consume
          // quota slots or trigger a spurious "limit reached" notice.
          const existingCloudIds = new Set(result.map((p) => p.id));
          const unmigrated = localGuestProjects.filter(
            (gp) => !gp.cloudId || !existingCloudIds.has(gp.cloudId),
          );

          if (draftViews.length > 0 || unmigrated.length > 0 || openGuestProjectId) {
            setMigratingDraft(true);
            void (async () => {
              const created: CloudProject[] = [];
              const migratedProjectIds = new Map<string, string>();
              for (const guestProject of localGuestProjects) {
                if (guestProject.cloudId && existingCloudIds.has(guestProject.cloudId)) {
                  migratedProjectIds.set(guestProject.id, guestProject.cloudId);
                }
              }
              let migrationFailed = false;
              let quotaReached = projectLimit !== null && result.length >= projectLimit;
              let remainingSlots =
                projectLimit === null ? Infinity : Math.max(0, projectLimit - result.length);
              const showQuotaNotice = () => {
                migrationFailed = true;
                quotaReached = true;
                if (active) {
                  setMigrationNotice(
                    `Your workspace has reached its ${projectLimit}-project limit. Delete a project to migrate the remaining guest drafts.`,
                  );
                }
              };
              for (const guestProject of unmigrated) {
                if (guestProject.cloudId && existingCloudIds.has(guestProject.cloudId)) {
                  migratedProjectIds.set(guestProject.id, guestProject.cloudId);
                  try {
                    await copyOriginalResumePdf(guestProject.id, guestProject.cloudId);
                  } catch (error) {
                    migrationFailed = true;
                    if (active) {
                      setMigrationNotice(
                        error instanceof Error
                          ? `Your resume is in the workspace, but its original PDF could not be linked: ${error.message}`
                          : "Your resume is in the workspace, but its original PDF could not be linked.",
                      );
                    }
                  }
                  continue;
                }
                if (quotaReached || remainingSlots <= 0) {
                  showQuotaNotice();
                  break;
                }
                try {
                  const project = await saveGuestProjectToCloudOnce(user.id, guestProject);
                  created.push(project);
                  recentlyMigratedProjectIds.current.add(project.id);
                  migratedProjectIds.set(guestProject.id, project.id);
                  remainingSlots -= 1;
                  try {
                    await copyOriginalResumePdf(guestProject.id, project.id);
                  } catch (error) {
                    migrationFailed = true;
                    if (active) {
                      setMigrationNotice(
                        error instanceof Error
                          ? `Your resume was saved, but its original PDF could not be linked: ${error.message}`
                          : "Your resume was saved, but its original PDF could not be linked.",
                      );
                    }
                  }
                  if (!saveGuestProject({ ...guestProject, cloudId: project.id })) {
                    migrationFailed = true;
                    setMigrationNotice(
                      "Your guest project was saved, but this browser could not record the sync state. Sign in again before trying to migrate it.",
                    );
                  }
                } catch (error) {
                  migrationFailed = true;
                  if (
                    error instanceof ApiError &&
                    error.status === 403 &&
                    error.message === "Project limit reached"
                  ) {
                    showQuotaNotice();
                  } else if (active) {
                    setMigrationNotice(
                      error instanceof Error
                        ? `Could not migrate your guest project: ${error.message}`
                        : "Could not migrate your guest project.",
                    );
                  }
                  if (quotaReached) break;
                }
              }
              for (const view of draftViews) {
                if (existingViews.has(view)) continue;
                const draft = saved.work[view];
                if (!draft?.csv && !draft?.css) continue;
                if (quotaReached || remainingSlots <= 0) {
                  showQuotaNotice();
                  break;
                }
                try {
                  const project = await saveProject(
                    undefined,
                    view,
                    draft.csv ?? "",
                    draft.css ?? "",
                    draft.themeId,
                    undefined,
                    view === "resume" ? saved.photo : undefined,
                  );
                  created.push(project);
                  remainingSlots -= 1;
                  existingViews.add(view);
                } catch (error) {
                  migrationFailed = true;
                  if (
                    error instanceof ApiError &&
                    error.status === 403 &&
                    error.message === "Project limit reached"
                  ) {
                    showQuotaNotice();
                  } else if (active) {
                    setMigrationNotice(
                      error instanceof Error
                        ? `Could not migrate your guest draft: ${error.message}`
                        : "Could not migrate your guest draft.",
                    );
                  }
                  if (quotaReached) break;
                }
              }
              if (active) {
                if (created.length > 0) {
                  setProjects((current) => {
                    const ids = new Set(current.map((project) => project.id));
                    return [...created.filter((project) => !ids.has(project.id)), ...current];
                  });
                  if (!migrationFailed) {
                    setMigrationNotice(
                      localGuestProjects.length > 0
                        ? `${created.length} guest project${created.length === 1 ? "" : "s"} saved to your workspace.`
                        : `${created.length} guest draft${created.length === 1 ? " was" : "s were"} saved to your workspace.`,
                    );
                  }
                }
                if (!migrationFailed) {
                  clearLocal();
                  clearGuestProjects();
                }
                const targetProjectId = openGuestProjectId
                  ? migratedProjectIds.get(openGuestProjectId)
                  : undefined;
                if (targetProjectId) {
                  router.replace(`/editor/${encodeURIComponent(targetProjectId)}`);
                }
                setMigratingDraft(false);
              }
            })();
          }
        }
      })
      .catch((error: unknown) => {
        if (active)
          setLoadError(error instanceof Error ? error.message : "Could not load projects.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [openGuestProjectId, router, user, userLoading, refreshKey]);

  const masterProjects = projects.filter((project) => /master/i.test(project.name));
  const tailoredProjects = projects.filter((project) => !/master/i.test(project.name));
  const visibleProjects = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return projects
      .filter((project) => {
        if (projectFilter === "master") return /master/i.test(project.name);
        if (projectFilter === "tailored") return !/master/i.test(project.name);
        return true;
      })
      .filter(
        (project) =>
          !term ||
          project.name.toLocaleLowerCase().includes(term) ||
          viewNames[project.view].toLocaleLowerCase().includes(term),
      )
      .sort((a, b) =>
        sortOrder === "name"
          ? a.name.localeCompare(b.name)
          : Date.parse(b.updatedAt ?? "") - Date.parse(a.updatedAt ?? ""),
      );
  }, [projects, projectFilter, search, sortOrder]);
  const visibleGuestProjects = guestProjects.filter((project) => {
    const term = search.trim().toLocaleLowerCase();
    const matchesFilter =
      projectFilter === "all" ||
      (projectFilter === "master" ? /master/i.test(project.name) : !/master/i.test(project.name));
    return matchesFilter && (!term || project.name.toLocaleLowerCase().includes(term));
  });
  const accountName =
    (typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
    (typeof user?.user_metadata?.name === "string" && user.user_metadata.name) ||
    user?.email?.split("@")[0] ||
    "Workspace";
  const activeResumeProject = projects.find((project) => project.view === "resume");
  const resumeProjects = projects.filter((project) => project.view === "resume");
  const activeResumeHref = activeResumeProject
    ? `/editor/${encodeURIComponent(activeResumeProject.id)}`
    : "/editor";

  function withPanel(content: React.ReactNode) {
    const sampleNotice = sampleExportBlock ? (
      <SampleDataNotice
        sections={sampleExportBlock.sections}
        editHref={`/editor/${encodeURIComponent(sampleExportBlock.projectId)}`}
      />
    ) : null;
    if (mode !== "panel")
      return (
        <>
          {sampleNotice}
          {content}
        </>
      );
    return (
      <Dialog open onClose={() => onClose?.()} className="relative z-50">
        <div className="fixed inset-0 bg-black/45 backdrop-blur-[2px]" aria-hidden="true" />
        <div className="fixed inset-0 flex justify-start">
          <DialogPanel className="h-full w-full max-w-[400px] overflow-y-auto bg-[#f6f6f6] shadow-2xl">
            <DialogTitle className="sr-only">Project manager</DialogTitle>
            {sampleNotice}
            {content}
          </DialogPanel>
        </div>
      </Dialog>
    );
  }

  function openNewProject(mode: CreationMode = "master", preset?: ProfessionPresetId) {
    if (!user) {
      onClose?.();
      let localProjects = listGuestProjects();
      if (localProjects.length === 0) {
        const saved = restore();
        const starter = PROFESSION_PRESETS[0];
        const initial = createGuestProject({
          name: "Software Engineer Resume",
          csv: saved.work.resume?.csv ?? starter?.csv ?? "",
          css: saved.work.resume?.css ?? defaultResumeCss,
          themeId: saved.work.resume?.themeId ?? defaultResumeThemeId,
          photo: saved.photo,
        });
        if (initial) localProjects = [initial];
      }
      if (localProjects.length >= GUEST_PROJECT_LIMIT) {
        router.push(guestProjectLimitSignInHref("/dashboard"));
        return;
      }

      const source = localProjects[0];
      const selectedPreset = preset
        ? PROFESSION_PRESETS.find((item) => item.id === preset)
        : undefined;
      const created = createGuestProject({
        name: selectedPreset?.label
          ? `${selectedPreset.label} Resume`
          : `Copy of ${source?.name ?? "Resume Draft"}`.slice(0, 100),
        csv: selectedPreset?.csv ?? source?.csv ?? "",
        css: defaultResumeCss || source?.css || "",
        themeId: defaultResumeThemeId ?? source?.themeId ?? null,
        photo: selectedPreset ? "" : (source?.photo ?? ""),
      });
      if (!created) {
        if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
          router.push(guestProjectLimitSignInHref("/dashboard"));
          return;
        }
        setActionError("Your project could not be saved in this browser. Please try again.");
        return;
      }
      setGuestProjects(listGuestProjects());
      router.push(`/editor?guest=1&guestProject=${encodeURIComponent(created.id)}`);
      return;
    }

    const resumeProjects = projects.filter((project) => project.view === "resume");
    setCreationMode(mode);
    setStartingStructure(preset ?? "engineer");
    setNewProjectName(
      mode === "tailored"
        ? "Tailored Resume Copy"
        : `${PROFESSION_PRESETS.find((item) => item.id === (preset ?? "engineer"))?.label ?? "Software Engineer"} Resume`,
    );
    setTargetCompany("");
    setSourceProjectId(resumeProjects[0]?.id ?? "");
    setActionError("");
    setNewProjectOpen(true);
  }

  async function createProject() {
    setBusy(true);
    setActionError("");
    try {
      let project: CloudProject;
      if (creationMode === "tailored") {
        if (!sourceProjectId) {
          setActionError("Create a master resume before making a tailored copy.");
          return;
        }
        const name = targetCompany.trim()
          ? `${newProjectName.trim()} — ${targetCompany.trim()}`
          : newProjectName.trim();
        if (name.length > 100) {
          setActionError("Project names must be 100 characters or fewer.");
          return;
        }
        project = await duplicateProject(sourceProjectId, name);
      } else {
        const preset = PROFESSION_PRESETS.find((item) => item.id === startingStructure);
        project = await saveProject(
          undefined,
          "resume",
          preset?.csv ?? BLANK_RESUME_CSV,
          defaultResumeCss,
          defaultResumeThemeId,
          undefined,
          undefined,
          false,
          newProjectName.trim(),
        );
      }
      setProjects((current) => [project, ...current]);
      setNewProjectOpen(false);
      openProject(project);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not create the project.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadResumeToNewProject(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;

    setBusy(true);
    setActionError("");
    setUploadStage("Preparing upload…");
    try {
      const imported = await importResumeFile(file, { onProgress: setUploadStage });
      const projectName = newProjectName.trim() || file.name.replace(/\.[^.]+$/, "");
      const project = await saveProject(
        undefined,
        "resume",
        imported.csv,
        "",
        imported.themeId,
        undefined,
        undefined,
        false,
        projectName.slice(0, 100),
      );

      try {
        if (imported.originalDocument) {
          const original = imported.originalDocument;
          await saveOriginalResumeDocument(
            project.id,
            original.sourceFile,
            original.previewFile,
            original.document,
            original.sourceFile.name,
            imported.csv,
          );
        } else if (imported.originalPdf) {
          await saveOriginalResumeDocument(
            project.id,
            imported.originalPdf,
            imported.originalPdf,
            null,
            imported.originalPdf.name,
            imported.csv,
          );
        }
        saveOriginalResumeDocumentWhenReady(
          project.id,
          file.name,
          imported.csv,
          imported.originalDocumentReady,
        );
      } catch (error) {
        console.warn("Could not save the uploaded original resume locally", error);
      }

      setProjects((current) => [project, ...current]);
      setNewProjectOpen(false);
      openProject(project);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not upload this resume.");
    } finally {
      setBusy(false);
      setUploadStage("");
    }
  }

  function openProject(project: CloudProject) {
    if (onOpenProject) onOpenProject(project.id);
    else router.push(`/editor/${encodeURIComponent(project.id)}`);
  }

  function startRename(project: CloudProject) {
    setActionError("");
    setEditProjectName(project.name);
    setEditingProjectId(project.id);
  }

  function cancelRename() {
    setEditingProjectId(null);
    setEditProjectName("");
  }

  function handleProjectActionError(project: CloudProject, error: unknown, fallback: string) {
    if (error instanceof ApiError && error.status === 404) {
      setProjects((current) => current.filter((item) => item.id !== project.id));
      if (editingProjectId === project.id) cancelRename();
      setDeleteTarget((current) => (current?.id === project.id ? null : current));
      setActionError("That project is no longer available. It was removed from your list.");
      return;
    }
    setActionError(error instanceof Error ? error.message : fallback);
  }

  async function rename(project: CloudProject) {
    const name = editProjectName.trim();
    if (!name) {
      setActionError("Project names cannot be empty.");
      return;
    }
    if (name === project.name) {
      cancelRename();
      return;
    }
    if (name.length > 100) {
      setActionError("Project names must be 100 characters or fewer.");
      return;
    }

    setBusy(true);
    setActionError("");
    try {
      const updated = await renameProject(project.id, name, project.updatedAt);
      setProjects((current) =>
        current.map((item) =>
          item.id === project.id
            ? { ...item, name: updated.name, updatedAt: updated.updatedAt }
            : item,
        ),
      );
      cancelRename();
    } catch (error) {
      handleProjectActionError(project, error, "Could not rename project.");
    } finally {
      setBusy(false);
    }
  }

  async function duplicate(project: CloudProject) {
    setBusy(true);
    setActionError("");
    try {
      const copy = await duplicateProject(project.id);
      setProjects((current) => [copy, ...current]);
    } catch (error) {
      handleProjectActionError(project, error, "Could not duplicate project.");
    } finally {
      setBusy(false);
    }
  }

  async function exportHtml(project: CloudProject) {
    setBusy(true);
    setActionError("");
    try {
      const detailedProject = await getProject(project.id);
      const sampleSections = getResumeSampleSections(detailedProject.csv ?? "");
      if (sampleSections.length) {
        setSampleExportBlock({ projectId: project.id, sections: sampleSections });
        return;
      }
      const html = buildProjectExportDocument(detailedProject, defaultResumeCss);
      download(html, "text/html;charset=utf-8", getProjectExportFilename(detailedProject));
    } catch (error) {
      handleProjectActionError(project, error, "Could not export project.");
    } finally {
      setBusy(false);
    }
  }

  async function printProject(project: CloudProject) {
    setBusy(true);
    setActionError("");
    try {
      const detailedProject = await getProject(project.id);
      const sampleSections = getResumeSampleSections(detailedProject.csv ?? "");
      if (sampleSections.length) {
        setSampleExportBlock({ projectId: project.id, sections: sampleSections });
        return;
      }
      const resumePdfFilename =
        detailedProject.view === "resume"
          ? (() => {
              const profile = parseResume(detailedProject.csv ?? "").profile;
              return buildResumePdfFilename(profile.name, profile.title);
            })()
          : undefined;
      if (detailedProject.view === "resume")
        setResumePdfThemeId(detailedProject.themeId ?? defaultResumeThemeId);
      printHtml(buildProjectExportDocument(detailedProject, defaultResumeCss), {
        fitResumeToPage: detailedProject.view === "resume",
        filename: resumePdfFilename,
        onAfterPrint:
          detailedProject.view === "resume" ? resumePdfPrompt.afterPrintClosed : undefined,
      });
    } catch (error) {
      handleProjectActionError(project, error, "Could not open the print dialog.");
    } finally {
      setBusy(false);
    }
  }

  function remove(project: CloudProject) {
    setActionError("");
    setDeleteTarget(project);
  }

  async function confirmRemove() {
    if (!deleteTarget) return;
    const project = deleteTarget;
    setBusy(true);
    setActionError("");
    try {
      await deleteProject(project.id);
      setProjects((current) => current.filter((item) => item.id !== project.id));
      setDeleteTarget(null);
    } catch (error) {
      handleProjectActionError(project, error, "Could not delete project.");
    } finally {
      setBusy(false);
    }
  }

  if (userLoading) {
    return withPanel(
      <main
        aria-busy="true"
        className={`${mode === "panel" ? "min-h-full" : "min-h-screen"} bg-[#ffffff] text-[#000000]`}
      >
        <header className="flex min-h-[64px] items-center justify-between border-b border-white/10 bg-[#000000] px-[20px] sm:px-[40px]">
          <Logo onDark />
          {mode === "panel" ? (
            <Button
              variant="ghost"
              className="!text-white hover:!bg-white/10"
              aria-label="Close project manager"
              onClick={onClose}
            >
              Close
            </Button>
          ) : (
            <div className="h-9 w-28 viz-skeleton rounded-lg bg-white/10" aria-hidden="true" />
          )}
        </header>
        <section className="mx-auto max-w-[1200px] px-[20px] py-[40px] sm:px-[40px] sm:py-[44px]">
          <div className="h-3 w-32 viz-skeleton rounded bg-[#e2e2e2]" aria-hidden="true" />
          <div
            className="mt-5 h-10 w-full max-w-64 viz-skeleton rounded bg-[#e2e2e2]"
            aria-hidden="true"
          />
          <div
            className="mt-3 h-4 max-w-[620px] viz-skeleton rounded bg-[#e2e2e2]"
            aria-hidden="true"
          />
          <div className="mt-10 grid gap-[16px] sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-[240px] viz-skeleton rounded-[12px] border border-[#e2e2e2]"
                aria-hidden="true"
              />
            ))}
          </div>
        </section>
      </main>,
    );
  }

  if (!user) {
    return withPanel(
      <main
        className={`${mode === "panel" ? "min-h-full" : "min-h-screen"} bg-[#ffffff] text-[#000000]`}
      >
        <header className="flex min-h-[64px] items-center justify-between gap-[20px] border-b border-white/10 bg-[#000000] px-[20px] text-white sm:px-[40px]">
          <Link href="/" aria-label="Vizify home" className="shrink-0">
            <Logo onDark />
          </Link>
          {mode === "page" && (
            <nav
              aria-label="Workspace"
              className="hidden h-[64px] items-center gap-[28px] text-[13px] sm:flex"
            >
              <Link
                href="/dashboard"
                aria-current="page"
                className="flex h-full items-center border-b-2 border-[#276ef1] font-semibold text-white"
              >
                My Resumes
              </Link>
              <Link href="/editor" className="text-white/70 transition-colors hover:text-white">
                Resume Studio
              </Link>
              <Link href="/" className="text-white/70 transition-colors hover:text-white">
                Overview
              </Link>
            </nav>
          )}
          {mode === "panel" ? (
            <Button
              variant="ghost"
              className="!text-white hover:!bg-white/10"
              aria-label="Close project manager"
              onClick={onClose}
            >
              Close
            </Button>
          ) : (
            <div className="flex items-center gap-[12px]">
              <button
                type="button"
                onClick={() => openNewProject()}
                className="hidden h-[38px] cursor-pointer items-center gap-[8px] rounded-[9px] bg-black px-[16px] text-[13px] font-semibold text-white transition-colors hover:bg-[#292929] sm:inline-flex"
              >
                <span aria-hidden="true">＋</span> New project
              </button>
              <span className="hidden text-[13px] font-medium text-white sm:inline">Guest</span>
            </div>
          )}
        </header>
        <section className="mx-auto max-w-[1200px] px-[20px] py-[40px] sm:px-[40px] sm:py-[44px]">
          <p className="font-mono text-[12px] text-[#545454]">
            <span className="font-sans font-medium text-[#276ef1]">Workspace</span>
            <span className="mx-[8px]">·</span>
            Local
            <span className="mx-[8px]">·</span>
            {guestProjects.length} / {GUEST_PROJECT_LIMIT} guest{" "}
            {guestProjects.length === 1 ? "project" : "projects"} on this device
          </p>
          <div className="mt-[10px] flex flex-col justify-between gap-[18px] border-b border-[#e2e2e2] pb-[28px] sm:flex-row sm:items-end">
            <div>
              <h1 className="font-sans text-[34px] font-medium tracking-[-0.035em] text-[#000000] sm:text-[40px]">
                My Resumes
              </h1>
              <p className="mt-[8px] max-w-[620px] text-[15px] leading-6 text-[#545454]">
                Keep a clean master resume, duplicate it for every role you apply to, and switch
                between versions without overwriting your base story.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-[10px]">
              <button
                type="button"
                onClick={() => openNewProject("tailored")}
                className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-[8px] rounded-[10px] border border-[#e2e2e2] bg-white px-[16px] text-[13px] font-semibold text-[#000000] transition-colors hover:bg-[#f6f6f6]"
              >
                <span aria-hidden="true">✣</span> Tailor for a job
              </button>
              <button
                type="button"
                onClick={() => openNewProject()}
                className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-[8px] rounded-[10px] bg-[#000000] px-[16px] text-[13px] font-semibold text-white transition-colors hover:bg-[#292929]"
              >
                <span aria-hidden="true">＋</span> New project
              </button>
            </div>
          </div>

          <section
            className="border-b border-[#e2e2e2] py-[28px]"
            aria-labelledby="guest-quick-start-title"
          >
            <div className="mb-[14px] flex flex-wrap items-baseline justify-between gap-[8px]">
              <h2 id="guest-quick-start-title" className="text-[14px] font-semibold text-[#000000]">
                Quick-start from a role template
              </h2>
              <p className="text-[12px] text-[#757575]">
                Pre-ordered sections &amp; ATS-safe formatting
              </p>
            </div>
            <div className="grid gap-[10px] sm:grid-cols-2 lg:grid-cols-3">
              {PROFESSION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => openNewProject("master", preset.id)}
                  className="group flex min-h-[84px] cursor-pointer items-start justify-between rounded-[13px] border border-[#e2e2e2] bg-white px-[16px] py-[13px] transition-colors duration-200 hover:border-[#000000]"
                >
                  <span>
                    <span
                      className="mb-[10px] block size-[10px] rounded-full"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                    <span className="block text-[14px] font-semibold text-[#000000]">
                      {preset.label}
                    </span>
                    <span className="mt-[3px] block text-[12px] text-[#757575]">
                      {preset.tagline}
                    </span>
                  </span>
                  <span
                    className="text-[18px] leading-none text-[#757575] transition-colors group-hover:text-[#000000]"
                    aria-hidden="true"
                  >
                    ＋
                  </span>
                </button>
              ))}
            </div>
          </section>

          <div className="mt-[24px] flex flex-col justify-between gap-[12px] lg:flex-row lg:items-center">
            <div
              className="flex w-fit items-center gap-[4px] rounded-[10px] border border-[#e2e2e2] bg-[#eeeeee] p-[4px]"
              aria-label="Filter projects"
            >
              {(
                [
                  ["all", "All", guestProjects.length],
                  [
                    "master",
                    "Master",
                    guestProjects.filter((project) => /master/i.test(project.name)).length,
                  ],
                  [
                    "tailored",
                    "Tailored",
                    guestProjects.filter((project) => !/master/i.test(project.name)).length,
                  ],
                ] as const
              ).map(([filter, label, count]) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={projectFilter === filter}
                  onClick={() => setProjectFilter(filter)}
                  className={`cursor-pointer rounded-[8px] px-[12px] py-[8px] text-[13px] transition-colors ${projectFilter === filter ? "bg-white font-semibold text-[#000000] shadow-sm" : "text-[#545454] hover:bg-white/70 hover:text-[#000000]"}`}
                >
                  {label} <span className="ml-[3px] text-[11px] text-[#757575]">{count}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-[10px] sm:flex-row">
              <label className="flex h-[42px] flex-1 items-center rounded-[8px] border border-[#e2e2e2] bg-white px-[12px] transition-colors focus-within:border-[#276ef1] focus-within:ring-2 focus-within:ring-[#276ef1]/20">
                <span className="sr-only">Search projects</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search projects or roles..."
                  className="w-full bg-transparent text-[14px] text-[#000000] outline-none placeholder:text-[#757575]"
                />
              </label>
              <label className="flex h-[42px] items-center gap-[8px] rounded-[8px] border border-[#e2e2e2] bg-white px-[12px] text-[13px] text-[#757575] transition-colors hover:border-[#000000]">
                Sort
                <select
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value as SortOrder)}
                  className="cursor-pointer bg-transparent font-semibold text-ink outline-none"
                >
                  <option value="updated">Recently updated</option>
                  <option value="name">Name</option>
                </select>
              </label>
            </div>
          </div>

          {visibleGuestProjects.length > 0 ? (
            <div className="mt-[20px] grid gap-[20px] sm:grid-cols-2 lg:grid-cols-3">
              {visibleGuestProjects.map((project) => (
                <article
                  key={project.id}
                  className="group overflow-hidden rounded-[12px] border border-[#e2e2e2] bg-white transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#cbcbcb] hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.14)] active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <div className="relative flex h-[228px] items-start justify-center overflow-hidden bg-[#f6f6f6]">
                    <ResumeProjectThumbnail
                      csv={project.csv}
                      css={project.css}
                      defaultCss={defaultResumeCss}
                    />
                    <Link
                      href={`/editor?guest=1&guestProject=${encodeURIComponent(project.id)}`}
                      aria-label={`Open ${project.name} in studio`}
                      className="absolute inset-0"
                    />
                    <div className="absolute inset-x-0 bottom-[12px] z-10 flex justify-center opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                      <Link
                        href={`/editor?guest=1&guestProject=${encodeURIComponent(project.id)}`}
                        className="inline-flex h-[38px] items-center gap-[7px] rounded-[9px] bg-[#000000] px-[14px] text-[13px] font-semibold text-white shadow-md hover:bg-[#292929]"
                      >
                        Open studio <span aria-hidden="true">↗</span>
                      </Link>
                    </div>
                  </div>
                  <div className="px-[16px] pt-[14px]">
                    <h2 className="truncate text-[16px] font-semibold text-ink">{project.name}</h2>
                    <p className="mt-[5px] truncate text-[12px] text-[#545454]">
                      Resume · Saved on this device
                    </p>
                  </div>
                  <div className="mt-[12px] flex items-center justify-between border-t border-[#f6f6f6] px-[16px] py-[9px]">
                    <Link
                      href={`/editor?guest=1&guestProject=${encodeURIComponent(project.id)}`}
                      className="text-[13px] font-semibold text-[#276ef1] hover:underline"
                    >
                      Open project
                    </Link>
                    <span className="text-[11px] text-[#757575]">Local draft</span>
                  </div>
                </article>
              ))}
              <button
                type="button"
                onClick={() => openNewProject()}
                className="grid min-h-[360px] cursor-pointer place-items-center rounded-[16px] border border-dashed border-[#cbcbcb] bg-white/40 text-center transition-colors duration-200 hover:border-[#000000] hover:bg-white"
              >
                <span>
                  <span className="mx-auto grid size-[44px] place-items-center rounded-[14px] bg-[#eeeeee] text-[24px] text-[#000000]">
                    +
                  </span>
                  <span className="mt-[12px] block text-[14px] font-semibold text-[#000000]">
                    Create new project
                  </span>
                  <span className="mt-[4px] block text-[12px] text-[#757575]">
                    Start from a profession preset or clone an existing resume.
                  </span>
                </span>
              </button>
            </div>
          ) : (
            <div className="mt-[32px] rounded-[12px] border border-[#e2e2e2] bg-white px-[24px] py-[56px] text-center">
              <h2 className="text-[20px] font-bold text-ink">No projects match your search</h2>
              <p className="mt-[8px] text-[14px] text-ink3">
                Try another search or choose a different filter.
              </p>
            </div>
          )}
        </section>
      </main>,
    );
  }

  if (mode === "panel") {
    const resumeProjects = projects.filter((project) => project.view === "resume");

    return withPanel(
      <main className="flex min-h-full flex-col bg-[#f6f6f6] text-[#000000]">
        <header className="flex h-[60px] shrink-0 items-center justify-between bg-black px-[24px] text-white">
          <Link href="/" aria-label="Vizify home" className="shrink-0">
            <Logo onDark />
          </Link>
          <button
            type="button"
            aria-label="Close quick switch drawer"
            onClick={onClose}
            className="grid size-[32px] cursor-pointer place-items-center rounded-full text-[24px] leading-none text-white/80 hover:bg-white/10 hover:text-white"
          >
            ×
          </button>
        </header>

        <section className="flex-1 px-[18px] pt-[24px] pb-[18px]">
          <div className="mb-[16px] flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[23px] font-medium tracking-[-0.03em]">My Resumes</h2>
              <p className="mt-[3px] text-[12px] text-[#757575]">
                {resumeProjects.length} saved in your workspace
              </p>
            </div>
            <Link
              href="/dashboard?newProject=1"
              onClick={onClose}
              className="inline-flex h-[36px] shrink-0 items-center gap-[7px] rounded-[9px] bg-black px-[14px] text-[13px] font-semibold text-white hover:bg-[#292929]"
            >
              <span aria-hidden="true">＋</span> New
            </Link>
          </div>

          {loading && initialProjects === undefined ? (
            <div className="space-y-[10px]" aria-label="Loading resumes">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-[76px] viz-skeleton rounded-[12px] border border-[#e2e2e2]"
                  aria-hidden="true"
                />
              ))}
            </div>
          ) : loadError && initialProjects === undefined ? (
            <div className="rounded-[12px] border border-[#e2e2e2] bg-white p-4">
              <p role="alert" className="text-[13px] text-red-700">
                {loadError}
              </p>
              <Button
                className="mt-3"
                onClick={() => {
                  setLoading(true);
                  setRefreshKey((key) => key + 1);
                }}
              >
                Try again
              </Button>
            </div>
          ) : (
            <div className="space-y-[10px]">
              {loadError && (
                <p role="alert" className="text-[12px] text-red-700">
                  Could not load resumes: {loadError}
                </p>
              )}
              {resumeProjects.map((project) => {
                const profession =
                  PROFESSION_PRESETS.find((preset) =>
                    project.name
                      .toLocaleLowerCase()
                      .includes(preset.shortLabel.toLocaleLowerCase()),
                  )?.shortLabel ?? "Resume";
                const updated = formatUpdatedAt(project.updatedAt).replace(/^Updated /, "");

                return (
                  <article
                    key={project.id}
                    className={`flex min-h-[76px] items-center gap-[8px] rounded-[12px] border bg-white px-[12px] py-[10px] ${
                      project.id === activeProjectId ? "border-black" : "border-[#e2e2e2]"
                    }`}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      className="size-[14px] shrink-0 text-[#545454]"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      aria-hidden="true"
                    >
                      <path d="M3 1.75h6l4 4v8.5H3z" />
                      <path d="M9 1.75v4h4M5.5 9h5m-5 2.5h5" />
                    </svg>
                    <div className="min-w-0 flex-1">
                      {editingProjectId === project.id ? (
                        <input
                          autoFocus
                          aria-label="Project name"
                          maxLength={100}
                          value={editProjectName}
                          onChange={(event) => setEditProjectName(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              void rename(project);
                            } else if (event.key === "Escape") {
                              cancelRename();
                            }
                          }}
                          className="h-[28px] w-full rounded border border-[#276ef1] bg-white px-2 text-[13px] font-semibold outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => openProject(project)}
                          disabled={busy}
                          className="block max-w-full cursor-pointer truncate text-left text-[13px] font-semibold text-[#000000] hover:underline disabled:opacity-50"
                        >
                          {getProjectDisplayName(project)}
                        </button>
                      )}
                      <p className="mt-[3px] truncate text-[11px] text-[#757575]">
                        {accountName} <span className="mx-[3px]">·</span> {profession}
                        <span className="mx-[3px]">·</span>{" "}
                        <span suppressHydrationWarning>{updated}</span>
                      </p>
                    </div>
                    {editingProjectId === project.id ? (
                      <button
                        type="button"
                        aria-label="Save project name"
                        onClick={() => void rename(project)}
                        disabled={busy}
                        className="grid size-[28px] shrink-0 cursor-pointer place-items-center rounded text-[#545454] hover:bg-[#f6f6f6] disabled:opacity-50"
                      >
                        ✓
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          aria-label={`Rename ${project.name}`}
                          onClick={() => startRename(project)}
                          disabled={busy}
                          className="grid size-[26px] shrink-0 cursor-pointer place-items-center rounded text-[#545454] hover:bg-[#f6f6f6] disabled:opacity-50"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="size-[15px]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            aria-hidden="true"
                          >
                            <path d="m12.8 3.2 4 4M3 17l3.7-.8L17 5.9 14.1 3 3.8 13.3 3 17Z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          aria-label={`Duplicate ${project.name}`}
                          onClick={() => void duplicate(project)}
                          disabled={busy}
                          className="grid size-[26px] shrink-0 cursor-pointer place-items-center rounded text-[#545454] hover:bg-[#f6f6f6] disabled:opacity-50"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="size-[15px]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            aria-hidden="true"
                          >
                            <rect x="7" y="6" width="10" height="11" rx="1.5" />
                            <path d="M13 6V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v8A1.5 1.5 0 0 0 4.5 14H7" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${project.name}`}
                          onClick={() => void remove(project)}
                          disabled={busy}
                          className="grid size-[26px] shrink-0 cursor-pointer place-items-center rounded text-[#545454] hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="size-[15px]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            aria-hidden="true"
                          >
                            <path d="M4.5 6h11M8 6V4h4v2m2.5 0-.6 10H6.1L5.5 6M8.5 9v4m3-4v4" />
                          </svg>
                        </button>
                      </>
                    )}
                  </article>
                );
              })}
              {resumeProjects.length === 0 && (
                <p className="rounded-[12px] border border-[#e2e2e2] bg-white p-4 text-[13px] text-[#757575]">
                  No resumes yet.
                </p>
              )}
              {actionError && (
                <p role="alert" className="text-[12px] text-red-700">
                  {actionError}
                </p>
              )}
            </div>
          )}
        </section>

        <footer className="mt-auto border-t border-[#e2e2e2] p-[18px]">
          <Link
            href="/"
            onClick={onClose}
            className="flex h-[44px] items-center justify-center gap-[8px] rounded-[9px] border border-[#e2e2e2] bg-white text-[13px] font-medium text-[#000000] hover:bg-[#f6f6f6]"
          >
            <span aria-hidden="true">←</span> Back to Vizify overview
          </Link>
        </footer>
      </main>,
    );
  }

  return withPanel(
    <main className="min-h-screen bg-[#ffffff] text-[#000000]">
      <header className="flex min-h-[64px] items-center justify-between gap-[20px] border-b border-[#d8e4df] bg-white/90 px-[20px] text-[#10202b] backdrop-blur-md sm:px-[40px]">
        <Link href="/" aria-label="Vizify home" className="shrink-0">
          <Logo />
        </Link>
        <nav
          aria-label="Workspace"
          className="hidden h-[64px] items-center gap-[28px] text-[13px] sm:flex"
        >
          <Link
            href="/dashboard"
            aria-current="page"
            className="flex h-full items-center border-b-2 border-[#286273] font-semibold text-[#10202b]"
          >
            My Resumes
          </Link>
          <Link href="/editor" className="text-[#607789] transition-colors hover:text-[#10202b]">
            Resume Studio
          </Link>
          <Link href="/" className="text-[#607789] transition-colors hover:text-[#10202b]">
            Overview
          </Link>
        </nav>
        <div className="flex items-center gap-[12px]">
          <button
            type="button"
            onClick={() => openNewProject()}
            disabled={busy}
            className="hidden h-[38px] cursor-pointer items-center gap-[8px] rounded-full bg-[#286273] px-[16px] text-[13px] font-semibold text-white transition-colors hover:bg-[#1f5361] disabled:opacity-60 sm:inline-flex"
          >
            <span aria-hidden="true">＋</span> New resume
          </button>
          <AuthButton
            user={user}
            activeResumeHref={activeResumeHref}
            onSignOut={() => router.refresh()}
            appearance="light"
          />
        </div>
      </header>

      <section className="min-h-[calc(100vh-64px)] bg-[radial-gradient(ellipse_at_top,_#e0eee9_0%,_#eff5f2_48%,_#eff5f2_100%)] px-5 py-9 text-[#10202b] sm:px-8 sm:py-10">
        <div className="mx-auto max-w-[925px]">
          {(migratingDraft || migrationNotice) && (
            <div
              role={migrationNotice ? "status" : undefined}
              className="mb-5 rounded-xl border border-[#cbded6] bg-white/80 px-4 py-3 text-[13px] text-[#526077]"
            >
              {migratingDraft ? "Saving your guest draft to this workspace…" : migrationNotice}
            </div>
          )}
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-[36px] font-semibold leading-tight tracking-[-0.045em] text-[#10202b] sm:text-[40px]">
                My Resumes
              </h1>
              <p className="mt-1.5 text-[14px] text-[#607789]">
                {resumeProjects.length} {resumeProjects.length === 1 ? "resume" : "resumes"} in your
                workspace
                {user?.email ? ` · ${user.email}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  activeResumeProject ? openProject(activeResumeProject) : router.push("/editor")
                }
                disabled={busy}
                className="inline-flex h-[38px] items-center rounded-full border border-[#bdd1c9] bg-white/90 px-4 text-[13px] font-medium text-[#10202b] transition hover:bg-white disabled:opacity-60"
              >
                Open your draft
              </button>
              <button
                type="button"
                onClick={() => openNewProject()}
                disabled={busy}
                className="inline-flex h-[38px] items-center gap-2 rounded-full bg-[#286273] px-4 text-[13px] font-semibold text-white transition hover:bg-[#1f5361] disabled:opacity-60"
              >
                <span aria-hidden="true" className="text-[16px] leading-none">
                  +
                </span>{" "}
                New resume
              </button>
            </div>
          </div>

          {actionError && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700"
            >
              {actionError}
            </p>
          )}

          {loading && initialProjects === undefined ? (
            <div
              className="mt-6 h-[102px] animate-pulse rounded-2xl border border-[#d1e0da] bg-white/70"
              aria-label="Loading resumes"
            />
          ) : loadError ? (
            <div className="mt-6 rounded-2xl border border-[#d1e0da] bg-white/80 p-5">
              <p role="alert" className="text-[13px] text-red-700">
                {loadError}
              </p>
              <Button
                className="mt-3"
                onClick={() => {
                  setLoading(true);
                  setRefreshKey((key) => key + 1);
                }}
              >
                Try again
              </Button>
            </div>
          ) : resumeProjects.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#d1e0da] bg-white/65 px-6 py-8 text-[14px] text-[#607789]">
              No resumes yet. Choose{" "}
              <span className="font-semibold text-[#10202b]">New resume</span> to get started.
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {resumeProjects.map((project, index) => {
                let role = "Resume";
                try {
                  role = parseResume(project.csv ?? "").profile.title || "Resume";
                } catch {
                  // Keep a neutral label for older or malformed resume data.
                }
                return (
                  <article
                    key={project.id}
                    className="flex min-h-[102px] flex-col justify-between gap-4 rounded-2xl border border-[#d1e0da] bg-white/65 px-5 py-4 sm:flex-row sm:items-center sm:px-6"
                  >
                    <div className="min-w-0">
                      {editingProjectId === project.id ? (
                        <input
                          autoFocus
                          aria-label="Resume name"
                          maxLength={100}
                          value={editProjectName}
                          onChange={(event) => setEditProjectName(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              void rename(project);
                            } else if (event.key === "Escape") cancelRename();
                          }}
                          className="h-8 w-full max-w-[360px] rounded-lg border border-[#276ef1] bg-white px-2.5 text-[15px] font-semibold outline-none"
                        />
                      ) : (
                        <h2 className="truncate text-[16px] font-semibold text-[#10202b]">
                          {getProjectDisplayName(project)}
                          {index === 0 && (
                            <span className="ml-2 text-[12px] font-medium text-[#286273]">
                              Current draft
                            </span>
                          )}
                        </h2>
                      )}
                      <p className="mt-1.5 text-[13px] text-[#607789]">
                        {project.name.toLocaleLowerCase().includes("master")
                          ? "Base draft"
                          : "Resume"}
                        <span className="mx-2">·</span>
                        {role}
                        <span className="mx-2">·</span>
                        <span suppressHydrationWarning>{formatUpdatedAt(project.updatedAt)}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => openProject(project)}
                        disabled={busy}
                        className="inline-flex h-8 items-center rounded-full bg-[#0d1c26] px-4 text-[13px] font-semibold text-white hover:bg-[#203544] disabled:opacity-60"
                      >
                        Open
                      </button>
                      {editingProjectId === project.id ? (
                        <>
                          <button
                            type="button"
                            aria-label="Save resume name"
                            onClick={() => void rename(project)}
                            className="grid size-8 place-items-center rounded-full border border-[#d1e0da] bg-white text-[#286273] hover:bg-[#f7faf8]"
                          >
                            ✓
                          </button>
                          <button
                            type="button"
                            aria-label="Cancel resume rename"
                            onClick={cancelRename}
                            className="grid size-8 place-items-center rounded-full border border-[#d1e0da] bg-white text-[#607789] hover:bg-[#f7faf8]"
                          >
                            ×
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            aria-label={`Rename ${project.name}`}
                            title="Rename"
                            onClick={() => startRename(project)}
                            disabled={busy}
                            className="grid size-8 place-items-center rounded-full border border-[#d1e0da] bg-white text-[#426377] hover:bg-[#f7faf8] disabled:opacity-60"
                          >
                            <svg
                              viewBox="0 0 20 20"
                              className="size-4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              aria-hidden="true"
                            >
                              <path d="m12.8 3.2 4 4M3 17l3.7-.8L17 5.9 14.1 3 3.8 13.3 3 17Z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            aria-label={`Duplicate ${project.name}`}
                            title="Duplicate"
                            onClick={() => void duplicate(project)}
                            disabled={busy}
                            className="grid size-8 place-items-center rounded-full border border-[#d1e0da] bg-white text-[#426377] hover:bg-[#f7faf8] disabled:opacity-60"
                          >
                            <svg
                              viewBox="0 0 20 20"
                              className="size-4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              aria-hidden="true"
                            >
                              <rect x="7" y="6" width="10" height="11" rx="1.5" />
                              <path d="M13 6V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v8A1.5 1.5 0 0 0 4.5 14H7" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            aria-label={`Print ${project.name}`}
                            title="Print"
                            onClick={() => void printProject(project)}
                            disabled={busy}
                            className="grid size-8 place-items-center rounded-full border border-[#d1e0da] bg-white text-[#426377] hover:bg-[#f7faf8] disabled:opacity-60"
                          >
                            <svg
                              viewBox="0 0 20 20"
                              className="size-4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              aria-hidden="true"
                            >
                              <path d="M6 6V2.8h8V6M5 14H3.5A1.5 1.5 0 0 1 2 12.5v-4A1.5 1.5 0 0 1 3.5 7h13A1.5 1.5 0 0 1 18 8.5v4a1.5 1.5 0 0 1-1.5 1.5H15" />
                              <path d="M5 11h10v6H5zM15 9.5h.01" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${project.name}`}
                            title="Delete"
                            onClick={() => void remove(project)}
                            disabled={busy}
                            className="grid size-8 place-items-center rounded-full border border-[#d1e0da] bg-white text-red-600 hover:bg-red-50 disabled:opacity-60"
                          >
                            <svg
                              viewBox="0 0 20 20"
                              className="size-4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              aria-hidden="true"
                            >
                              <path d="M4.5 6h11M8 6V4h4v2m2.5 0-.6 10H6.1L5.5 6M8.5 9v4m3-4v4" />
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {String(mode) === "panel" && (
        <section>
          {(migratingDraft || migrationNotice) && (
            <div
              role={migrationNotice ? "status" : undefined}
              className="mb-[24px] rounded-[10px] border border-[#e2e2e2] bg-white px-[16px] py-[12px] text-[13px] text-[#545454]"
            >
              {migratingDraft ? "Saving your guest draft to this workspace…" : migrationNotice}
            </div>
          )}
          <p className="font-mono text-[12px] text-[#545454]">
            <span className="font-sans font-medium text-[#276ef1]">Workspace</span>
            <span className="mx-[8px]">·</span>
            {user?.email ?? accountName}
            <span className="mx-[8px]">·</span>
            {projects.length} {projects.length === 1 ? "project" : "projects"} synced
          </p>
          <div className="mt-[10px] flex flex-col justify-between gap-[18px] border-b border-[#e2e2e2] pb-[28px] sm:flex-row sm:items-end">
            <div>
              <h1 className="font-sans text-[34px] font-medium tracking-[-0.035em] text-[#000000] sm:text-[40px]">
                My Resumes
              </h1>
              <p className="mt-[8px] max-w-[620px] text-[15px] leading-6 text-[#545454]">
                Keep a clean master resume, duplicate it for every role you apply to, and switch
                between versions without overwriting your base story.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-[10px]">
              <button
                type="button"
                onClick={() => openNewProject("tailored")}
                className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-[8px] rounded-[10px] border border-[#e2e2e2] bg-white px-[16px] text-[13px] font-semibold text-[#000000] transition-colors hover:bg-[#f6f6f6]"
              >
                <span aria-hidden="true">✣</span> Tailor for a job
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => openNewProject()}
                className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-[8px] rounded-[10px] bg-[#000000] px-[16px] text-[13px] font-semibold text-white transition-colors hover:bg-[#292929] disabled:opacity-60"
              >
                <span aria-hidden="true">＋</span> New project
              </button>
            </div>
          </div>

          <section
            className="border-b border-[#e2e2e2] py-[28px]"
            aria-labelledby="quick-start-title"
          >
            <div className="mb-[14px] flex flex-wrap items-baseline justify-between gap-[8px]">
              <h2 id="quick-start-title" className="text-[14px] font-semibold text-[#000000]">
                Quick-start from a role template
              </h2>
              <p className="text-[12px] text-[#757575]">
                Pre-ordered sections &amp; ATS-safe formatting
              </p>
            </div>
            <div className="grid gap-[10px] sm:grid-cols-2 lg:grid-cols-3">
              {PROFESSION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => openNewProject("master", preset.id)}
                  className="group flex min-h-[84px] cursor-pointer items-start justify-between rounded-[13px] border border-[#e2e2e2] bg-white px-[16px] py-[13px] transition-colors duration-200 hover:border-[#000000]"
                >
                  <span>
                    <span
                      className="mb-[10px] block size-[10px] rounded-full"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                    <span className="block text-[14px] font-semibold text-[#000000]">
                      {preset.label}
                    </span>
                    <span className="mt-[3px] block text-[12px] text-[#757575]">
                      {preset.tagline}
                    </span>
                  </span>
                  <span
                    className="text-[18px] leading-none text-[#757575] transition-colors group-hover:text-[#000000]"
                    aria-hidden="true"
                  >
                    ＋
                  </span>
                </button>
              ))}
            </div>
          </section>

          {actionError && (
            <p
              role="alert"
              className="mt-[20px] rounded-[8px] border border-red-200 bg-red-50 px-[14px] py-[10px] text-[14px] text-red-700"
            >
              {actionError}
            </p>
          )}

          <div className="mt-[24px] flex flex-col justify-between gap-[12px] lg:flex-row lg:items-center">
            <div
              className="flex w-fit items-center gap-[4px] rounded-[10px] border border-[#e2e2e2] bg-[#eeeeee] p-[4px]"
              aria-label="Filter projects"
            >
              {(
                [
                  ["all", "All", projects.length],
                  ["master", "Master", masterProjects.length],
                  ["tailored", "Tailored", tailoredProjects.length],
                ] as const
              ).map(([filter, label, count]) => (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={projectFilter === filter}
                  onClick={() => setProjectFilter(filter)}
                  className={`cursor-pointer rounded-[8px] px-[12px] py-[8px] text-[13px] transition-colors ${projectFilter === filter ? "bg-white font-semibold text-[#000000] shadow-sm" : "text-[#545454] hover:bg-white/70 hover:text-[#000000]"}`}
                >
                  {label} <span className="ml-[3px] text-[11px] text-[#757575]">{count}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-[10px] sm:flex-row">
              <label className="flex h-[42px] flex-1 items-center rounded-[8px] border border-[#e2e2e2] bg-white px-[12px] transition-colors focus-within:border-[#276ef1] focus-within:ring-2 focus-within:ring-[#276ef1]/20">
                <span className="sr-only">Search projects</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search projects or roles..."
                  className="w-full bg-transparent text-[14px] text-[#000000] outline-none placeholder:text-[#757575]"
                />
              </label>
              <label className="flex h-[42px] items-center gap-[8px] rounded-[8px] border border-[#e2e2e2] bg-white px-[12px] text-[13px] text-[#757575] transition-colors hover:border-[#000000]">
                Sort
                <select
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value as SortOrder)}
                  className="cursor-pointer bg-transparent font-semibold text-ink outline-none"
                >
                  <option value="updated">Recently updated</option>
                  <option value="name">Name</option>
                </select>
              </label>
            </div>
          </div>

          {loading && initialProjects === undefined ? (
            <div
              className="mt-[32px] grid gap-[16px] sm:grid-cols-2 lg:grid-cols-3"
              aria-label="Loading projects"
            >
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-[240px] viz-skeleton rounded-[12px] border border-[#e2e2e2]"
                />
              ))}
            </div>
          ) : loadError ? (
            <div className="mt-[32px] rounded-[12px] border border-[#e2e2e2] bg-white p-[28px] text-center">
              <p role="alert" className="text-[14px] text-red-700">
                {loadError}
              </p>
              <Button
                className="mt-[16px]"
                onClick={() => {
                  setLoading(true);
                  setRefreshKey((key) => key + 1);
                }}
              >
                Try again
              </Button>
            </div>
          ) : visibleProjects.length === 0 ? (
            projects.length === 0 ? (
              <div className="mt-[20px] grid gap-[20px] sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => openNewProject()}
                  disabled={busy}
                  className="grid min-h-[360px] cursor-pointer place-items-center rounded-[16px] border border-dashed border-[#cbcbcb] bg-white/40 text-center transition-colors duration-200 hover:border-[#000000] hover:bg-white disabled:cursor-wait disabled:opacity-60"
                >
                  <span>
                    <span className="mx-auto grid size-[44px] place-items-center rounded-[14px] bg-[#eeeeee] text-[24px] text-[#000000]">
                      +
                    </span>
                    <span className="mt-[12px] block text-[14px] font-semibold text-[#000000]">
                      Create new project
                    </span>
                    <span className="mt-[4px] block text-[12px] text-[#757575]">
                      Start from a profession preset or clone an existing resume for a new role.
                    </span>
                  </span>
                </button>
              </div>
            ) : (
              <div className="mt-[32px] rounded-[12px] border border-[#e2e2e2] bg-white px-[24px] py-[56px] text-center">
                <h2 className="text-[20px] font-bold text-ink">No projects match your search</h2>
                <p className="mx-auto mt-[8px] max-w-[420px] text-[14px] leading-6 text-ink3">
                  Try another search or clear the field to see all projects.
                </p>
              </div>
            )
          ) : (
            <div className="mt-[20px] grid gap-[20px] sm:grid-cols-2 lg:grid-cols-3">
              {visibleProjects.map((project) => (
                <article
                  key={project.id}
                  className="group overflow-hidden rounded-[12px] border border-[#e2e2e2] bg-white transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-[#cbcbcb] hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.14)] active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <div className="relative flex h-[228px] items-start justify-center overflow-hidden bg-[#f6f6f6]">
                    {project.view === "resume" ? (
                      <ResumeProjectThumbnail
                        csv={project.csv}
                        css={project.css}
                        defaultCss={defaultResumeCss}
                      />
                    ) : (
                      <div className="h-[280px] w-[68%] min-w-[210px] bg-white px-[18px] pt-[15px] shadow-[0_1px_4px_rgba(19,33,26,0.12)]">
                        <p className="truncate text-[11px] font-semibold text-[#1f1f1f]">
                          {project.name}
                        </p>
                        <p className="mt-[3px] text-[5px] uppercase tracking-[0.12em] text-[#276ef1]">
                          {viewNames[project.view]}
                        </p>
                        <div className="mt-[9px] h-px bg-[#e2e2e2]" />
                      </div>
                    )}
                    <button
                      type="button"
                      aria-label={`Open ${project.name} in studio`}
                      onClick={() => openProject(project)}
                      disabled={busy}
                      className="absolute inset-0 cursor-pointer disabled:cursor-wait"
                    />
                    <div className="absolute inset-x-0 bottom-[12px] z-10 flex justify-center gap-[8px] opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => openProject(project)}
                        disabled={busy}
                        className="inline-flex h-[38px] cursor-pointer items-center gap-[7px] rounded-[9px] bg-[#000000] px-[14px] text-[13px] font-semibold text-white shadow-md hover:bg-[#292929] disabled:opacity-60"
                      >
                        Open studio <span aria-hidden="true">↗</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void duplicate(project)}
                        disabled={busy}
                        className="inline-flex h-[38px] cursor-pointer items-center gap-[7px] rounded-[9px] border border-[#e2e2e2] bg-white px-[14px] text-[13px] font-semibold text-[#000000] shadow-md hover:bg-[#ffffff] disabled:opacity-60"
                      >
                        <span aria-hidden="true">▢</span> Duplicate
                      </button>
                    </div>
                  </div>

                  <div className="px-[16px] pt-[14px]">
                    {editingProjectId === project.id ? (
                      <div className="flex items-center gap-[8px]">
                        <input
                          autoFocus
                          aria-label="Project name"
                          maxLength={100}
                          value={editProjectName}
                          onChange={(event) => setEditProjectName(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              void rename(project);
                            } else if (event.key === "Escape") {
                              cancelRename();
                            }
                          }}
                          className="h-[40px] min-w-0 flex-1 rounded-[10px] border border-[#276ef1] bg-[#ffffff] px-[12px] text-[16px] font-semibold text-ink outline-none ring-2 ring-[#276ef1]/20"
                        />
                        <button
                          type="button"
                          aria-label="Save project name"
                          title="Save project name"
                          onClick={() => void rename(project)}
                          disabled={busy}
                          className="grid size-[28px] shrink-0 cursor-pointer place-items-center rounded-[6px] text-[#000000] hover:bg-[#f6f6f6] focus-visible:outline-2 focus-visible:outline-[#276ef1] disabled:opacity-50"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="size-[18px]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            aria-hidden="true"
                          >
                            <path d="m3.5 10 4.2 4.2L16.5 5.5" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel project rename"
                          title="Cancel"
                          onClick={cancelRename}
                          disabled={busy}
                          className="grid size-[28px] shrink-0 cursor-pointer place-items-center rounded-[6px] text-[#545454] hover:bg-[#f6f6f6] focus-visible:outline-2 focus-visible:outline-[#276ef1] disabled:opacity-50"
                        >
                          <svg
                            viewBox="0 0 20 20"
                            className="size-[18px]"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            aria-hidden="true"
                          >
                            <path d="m5 5 10 10M15 5 5 15" />
                          </svg>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-[10px]">
                        <h2 className="truncate text-[16px] font-semibold text-ink">
                          {getProjectDisplayName(project)}
                        </h2>
                        {/master/i.test(project.name) && (
                          <span className="shrink-0 font-mono text-[10px] text-[#276ef1]">
                            Current
                          </span>
                        )}
                      </div>
                    )}
                    <p className="mt-[5px] truncate text-[12px] text-[#545454]">
                      {/master/i.test(project.name) ? "Master" : "Tailored"}
                      <span className="mx-[6px]">·</span>
                      {PROFESSION_PRESETS.find((preset) =>
                        project.name
                          .toLocaleLowerCase()
                          .includes(preset.shortLabel.toLocaleLowerCase()),
                      )?.shortLabel ?? viewNames[project.view]}
                      <span className="mx-[6px]">·</span>
                      A4
                      <span className="mx-[6px]">·</span>
                      <span suppressHydrationWarning>{formatUpdatedAt(project.updatedAt)}</span>
                    </p>
                  </div>

                  <div className="mt-[12px] flex items-center justify-between border-t border-[#f6f6f6] px-[16px] py-[9px]">
                    <button
                      type="button"
                      onClick={() => openProject(project)}
                      disabled={busy}
                      className="cursor-pointer text-[13px] font-semibold text-[#276ef1] hover:underline disabled:opacity-50"
                    >
                      Open project
                    </button>
                    <div className="flex items-center gap-[4px]">
                      <button
                        type="button"
                        aria-label={`Rename ${project.name}`}
                        title="Rename project"
                        onClick={() => startRename(project)}
                        disabled={busy}
                        className="grid size-[30px] cursor-pointer place-items-center rounded-[7px] text-[#545454] hover:bg-[#f6f6f6] focus-visible:outline-2 focus-visible:outline-[#276ef1] disabled:opacity-50"
                      >
                        <svg
                          viewBox="0 0 20 20"
                          className="size-[15px]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <path d="m12.8 3.2 4 4M3 17l3.7-.8L17 5.9 14.1 3 3.8 13.3 3 17Z" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={`Duplicate ${project.name}`}
                        title="Duplicate project"
                        onClick={() => void duplicate(project)}
                        disabled={busy}
                        className="grid size-[30px] cursor-pointer place-items-center rounded-[7px] text-[#545454] hover:bg-[#f6f6f6] focus-visible:outline-2 focus-visible:outline-[#276ef1] disabled:opacity-50"
                      >
                        <svg
                          viewBox="0 0 20 20"
                          className="size-[15px]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <rect x="7" y="6" width="10" height="11" rx="1.5" />
                          <path d="M13 6V4.5A1.5 1.5 0 0 0 11.5 3h-7A1.5 1.5 0 0 0 3 4.5v8A1.5 1.5 0 0 0 4.5 14H7" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={`Export ${project.name} as HTML`}
                        title="Export as HTML"
                        onClick={() => void exportHtml(project)}
                        disabled={busy}
                        className="grid size-[30px] cursor-pointer place-items-center rounded-[7px] text-[#545454] hover:bg-[#f6f6f6] focus-visible:outline-2 focus-visible:outline-[#276ef1] disabled:opacity-50"
                      >
                        <svg
                          viewBox="0 0 20 20"
                          className="size-[15px]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <path d="M5 2.5h7l3 3V17a.5.5 0 0 1-.5.5h-9A.5.5 0 0 1 5 17V2.5Z" />
                          <path d="M12 2.5V6h3M8 9l-2 2 2 2m4-4 2 2-2 2m-1-5-2 6" />
                        </svg>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${project.name}`}
                        title="Delete project"
                        onClick={() => void remove(project)}
                        disabled={busy}
                        className="grid size-[30px] cursor-pointer place-items-center rounded-[7px] text-[#545454] hover:bg-red-50 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-[#276ef1] disabled:opacity-50"
                      >
                        <svg
                          viewBox="0 0 20 20"
                          className="size-[15px]"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          aria-hidden="true"
                        >
                          <path d="M4.5 6h11M8 6V4h4v2m2.5 0-.6 10H6.1L5.5 6M8.5 9v4m3-4v4" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
              <button
                type="button"
                onClick={() => openNewProject()}
                disabled={busy}
                className="grid min-h-[360px] cursor-pointer place-items-center rounded-[16px] border border-dashed border-[#cbcbcb] bg-white/40 text-center transition-colors hover:border-[#276ef1] hover:bg-white disabled:cursor-wait disabled:opacity-60"
              >
                <span>
                  <span className="mx-auto grid size-[44px] place-items-center rounded-[14px] bg-[#eeeeee] text-[24px] text-[#000000]">
                    +
                  </span>
                  <span className="mt-[12px] block text-[14px] font-semibold text-[#000000]">
                    Create a new project
                  </span>
                  <span className="mt-[4px] block text-[12px] text-[#757575]">
                    Start from a profession preset or clone an existing resume for a new role.
                  </span>
                </span>
              </button>
            </div>
          )}
        </section>
      )}
      <Dialog
        open={newProjectOpen}
        onClose={() => {
          if (!busy) setNewProjectOpen(false);
        }}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-[#141414]/55 backdrop-blur-[3px]" aria-hidden="true" />
        <div className="fixed inset-0 flex items-start justify-center overflow-y-auto p-[16px] sm:items-center sm:p-[28px]">
          <DialogPanel className="my-auto flex max-h-[calc(100dvh-32px)] w-full max-w-[670px] flex-col overflow-hidden rounded-[18px] border border-[#e2e2e2] bg-[#ffffff] text-[#000000] shadow-[0_30px_90px_-28px_rgba(0,0,0,0.55)] sm:max-h-[calc(100dvh-56px)]">
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#e2e2e2] px-4 py-4 sm:px-[26px] sm:py-[20px]">
              <div className="min-w-0">
                <p className="text-[12px] font-medium text-[#545454]">New project</p>
                <DialogTitle className="mt-[3px] font-sans text-[21px] font-medium tracking-[-0.025em] sm:text-[24px]">
                  Start a resume project.
                </DialogTitle>
              </div>
              <button
                type="button"
                aria-label="Close new project dialog"
                onClick={() => setNewProjectOpen(false)}
                disabled={busy}
                className="grid size-[34px] cursor-pointer place-items-center rounded-full text-[22px] leading-none text-[#545454] hover:bg-[#eeeeee] disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-[26px] sm:py-[20px]">
              <input
                ref={newProjectFileInput}
                type="file"
                accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,.pdf,.docx,.txt,.md"
                aria-label="Choose a resume to upload"
                className="sr-only"
                disabled={busy}
                onChange={(event) => void uploadResumeToNewProject(event)}
              />
              <div className="grid grid-cols-1 rounded-[11px] border border-[#e2e2e2] bg-[#eeeeee] p-[4px] min-[540px]:grid-cols-3">
                <div
                  role="tablist"
                  aria-label="Project creation mode"
                  className="grid grid-cols-2 min-[540px]:col-span-2"
                >
                  {(
                    [
                      ["master", "New master resume"],
                      ["tailored", "Tailor for a job"],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      role="tab"
                      aria-selected={creationMode === mode}
                      onClick={() => {
                        setCreationMode(mode);
                        setNewProjectName(
                          mode === "master"
                            ? startingStructure === "blank"
                              ? "Untitled Resume"
                              : `${PROFESSION_PRESETS.find((preset) => preset.id === startingStructure)?.label ?? "Software Engineer"} Resume`
                            : "Tailored Resume Copy",
                        );
                        setActionError("");
                      }}
                      className={`flex h-[38px] cursor-pointer items-center justify-center gap-[8px] rounded-[8px] text-[13px] font-medium transition-colors ${
                        creationMode === mode
                          ? "bg-white text-[#000000] shadow-sm"
                          : "text-[#545454] hover:text-[#000000]"
                      }`}
                    >
                      <span aria-hidden="true">{mode === "master" ? "▧" : "▢"}</span>
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => newProjectFileInput.current?.click()}
                  className="flex h-[38px] cursor-pointer items-center justify-center rounded-[8px] px-2 text-[13px] font-medium text-[#545454] transition-colors hover:bg-white hover:text-[#000000] disabled:cursor-wait disabled:opacity-60"
                >
                  {busy ? uploadStage || "Uploading resume…" : "Upload a resume"}
                </button>
              </div>

              <label className="mt-[18px] block text-[12px] font-medium text-[#545454]">
                Project name
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(event) => setNewProjectName(event.target.value)}
                  maxLength={100}
                  placeholder={
                    creationMode === "master" ? "Software Engineer Resume" : "Tailored Resume Copy"
                  }
                  className="mt-[7px] h-[42px] w-full rounded-[10px] border border-[#e2e2e2] bg-white px-[13px] text-[14px] text-[#000000] outline-none placeholder:text-[#757575] focus:border-[#276ef1] focus:ring-2 focus:ring-[#276ef1]/15"
                />
              </label>

              {creationMode === "master" ? (
                <section className="mt-[18px]" aria-labelledby="starting-structure-title">
                  <div className="mb-[10px] flex flex-wrap items-baseline justify-between gap-[8px]">
                    <h3
                      id="starting-structure-title"
                      className="text-[12px] font-medium text-[#545454]"
                    >
                      Choose a starting structure
                    </h3>
                    <p className="text-[11px] text-[#757575]">Editable anytime inside the studio</p>
                  </div>
                  <div className="grid gap-[8px] sm:grid-cols-2">
                    {PROFESSION_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={startingStructure === preset.id}
                        onClick={() => {
                          setStartingStructure(preset.id);
                          setNewProjectName(`${preset.label} Resume`);
                        }}
                        className={`flex min-h-[62px] cursor-pointer items-center justify-between rounded-[12px] border px-[13px] py-[10px] text-left transition-colors ${
                          startingStructure === preset.id
                            ? "border-[#000000] bg-white ring-1 ring-[#000000]"
                            : "border-[#e2e2e2] bg-white hover:border-[#cbcbcb]"
                        }`}
                      >
                        <span>
                          <span className="block text-[13px] font-semibold">{preset.label}</span>
                          <span className="mt-[3px] block text-[11px] text-[#757575]">
                            {preset.tagline} · {preset.defaultStyle} layout
                          </span>
                        </span>
                        <span
                          className="size-[10px] shrink-0 rounded-full"
                          style={{ backgroundColor: preset.accentColor }}
                        />
                      </button>
                    ))}
                    <button
                      type="button"
                      aria-pressed={startingStructure === "blank"}
                      onClick={() => {
                        setStartingStructure("blank");
                        setNewProjectName("Untitled Resume");
                      }}
                      className={`flex min-h-[62px] cursor-pointer items-center justify-between rounded-[12px] border border-dashed px-[13px] py-[10px] text-left transition-colors ${
                        startingStructure === "blank"
                          ? "border-[#000000] bg-white ring-1 ring-[#000000]"
                          : "border-[#cbcbcb] bg-white hover:border-[#276ef1]"
                      }`}
                    >
                      <span>
                        <span className="block text-[13px] font-semibold">Blank canvas</span>
                        <span className="mt-[3px] block text-[11px] text-[#757575]">
                          Clean A4 structure with empty sections
                        </span>
                      </span>
                    </button>
                  </div>
                  {busy && uploadStage && (
                    <p role="status" className="mt-2 text-[11px] text-[#545454]">
                      {uploadStage}. This can take a minute for DOCX files.
                    </p>
                  )}
                </section>
              ) : (
                <>
                  <label className="mt-[16px] block text-[12px] font-medium text-[#545454]">
                    Target company (optional)
                    <input
                      type="text"
                      value={targetCompany}
                      onChange={(event) => setTargetCompany(event.target.value)}
                      placeholder="e.g. Stripe, Linear, Notion"
                      className="mt-[7px] h-[42px] w-full rounded-[10px] border border-[#e2e2e2] bg-white px-[13px] text-[14px] text-[#000000] outline-none placeholder:text-[#757575] focus:border-[#276ef1] focus:ring-2 focus:ring-[#276ef1]/15"
                    />
                  </label>
                  <section className="mt-[18px]" aria-labelledby="clone-source-title">
                    <h3
                      id="clone-source-title"
                      className="mb-[10px] text-[12px] font-medium text-[#545454]"
                    >
                      Clone from an existing resume
                    </h3>
                    <div className="grid gap-[8px]">
                      {projects
                        .filter((project) => project.view === "resume")
                        .map((project) => (
                          <button
                            key={project.id}
                            type="button"
                            aria-pressed={sourceProjectId === project.id}
                            onClick={() => setSourceProjectId(project.id)}
                            className={`flex min-h-[56px] cursor-pointer items-center justify-between rounded-[11px] border px-[13px] py-[9px] text-left transition-colors ${
                              sourceProjectId === project.id
                                ? "border-[#276ef1] bg-[#eff3fe]"
                                : "border-[#e2e2e2] bg-white hover:border-[#cbcbcb]"
                            }`}
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-[13px] font-semibold">
                                {project.name}
                              </span>
                              <span className="mt-[3px] block text-[11px] text-[#757575]">
                                {viewNames[project.view]} ·{" "}
                                <span suppressHydrationWarning>
                                  {formatUpdatedAt(project.updatedAt)}
                                </span>
                              </span>
                            </span>
                            {sourceProjectId === project.id && (
                              <span className="ml-[12px] text-[#276ef1]" aria-hidden="true">
                                ✓
                              </span>
                            )}
                          </button>
                        ))}
                      {projects.every((project) => project.view !== "resume") && (
                        <p className="rounded-[10px] border border-dashed border-[#cbcbcb] px-[14px] py-[18px] text-center text-[12px] text-[#545454]">
                          Create a master resume first, then you can tailor a copy for a role.
                        </p>
                      )}
                    </div>
                  </section>
                </>
              )}
            </div>

            <div className="flex shrink-0 flex-col items-stretch gap-2 border-t border-[#e2e2e2] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-[12px] sm:px-[26px] sm:py-[14px]">
              {actionError ? (
                <p role="alert" className="w-full text-[12px] text-red-700">
                  {actionError}
                </p>
              ) : null}
              <button
                type="button"
                onClick={() => setNewProjectOpen(false)}
                disabled={busy}
                className="h-[40px] w-full cursor-pointer rounded-[9px] px-[14px] text-[13px] font-medium text-[#545454] hover:bg-[#eeeeee] disabled:opacity-50 sm:ml-auto sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void createProject()}
                disabled={
                  busy ||
                  !newProjectName.trim() ||
                  (creationMode === "tailored" && !sourceProjectId)
                }
                className="inline-flex h-[40px] w-full cursor-pointer items-center justify-center gap-[9px] rounded-[9px] bg-[#000000] px-[16px] text-[13px] font-semibold text-white transition-colors hover:bg-[#292929] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              >
                {busy
                  ? "Creating…"
                  : creationMode === "master"
                    ? "Create & open editor"
                    : "Clone & open editor"}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!busy) setDeleteTarget(null);
        }}
        className="relative z-[60]"
      >
        <div className="fixed inset-0 bg-[#10202b]/35 backdrop-blur-[2px]" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-[420px] rounded-[20px] border border-[#d7e5df] bg-[#fbfdfc] p-6 text-[#10202b] shadow-[0_24px_80px_-28px_rgba(16,32,43,0.4)]">
            <div className="mb-4 grid size-11 place-items-center rounded-full bg-red-50 text-red-700">
              <svg
                viewBox="0 0 20 20"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M4.5 6h11M8 6V4h4v2m2.5 0-.6 10H6.1L5.5 6M8.5 9v4m3-4v4" />
              </svg>
            </div>
            <DialogTitle className="text-[20px] font-semibold tracking-[-0.02em]">
              Delete this {deleteTarget?.view === "resume" ? "resume" : "project"}?
            </DialogTitle>
            <p className="mt-2 text-[14px] leading-6 text-[#607789]">
              <span className="font-medium text-[#10202b]">{deleteTarget?.name}</span> will be
              permanently deleted. You can’t undo this.
            </p>
            {actionError && (
              <p role="alert" className="mt-3 text-[13px] text-red-700">
                {actionError}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={busy}
                className="h-10 rounded-full border border-[#cbded6] bg-white px-4 text-[13px] font-medium text-[#334155] hover:bg-[#f4f8f6] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmRemove()}
                disabled={busy}
                className="h-10 rounded-full bg-[#b42318] px-4 text-[13px] font-semibold text-white hover:bg-[#912018] disabled:opacity-60"
              >
                {busy ? "Deleting…" : "Delete resume"}
              </button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
      <ResumePdfSuccessPrompt
        open={resumePdfPrompt.open}
        onClose={resumePdfPrompt.close}
        onDismiss={resumePdfPrompt.dismiss}
        onComplete={resumePdfPrompt.complete}
        signedIn={Boolean(user)}
        themeId={resumePdfThemeId}
        job={{ kind: "no_job", onOpenBoard: () => router.push("/tracker") }}
      />
    </main>,
  );
}
