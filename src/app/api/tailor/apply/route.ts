import { z } from "zod";
import { currentUser } from "@/lib/session";
import { applyVerifiedTailorChanges, TailorMergeError } from "@/lib/tailor/apply";
import { readProjectForUser } from "@/lib/project-server";
import { getResumeSampleSections } from "@/lib/resume/sample-data";

const RewriteSchema = z
  .object({
    experienceId: z.string().min(1).max(80),
    bulletIndex: z.number().int().min(0).max(60),
    original: z.string().max(1_000),
    suggested: z.string().min(1).max(1_000),
    postingQuote: z.string().min(1).max(300),
    sourceNote: z.string().max(500),
    proof: z.string().max(500).default(""),
    edited: z.boolean().default(false),
  })
  .strict();

const RequestSchema = z
  .object({
    projectId: z.string().uuid().optional(),
    baseCsv: z.string().min(1).max(100_000),
    jobText: z.string().min(20).max(12_000),
    rewrites: z.array(RewriteSchema).max(12),
    bulletOrder: z
      .array(
        z
          .object({
            experienceId: z.string().min(1).max(80),
            bulletIndices: z.array(z.number().int().min(0).max(60)).max(60),
          })
          .strict(),
      )
      .max(30),
    skillOrder: z.array(z.string().min(1).max(80)).max(60).nullable(),
  })
  .strict();

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to apply changes." }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 250_000) return Response.json({ error: "Request too large." }, { status: 413 });
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Invalid JSON request." }, { status: 400 });
  }
  const parsed = RequestSchema.safeParse(value);
  if (!parsed.success)
    return Response.json({ error: "Selected changes are invalid." }, { status: 400 });
  let savedProjectCsv = "";
  if (parsed.data.projectId) {
    const project = await readProjectForUser(user.id, parsed.data.projectId).catch(() => null);
    if (!project || project.view !== "resume") {
      return Response.json({ error: "The resume project could not be found." }, { status: 404 });
    }
    savedProjectCsv = project.csv ?? "";
  }
  const sampleSections = [
    ...new Set([
      ...getResumeSampleSections(parsed.data.baseCsv),
      ...(savedProjectCsv ? getResumeSampleSections(savedProjectCsv) : []),
    ]),
  ];
  if (sampleSections.length) {
    return Response.json(
      {
        error: "Replace or clear sample data before applying tailored changes.",
        sampleSections,
      },
      { status: 422 },
    );
  }
  try {
    const csv = applyVerifiedTailorChanges(parsed.data);
    return Response.json({ csv });
  } catch (error) {
    if (error instanceof TailorMergeError)
      return Response.json({ error: error.message }, { status: 422 });
    console.error("Tailor merge failed", error);
    return Response.json(
      { error: "Could not safely apply the selected changes." },
      { status: 422 },
    );
  }
}
