import { z } from "zod";

const boundsSchema = z.object({
  x: z.number(),
  y: z.number(),
  width: z.number().nonnegative(),
  height: z.number().nonnegative(),
});

const pointSchema = z.object({ x: z.number(), y: z.number() });

const textRunSchema = z.object({
  text: z.string(),
  bounds: boundsSchema,
  fontFamily: z.string(),
  fontSize: z.number(),
  fontWeight: z.number(),
  italic: z.boolean(),
  color: z.string(),
});

const textElementSchema = z.object({
  type: z.literal("text"),
  id: z.string(),
  bounds: boundsSchema,
  text: z.string(),
  fontFamily: z.string(),
  fontSize: z.number(),
  fontWeight: z.number(),
  color: z.string(),
  alignment: z.enum(["left", "center", "right"]),
  lineSpacing: z.number(),
  runs: z.array(textRunSchema),
});

const imageElementSchema = z.object({
  type: z.literal("image"),
  id: z.string(),
  bounds: boundsSchema,
  resourceId: z.string(),
  alt: z.string(),
});

const shapeElementSchema = z.object({
  type: z.literal("shape"),
  id: z.string(),
  bounds: boundsSchema,
  path: z.array(
    z.object({
      command: z.enum(["line", "rect", "quad", "curve"]),
      points: z.array(pointSchema),
    }),
  ),
  fill: z.string().nullable(),
  stroke: z.string().nullable(),
  strokeWidth: z.number(),
});

const linkElementSchema = z.object({
  type: z.literal("link"),
  id: z.string(),
  bounds: boundsSchema,
  target: z.string(),
});

export const resumeDocumentSchema = z.object({
  version: z.literal(1),
  sourceFormat: z.enum(["pdf", "docx"]),
  pages: z.array(
    z.object({
      pageNumber: z.number().int().positive(),
      width: z.number().positive(),
      height: z.number().positive(),
      elements: z.array(
        z.discriminatedUnion("type", [
          textElementSchema,
          imageElementSchema,
          shapeElementSchema,
          linkElementSchema,
        ]),
      ),
    }),
  ),
  resources: z.record(z.string(), z.string()),
});

export type ResumeDocument = z.infer<typeof resumeDocumentSchema>;

export type ParsedResumeUpload = {
  document: ResumeDocument;
  previewPdfBase64: string | null;
};
