import { fetchJobPage, JobFetchError } from "./job-fetch";
import { tailorResume, TailorError, type TailorResult } from "./tailor";
import { getResumeSampleSections } from "@/lib/resume/sample-data";

export type SavedVersion = { id: string; name: string };
export type Project = { name: string; csv: string; css: string; theme_id: string | null };

export interface TailorDeps {
  getUser(req: Request): Promise<{ id: string } | null>;
  loadProject(userId: string, projectId: string): Promise<Project | null>;
  reserveSession(
    userId: string,
    idempotencyKey: string,
  ): Promise<{ allowed: boolean; sessionId?: string; balance: number }>;
  finishSession(userId: string, sessionId: string, succeeded: boolean): Promise<number>;
  saveVersion(
    userId: string,
    v: { name: string; csv: string; css: string; themeId: string | null },
  ): Promise<SavedVersion>;
  fetchJob(url: string): Promise<{ title: string; text: string }>;
  tailor(input: { csv: string; job: { title?: string; text: string } }): Promise<TailorResult>;
}

const MAX_BODY = 250_000;
export const err = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

/** Production wiring helper: real fetch + real tailor, parameterised by an llm. */
export const defaultJobFetch = (url: string) => fetchJobPage(url);
export { tailorResume };

export function makeTailorHandler(deps: TailorDeps) {
  return async function POST(req: Request): Promise<Response> {
    const user = await deps.getUser(req);
    if (!user) return err(401, "UNAUTHENTICATED", "Sign in to use AI tailoring");

    const raw = await req.text();
    if (raw.length > MAX_BODY) return err(413, "TOO_LARGE", "Request too large");
    let body: {
      projectId?: unknown;
      csv?: unknown;
      jobUrl?: unknown;
      jobText?: unknown;
      idempotencyKey?: unknown;
    };
    try {
      body = JSON.parse(raw);
    } catch {
      return err(400, "BAD_REQUEST", "Invalid JSON");
    }

    const str = (v: unknown) => (typeof v === "string" ? v : undefined);
    let csv = str(body.csv),
      name = "Resume",
      css = "",
      themeId: string | null = null;
    if (str(body.projectId)) {
      const p = await deps.loadProject(user.id, body.projectId as string);
      if (!p) return err(404, "NOT_FOUND", "Project not found");
      csv = p.csv;
      name = p.name;
      css = p.css;
      themeId = p.theme_id;
    }
    if (!csv || csv.length > 100_000)
      return err(400, "BAD_REQUEST", "Provide a resume CSV (max 100 KB)");
    const sampleSections = getResumeSampleSections(csv);
    if (sampleSections.length) {
      return Response.json(
        {
          error: "Replace or clear sample data before tailoring this resume.",
          sampleSections,
        },
        { status: 422 },
      );
    }
    const jobUrl = str(body.jobUrl),
      jobText = str(body.jobText);
    if (!jobUrl && !jobText) return err(400, "BAD_REQUEST", "Provide jobUrl or jobText");
    if (jobText && jobText.length > 20_000)
      return err(400, "BAD_REQUEST", "Job text too long (max 20,000 chars)");

    // Free steps first: fetch the posting before spending a credit.
    let job: { title?: string; text: string };
    if (jobText) job = { text: jobText.trim() };
    else {
      try {
        job = await deps.fetchJob(jobUrl!);
      } catch (e) {
        if (e instanceof JobFetchError)
          return err(e.code === "UNSAFE_URL" ? 400 : 422, `JOB_${e.code}`, e.message);
        throw e;
      }
    }
    if (job.text.length < 100) return err(400, "BAD_REQUEST", "Job description is too short");

    const key = str(body.idempotencyKey) ?? crypto.randomUUID();
    const reservation = await deps.reserveSession(user.id, `legacy-tailor:${key}`);
    if (!reservation.allowed || !reservation.sessionId)
      return err(402, "NO_CREDITS", "No AI credits left");
    const { sessionId } = reservation;

    let result: TailorResult;
    try {
      result = await deps.tailor({ csv, job });
    } catch (e) {
      console.error("AI tailoring failed", e);
      await deps.finishSession(user.id, sessionId, false);
      if (e instanceof TailorError)
        return err(e.code === "INVALID_RESUME" ? 400 : 502, e.code, e.message);
      return err(502, "AI_FAILED", "AI request failed, credit refunded");
    }

    const versionName = `${name} - tailored${job.title ? ` (${job.title.slice(0, 60)})` : ""}`;
    let version: SavedVersion;
    try {
      version = await deps.saveVersion(user.id, {
        name: versionName,
        csv: result.csv,
        css,
        themeId,
      });
    } catch {
      await deps.finishSession(user.id, sessionId, false);
      return err(500, "SAVE_FAILED", "Could not save the new version, credit refunded");
    }

    const creditsLeft = await deps.finishSession(user.id, sessionId, true);

    return Response.json({
      version,
      csv: result.csv,
      changes: result.changes,
      diff: result.diff,
      creditsLeft,
    });
  };
}
