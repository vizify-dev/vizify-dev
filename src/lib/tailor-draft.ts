export const TAILOR_DRAFT_STORAGE_KEY = "vizify:tailor-editor-draft";

export type TailorEditorDraft = {
  projectId: string | null;
  projectName: string;
  csv: string;
  css: string;
  themeId: string | null;
  photo: string;
};

export function parseTailorEditorDraft(value: string | null): TailorEditorDraft | null {
  if (!value) return null;
  try {
    const draft = JSON.parse(value) as Partial<TailorEditorDraft>;
    if (
      typeof draft.csv !== "string" ||
      typeof draft.css !== "string" ||
      typeof draft.projectName !== "string" ||
      typeof draft.photo !== "string" ||
      (draft.projectId !== null && typeof draft.projectId !== "string") ||
      (draft.themeId !== null && typeof draft.themeId !== "string")
    ) {
      return null;
    }
    return draft as TailorEditorDraft;
  } catch {
    return null;
  }
}
