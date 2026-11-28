import { z } from "zod";

export const VIEWS = ["table", "resume", "idcard", "board", "cards", "certificates"] as const;
const ResumeEditorSettings = z.object({
  mode: z.enum(["simple", "advanced"]),
  style: z.object({
    accent: z.string().regex(/^#[\da-f]{6}$/i),
    typography: z.enum(["modern", "classic", "editorial"]),
    textSize: z.number().int().min(12).max(18),
  }).strict(),
}).strict();
export const ProjectSettingsSchema = z.object({
  resumeEditor: ResumeEditorSettings.optional(),
}).strict();
export type ProjectSettings = z.infer<typeof ProjectSettingsSchema>;
export const ProjectInput = z.object({
  name: z.string().trim().min(1).max(100).default("Untitled project"),
  view: z.enum(VIEWS),
  csv: z.string().max(500_000),
  css: z.string().max(500_000),
  themeId: z.string().max(50).nullable().optional(),
  settings: ProjectSettingsSchema.optional(),
});
export const ProjectPatch = ProjectInput.partial().extend({
  expectedUpdatedAt: z.string().trim().min(1).max(100).optional(),
}).refine(
  (o) => Object.keys(o).some((key) => key !== "expectedUpdatedAt"),
  "Empty patch",
);

type Row = {
  id: string;
  name: string;
  view: string;
  csv?: string;
  css?: string;
  theme_id: string | null;
  settings?: Record<string, unknown> | null;
  updated_at: string;
};

/** DB row (snake_case) -> API shape the frontend already expects */
export const toApi = (r: Row) => ({
  id: r.id,
  name: r.name,
  view: r.view,
  ...(r.csv !== undefined && { csv: r.csv }),
  ...(r.css !== undefined && { css: r.css }),
  themeId: r.theme_id,
  settings: r.settings ?? {},
  updatedAt: r.updated_at,
});