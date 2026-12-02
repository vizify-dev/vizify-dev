import { JobFetchError } from "./job-fetch";
import { err, type TailorDeps } from "./handler";
import { ChatInputError, validateMessages, type ChatResult } from "./chat";
import type { ChatMessage } from "./llm";
import { validateTailored } from "./tailor";
import { parseCsv } from "@/lib/csv-parser";

export interface ChatDeps extends Pick<
  TailorDeps,
  "getUser" | "loadProject" | "consumeCredit" | "refundCredit" | "fetchJob"
> {
  chat(input: {
    csv: string;
    messages: ChatMessage[];
    job?: { title?: string; text: string };
  }): Promise<ChatResult>;
}
export type ApplyDeps = Pick<TailorDeps, "getUser" | "loadProject" | "saveVersion">;

const MAX_BODY = 250_000;
const str = (v: unknown) => (typeof v === "string" ? v : undefined);

async function readJson(req: Request): Promise<{ body?: Record<string, unknown>; res?: Response }> {
  const raw = await req.text();
  if (raw.length > MAX_BODY) return { res: err(413, "TOO_LARGE", "Request too large") };
  try {
    const b = JSON.parse(raw);
    if (b && typeof b === "object") return { body: b };
  } catch {
    /* fallthrough */
  }
  return { res: err(400, "BAD_REQUEST", "Invalid JSON") };
}

/** POST /api/ai/chat  { projectId | csv, messages, jobUrl? | jobText? } -> { reply, changes, proposal } */
export function makeChatHandler(deps: ChatDeps) {
  return async function POST(req: Request): Promise<Response> {
    const user = await deps.getUser(req);
    if (!user) return err(401, "UNAUTHENTICATED", "Sign in to use AI chat");
    const { body, res } = await readJson(req);
    if (!body) return res!;

    let messages: ChatMessage[];
    try {
      messages = validateMessages(body.messages);
    } catch (e) {
      if (e instanceof ChatInputError) return err(400, "BAD_REQUEST", e.message);
      throw e;
    }

    let csv = str(body.csv);
    if (str(body.projectId)) {
      const p = await deps.loadProject(user.id, body.projectId as string);
      if (!p) return err(404, "NOT_FOUND", "Project not found");
      csv = p.csv;
    }
    if (!csv || csv.length > 100_000)
      return err(400, "BAD_REQUEST", "Provide a resume (projectId or csv, max 100 KB)");

    let job: { title?: string; text: string } | undefined;
    const jobUrl = str(body.jobUrl),
      jobText = str(body.jobText);
    if (jobText) {
      if (jobText.length > 20_000)
        return err(400, "BAD_REQUEST", "Job text too long (max 20,000 chars)");
      job = { text: jobText.trim() };
    } else if (jobUrl) {
      try {
        job = await deps.fetchJob(jobUrl);
      } catch (e) {
        if (e instanceof JobFetchError)
          return err(e.code === "UNSAFE_URL" ? 400 : 422, `JOB_${e.code}`, e.message);
        throw e;
      }
    }

    const left = await deps.consumeCredit(user.id);
    if (left === null) return err(402, "NO_CREDITS", "No AI credits left");
    try {
      const result = await deps.chat({ csv, messages, job });
      return Response.json({ ...result, creditsLeft: left });
    } catch (e) {
      await deps.refundCredit(user.id);
      if (e instanceof ChatInputError) return err(400, "BAD_REQUEST", e.message);
      return err(502, "AI_FAILED", "AI request failed, credit refunded");
    }
  };
}

/** POST /api/ai/chat/apply  { projectId, csv } -> saves the accepted proposal as a NEW version (free, original untouched). */
export function makeApplyHandler(deps: ApplyDeps) {
  return async function POST(req: Request): Promise<Response> {
    const user = await deps.getUser(req);
    if (!user) return err(401, "UNAUTHENTICATED", "Sign in first");
    const { body, res } = await readJson(req);
    if (!body) return res!;
    const projectId = str(body.projectId),
      csv = str(body.csv);
    if (!projectId || !csv || csv.length > 100_000)
      return err(400, "BAD_REQUEST", "Provide projectId and csv");
    const p = await deps.loadProject(user.id, projectId);
    if (!p) return err(404, "NOT_FOUND", "Project not found");
    const problem = validateTailored(parseCsv(p.csv), parseCsv(csv));
    if (problem) return err(400, "INVALID_RESUME", `Revision rejected: ${problem}`);
    try {
      const version = await deps.saveVersion(user.id, {
        name: `${p.name} - AI revision`,
        csv,
        css: p.css,
        themeId: p.theme_id,
      });
      return Response.json({ version });
    } catch {
      return err(500, "SAVE_FAILED", "Could not save the new version");
    }
  };
}
