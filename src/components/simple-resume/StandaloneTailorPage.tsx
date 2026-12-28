"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { CloudProject } from "@/lib/cloud";
import { RESUME_THEME_DEFS } from "@/lib/resume/resume";
import {
  parseTailorEditorDraft,
  TAILOR_DRAFT_STORAGE_KEY,
  type TailorEditorDraft,
} from "@/lib/tailor-draft";
import GuidedTailorPanel from "./GuidedTailorPanel";

export type TailorSeedJob = {
  role: string;
  company: string;
  location: string;
  jobUrl: string | null;
  jobDescription: string;
};

function createTailorDraftStore(projectId: string | undefined) {
  let loaded = false;
  let snapshot: TailorEditorDraft | null = null;

  return {
    subscribe: () => () => {},
    getSnapshot: () => {
      if (loaded) return snapshot;
      loaded = true;
      try {
        const draft = parseTailorEditorDraft(sessionStorage.getItem(TAILOR_DRAFT_STORAGE_KEY));
        sessionStorage.removeItem(TAILOR_DRAFT_STORAGE_KEY);
        if (draft && (!draft.projectId || draft.projectId === projectId)) snapshot = draft;
      } catch {
        snapshot = null;
      }
      return snapshot;
    },
    getServerSnapshot: () => null,
  };
}

export default function StandaloneTailorPage({
  project,
  fallbackCss,
  resumeOptions = [],
  initialJob = null,
}: {
  project: CloudProject | null;
  fallbackCss: string;
  resumeOptions?: Array<{ id: string; name: string }>;
  initialJob?: TailorSeedJob | null;
}) {
  const draftStore = useMemo(() => createTailorDraftStore(project?.id), [project?.id]);
  const editorDraft = useSyncExternalStore(
    draftStore.subscribe,
    draftStore.getSnapshot,
    draftStore.getServerSnapshot,
  );

  const activeProject = useMemo<CloudProject | null>(() => {
    if (!editorDraft) return project;
    return {
      id: editorDraft.projectId ?? project?.id ?? "tailor-draft",
      name: editorDraft.projectName,
      view: "resume",
      csv: editorDraft.csv,
      css: editorDraft.css.trim()
        ? editorDraft.css
        : project?.css?.trim()
          ? project.css
          : fallbackCss,
      themeId: editorDraft.themeId,
      photo: editorDraft.photo,
    };
  }, [editorDraft, fallbackCss, project]);
  const activeProjectId = editorDraft ? editorDraft.projectId : project?.id;
  const activeTheme = RESUME_THEME_DEFS.find((theme) => theme.id === activeProject?.themeId);
  const resumeLayout = activeTheme?.ats
    ? "ats"
    : activeProject?.themeId === "resume-boardroom"
      ? "executive"
      : undefined;

  return (
    <main className="min-h-screen bg-[#f4f7f8] text-[#0b1220]">
      <GuidedTailorPanel
        csv={activeProject?.csv ?? ""}
        css={activeProject?.css?.trim() ? activeProject.css : fallbackCss}
        layout={resumeLayout}
        themeId={activeProject?.themeId ?? null}
        photo={activeProject?.photo ?? ""}
        projectName={activeProject?.name ?? "My Resume"}
        projectId={activeProjectId ?? undefined}
        resumeOptions={resumeOptions}
        initialJob={initialJob}
        standalone
        signedIn
      />
    </main>
  );
}
