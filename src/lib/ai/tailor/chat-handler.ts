import { JobFetchError } from "./job-fetch";
import { err, type TailorDeps } from "./handler";
import { ChatInputError, validateMessages, type ChatResult } from "./chat";
import type { ChatMessage } from "./llm";
import { validateTailored } from "./tailor";
import { parseCsv } from "@/lib/csv-parser";
import { getResumeSampleSections } from "@/lib/resume/sample-data";
import {
  completeChatMessage,
  finishCreditSession,
  getCreditSession,
  reserveChatMessage,
  reserveCreditSession,
  refundChatMessage,
} from "@/lib/tailor/credits";

export interface ChatDeps extends Pick<TailorDeps, "getUser" | "loadProject" | "fetchJob"> {
  chat(input: {
    csv: string;
    messages: ChatMessage[];
    job?: { title?: string; text: string };
    trustedEvidence?: string[];
    apiKey?: string;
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
    const sampleSections = getResumeSampleSections(csv);
    if (sampleSections.length) {
      return Response.json(
        {
          error: "Replace or clear sample data before using AI chat.",
          sampleSections,
        },
        { status: 422 },
      );
    }

    let job: { title?: string; text: string } | undefined;
    const jobUrl = str(body.jobUrl),
      jobText = str(body.jobText);
    const trustedEvidence = Array.isArray(body.trustedEvidence)
      ? body.trustedEvidence
          .filter(
            (item): item is string =>
              typeof item === "string" && item.trim().length >= 5 && item.length <= 500,
          )
          .slice(0, 10)
      : [];
    if (jobText) {
      if (jobText.length > 20_000)
        return err(400, "BAD_REQUEST", "Job text too long (max 20,000 chars)");
      const text = jobText.trim();
      if (text.length < 20)
        return err(400, "BAD_REQUEST", "Job description must be at least 20 characters");
      job = { text, title: str(body.title) };
    } else if (jobUrl) {
      try {
        job = await deps.fetchJob(jobUrl);
      } catch (e) {
        if (e instanceof JobFetchError)
          return err(e.code === "UNSAFE_URL" ? 400 : 422, `JOB_${e.code}`, e.message);
        throw e;
      }
    }

    const key = str(body.idempotencyKey);
    if (!key || key.length < 8 || key.length > 140)
      return err(400, "BAD_REQUEST", "A valid idempotency key is required");
    if (
      body.apiKey !== undefined &&
      (typeof body.apiKey !== "string" ||
        body.apiKey.trim().length < 20 ||
        body.apiKey.trim().length > 256)
    )
      return err(400, "BAD_REQUEST", "The API key is invalid");
    const ownKey = typeof body.apiKey === "string" && body.apiKey.trim().length >= 20;
    let sessionId = str(body.sessionId);
    let newSession = false;
    if (!sessionId) {
      const session = await reserveCreditSession(user.id, `chat-session:${key}`, ownKey);
      if (!session.allowed || !session.sessionId)
        return Response.json(
          { code: "NO_CREDITS", balance: session.balance, error: "You are out of Tailor credits." },
          { status: 402 },
        );
      sessionId = session.sessionId;
      newSession = Boolean(session.created);
    }
    let reserved: Awaited<ReturnType<typeof reserveChatMessage>>;
    try {
      reserved = await reserveChatMessage(
        user.id,
        sessionId,
        key,
        body.confirmExtraCredit === true,
        ownKey,
        newSession,
      );
    } catch (e) {
      if (newSession) await finishCreditSession(user.id, sessionId, false);
      throw e;
    }
    if (!reserved.allowed) {
      if (reserved.code === "NEED_MESSAGE_CREDIT")
        return Response.json(
          {
            code: reserved.code,
            balance: reserved.balance,
            messagesRemaining: 0,
            error: "Use one credit for 10 more Ask Tru messages?",
          },
          { status: 409 },
        );
      if (newSession) await finishCreditSession(user.id, sessionId, false);
      if (reserved.code === "NO_CREDITS")
        return Response.json(
          {
            code: "NO_CREDITS",
            balance: reserved.balance,
            messagesRemaining: 0,
            error: "You are out of Tailor credits.",
          },
          { status: 402 },
        );
      return Response.json(
        {
          code: reserved.code ?? "SESSION_UNAVAILABLE",
          error: "This Tailor session is no longer available.",
        },
        { status: 409 },
      );
    }
    if (reserved.replay && reserved.response) return Response.json(reserved.response);
    try {
      const result = await deps.chat({
        csv,
        messages,
        job,
        trustedEvidence,
        ...(ownKey ? { apiKey: (body.apiKey as string).trim() } : {}),
      });
      const responseBody = {
        ...result,
        sessionId,
        creditsLeft: reserved.balance,
        balance: reserved.balance,
        messagesRemaining: reserved.messagesRemaining ?? 0,
      };
      await completeChatMessage(user.id, key, responseBody);
      return Response.json(responseBody);
    } catch (e) {
      await refundChatMessage(user.id, key);
      if (e instanceof ChatInputError) return err(400, "BAD_REQUEST", e.message);
      return err(502, "AI_FAILED", "AI request failed. Your credit was refunded.");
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
    const sampleSections = getResumeSampleSections(p.csv);
    if (sampleSections.length) {
      return Response.json(
        {
          error: "Replace or clear sample data before applying AI changes.",
          sampleSections,
        },
        { status: 422 },
      );
    }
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

export async function getChatSession(
  req: Request,
  getUser: ChatDeps["getUser"],
): Promise<Response> {
  const user = await getUser(req);
  if (!user) return err(401, "UNAUTHENTICATED", "Sign in first");
  const id = new URL(req.url).searchParams.get("sessionId");
  if (!id || id.length > 64) return err(400, "BAD_REQUEST", "Provide a session id");
  const session = await getCreditSession(user.id, id);
  if (!session) return err(404, "NOT_FOUND", "Tailor session not found");
  return Response.json(session);
}
