import type { View } from "@/components/ViewSwitch";
import {
  DEFAULT_RESUME_STYLE,
  normalizeResumeStyle,
  type ResumeEditorMode,
  type NormalizedResumeStyleSettings,
  type ResumeStyleSettings,
} from "@/lib/resume/form";

export const VIEWS: View[] = ["table", "resume", "board", "cards", "certificates", "idcard"];
export type Work = Record<View, { csv: string; css: string }>;
export type Restored = Partial<
  Record<View, { csv: string | null; css: string | null; themeId: string | null }>
>;

export type GuestProject = {
  id: string;
  name: string;
  csv: string;
  css: string;
  themeId: string | null;
  photo: string;
  updatedAt: string;
  cloudId?: string;
};

export type CloudSaveFallback = {
  projectId: string;
  view: View;
  csv: string;
  css: string;
  themeId: string | null;
  photo: string;
  baseUpdatedAt: string | null;
};

export const GUEST_PROJECT_LIMIT = 3;

const KEYS: Record<View, { csv: string; css: string; themeId: string }> = {
  table: { csv: "vizify:csv", css: "vizify:css", themeId: "vizify:theme" },
  resume: {
    csv: "vizify:resume:csv",
    css: "vizify:resume:css",
    themeId: "vizify:resume:theme",
  },
  idcard: { csv: "vizify:idcard:csv", css: "vizify:idcard:css", themeId: "vizify:idcard:theme" },
  board: { csv: "vizify:board:csv", css: "vizify:board:css", themeId: "vizify:board:theme" },
  cards: { csv: "vizify:cards:csv", css: "vizify:cards:css", themeId: "vizify:cards:theme" },
  certificates: {
    csv: "vizify:certificates:csv",
    css: "vizify:certificates:css",
    themeId: "vizify:certificates:theme",
  },
};

const VIEW_KEY = "vizify:view";
const SIDEBAR_KEY = "vizify:sidebar";
const PHOTO_KEY = "vizify:resume:photo";
const GUEST_MODE_SESSION_KEY = "vizify:guest-mode";
const GUEST_PROJECTS_KEY = "vizify:guest-projects";
const ACTIVE_GUEST_PROJECT_KEY = "vizify:active-guest-project";
const CLOUD_SAVE_FALLBACK_PREFIX = "vizify:cloud-save-fallback:";
const RESUME_MODE_PREFIX = "vizify:resume:mode:";
const RESUME_STYLE_PREFIX = "vizify:resume:style:";
const RESUME_STYLE_VERSION = 2;

export function listGuestProjects(): GuestProject[] {
  try {
    const saved = localStorage.getItem(GUEST_PROJECTS_KEY);
    if (!saved) return [];
    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (project): project is GuestProject =>
        typeof project === "object" &&
        project !== null &&
        "id" in project &&
        typeof project.id === "string" &&
        "name" in project &&
        typeof project.name === "string" &&
        "csv" in project &&
        typeof project.csv === "string" &&
        "css" in project &&
        typeof project.css === "string" &&
        "themeId" in project &&
        (typeof project.themeId === "string" || project.themeId === null) &&
        "photo" in project &&
        typeof project.photo === "string" &&
        "updatedAt" in project &&
        typeof project.updatedAt === "string" &&
        (!("cloudId" in project) ||
          project.cloudId === undefined ||
          typeof project.cloudId === "string"),
    );
  } catch {
    return [];
  }
}

export function getGuestProject(id: string): GuestProject | null {
  return listGuestProjects().find((project) => project.id === id) ?? null;
}

export function getActiveGuestProjectId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_GUEST_PROJECT_KEY);
  } catch {
    return null;
  }
}

export function setActiveGuestProjectId(id: string): boolean {
  try {
    localStorage.setItem(ACTIVE_GUEST_PROJECT_KEY, id);
    return true;
  } catch {
    return false;
  }
}

export function saveGuestProject(project: GuestProject): boolean {
  try {
    const projects = listGuestProjects();
    const index = projects.findIndex((item) => item.id === project.id);
    if (index === -1) {
      if (projects.length >= GUEST_PROJECT_LIMIT) return false;
      projects.push(project);
    } else {
      projects[index] = project;
    }
    localStorage.setItem(GUEST_PROJECTS_KEY, JSON.stringify(projects));
    return setActiveGuestProjectId(project.id);
  } catch {
    return false;
  }
}

export function createGuestProject(
  project: Omit<GuestProject, "id" | "updatedAt">,
): GuestProject | null {
  if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) return null;
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const created = { ...project, id, updatedAt: new Date().toISOString() };
  return saveGuestProject(created) ? created : null;
}

export function clearGuestProjects(): boolean {
  try {
    localStorage.removeItem(GUEST_PROJECTS_KEY);
    localStorage.removeItem(ACTIVE_GUEST_PROJECT_KEY);
    return true;
  } catch {
    return false;
  }
}

export function persistGuestModeSession(): boolean {
  try {
    sessionStorage.setItem(GUEST_MODE_SESSION_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

export function restoreGuestModeSession(): boolean {
  try {
    return sessionStorage.getItem(GUEST_MODE_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearGuestModeSession(): boolean {
  try {
    sessionStorage.removeItem(GUEST_MODE_SESSION_KEY);
    return true;
  } catch {
    return false;
  }
}

export function persistResumeMode(scope: string, mode: ResumeEditorMode): boolean {
  try {
    localStorage.setItem(`${RESUME_MODE_PREFIX}${scope}`, mode);
    return true;
  } catch {
    return false;
  }
}

export function restoreResumeMode(scope: string): ResumeEditorMode {
  try {
    return localStorage.getItem(`${RESUME_MODE_PREFIX}${scope}`) === "advanced"
      ? "advanced"
      : "simple";
  } catch {
    return "simple";
  }
}

export function persistResumeStyle(scope: string, style: ResumeStyleSettings): boolean {
  try {
    localStorage.setItem(
      `${RESUME_STYLE_PREFIX}${scope}`,
      JSON.stringify({ ...style, styleVersion: RESUME_STYLE_VERSION }),
    );
    return true;
  } catch {
    return false;
  }
}

export function restoreResumeStyle(scope: string): NormalizedResumeStyleSettings {
  try {
    const saved =
      localStorage.getItem(`${RESUME_STYLE_PREFIX}${scope}`) ??
      (scope === "draft" ? null : localStorage.getItem(`${RESUME_STYLE_PREFIX}draft`));
    if (!saved) return DEFAULT_RESUME_STYLE;

    const parsed: unknown = JSON.parse(saved);
    const restored = normalizeResumeStyle(parsed);
    const isLegacyDefault =
      typeof parsed === "object" &&
      parsed !== null &&
      (!("styleVersion" in parsed) || parsed.styleVersion !== RESUME_STYLE_VERSION) &&
      restored.textSize === 11;
    return isLegacyDefault ? { ...restored, textSize: DEFAULT_RESUME_STYLE.textSize } : restored;
  } catch {
    return DEFAULT_RESUME_STYLE;
  }
}

export function persist(view: View, csv: string, css: string, themeId = ""): boolean {
  try {
    localStorage.setItem(KEYS[view].csv, csv);
    localStorage.setItem(KEYS[view].css, css);
    if (themeId) localStorage.setItem(KEYS[view].themeId, themeId);
    else localStorage.removeItem(KEYS[view].themeId);
    localStorage.setItem(VIEW_KEY, view);
    return true;
  } catch {
    return false; // storage blocked or full
  }
}
/** Saves the uploaded resume photo (a data URL). An empty string removes it. */
export function savePhoto(photo: string): boolean {
  try {
    if (photo) localStorage.setItem(PHOTO_KEY, photo);
    else localStorage.removeItem(PHOTO_KEY);
    return true;
  } catch {
    return false;
  }
}

export function persistProjectLocally(
  view: View,
  csv: string,
  css: string,
  themeId = "",
  photo = "",
): boolean {
  return persist(view, csv, css, themeId) && (view !== "resume" || savePhoto(photo));
}

export function saveCloudSaveFallback(fallback: CloudSaveFallback): boolean {
  try {
    localStorage.setItem(
      `${CLOUD_SAVE_FALLBACK_PREFIX}${encodeURIComponent(fallback.projectId)}`,
      JSON.stringify(fallback),
    );
    return true;
  } catch {
    return false;
  }
}

export function getCloudSaveFallback(projectId: string): CloudSaveFallback | null {
  try {
    const saved = localStorage.getItem(
      `${CLOUD_SAVE_FALLBACK_PREFIX}${encodeURIComponent(projectId)}`,
    );
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("projectId" in parsed) ||
      parsed.projectId !== projectId ||
      !("view" in parsed) ||
      !VIEWS.includes(parsed.view as View) ||
      !("csv" in parsed) ||
      typeof parsed.csv !== "string" ||
      !("css" in parsed) ||
      typeof parsed.css !== "string" ||
      !("themeId" in parsed) ||
      (typeof parsed.themeId !== "string" && parsed.themeId !== null) ||
      !("photo" in parsed) ||
      typeof parsed.photo !== "string" ||
      !("baseUpdatedAt" in parsed) ||
      (typeof parsed.baseUpdatedAt !== "string" && parsed.baseUpdatedAt !== null)
    ) {
      return null;
    }

    return parsed as CloudSaveFallback;
  } catch {
    return null;
  }
}

export function clearCloudSaveFallback(projectId: string): boolean {
  try {
    localStorage.removeItem(`${CLOUD_SAVE_FALLBACK_PREFIX}${encodeURIComponent(projectId)}`);
    return true;
  } catch {
    return false;
  }
}

export function saveSidebar(width: number) {
  try {
    localStorage.setItem(SIDEBAR_KEY, String(width));
  } catch {
    // storage blocked; width just won't persist
  }
}

/** Reads everything saved so far. Never throws; missing values come back empty. */
export function restore(): {
  work: Restored;
  view: View | null;
  sidebar: number | null;
  photo: string;
} {
  const work: Restored = {};
  let view: View | null = null;
  let sidebar: number | null = null;
  let photo = "";

  try {
    for (const currentView of VIEWS) {
      const csv = localStorage.getItem(KEYS[currentView].csv);
      const css = localStorage.getItem(KEYS[currentView].css);
      const themeId = localStorage.getItem(KEYS[currentView].themeId);
      if (csv !== null || css !== null || themeId !== null) {
        work[currentView] = { csv, css, themeId };
      }
    }

    const savedView = localStorage.getItem(VIEW_KEY);
    if (VIEWS.includes(savedView as View)) view = savedView as View;
    sidebar = Number(localStorage.getItem(SIDEBAR_KEY)) || null;
    photo = localStorage.getItem(PHOTO_KEY) ?? "";
  } catch {
    // localStorage unavailable; fall back to defaults.
  }

  return { work, view, sidebar, photo };
}
/** Clears every locally saved draft (used on sign-out). */
export function clearLocal() {
  try {
    for (const v of VIEWS) {
      localStorage.removeItem(KEYS[v].csv);
      localStorage.removeItem(KEYS[v].css);
      localStorage.removeItem(KEYS[v].themeId);
    }
    localStorage.removeItem(VIEW_KEY);
    localStorage.removeItem(PHOTO_KEY);
  } catch {
    // storage blocked
  }
}
