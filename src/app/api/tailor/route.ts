import { z } from "zod";
import { currentUser } from "@/lib/session";
import { createClaudeLlmFromEnv, LlmError } from "@/lib/ai/tailor/llm";
import { createTailorProposal } from "@/lib/tailor/proposal";
import { readProjectForUser } from "@/lib/project-server";
import { finishCreditSession, getCreditBalance, reserveCreditSession } from "@/lib/tailor/credits";
import { getResumeSampleSections } from "@/lib/resume/sample-data";

export const maxDuration = 60;

const RequestSchema = z
  .object({
    projectId: z.string().uuid().optional(),
    idempotencyKey: z.string().min(8).max(140),
    apiKey: z.string().trim().min(20).max(256).optional(),
    csv: z.string().min(1).max(100_000),
    role: z.string().max(160).default(""),
    company: z.string().max(160).default(""),
    jobText: z.string().trim().min(20).max(12_000),
    requiredSkills: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
    missingSkills: z
      .array(
        z
          .object({
            skill: z.string().trim().min(1).max(80),
            used: z.boolean(),
            proof: z.string().max(500),
          })
          .strict(),
      )
      .max(20),
  })
  .strict();

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to tailor a resume." }, { status: 401 });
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
    return Response.json({ error: "The resume or job details are incomplete." }, { status: 400 });
  const input = parsed.data;
  let savedProjectCsv = "";
  if (input.projectId) {
    const project = await readProjectForUser(user.id, input.projectId).catch(() => null);
    if (!project || project.view !== "resume") {
      return Response.json({ error: "The resume project could not be found." }, { status: 404 });
    }
    savedProjectCsv = project.csv ?? "";
  }
  const sampleSections = [
    ...new Set([
      ...getResumeSampleSections(input.csv),
      ...(savedProjectCsv ? getResumeSampleSections(savedProjectCsv) : []),
    ]),
  ];
  if (sampleSections.length) {
    return Response.json(
      {
        error: "Replace or clear sample data before tailoring this resume.",
        sampleSections,
      },
      { status: 422 },
    );
  }
  if (input.missingSkills.some((item) => item.used && item.proof.trim().length < 5)) {
    return Response.json(
      { error: "Add at least five characters of proof for every skill you confirm." },
      { status: 400 },
    );
  }

  let sessionId: string | undefined;
  try {
    const reserved = await reserveCreditSession(
      user.id,
      `tailor:${input.idempotencyKey}`,
      Boolean(input.apiKey),
    );
    if (!reserved.allowed || !reserved.sessionId) {
      if (reserved.code && reserved.code !== "NO_CREDITS") {
        return Response.json(
          {
            error: "This tailor request was already refunded. Start a new request.",
            code: reserved.code,
          },
          { status: 409 },
        );
      }
      const wallet = await getCreditBalance(user.id);
      return Response.json(
        { error: "You are out of Tailor credits.", code: "NO_CREDITS", balance: wallet.balance },
        { status: 402 },
      );
    }
    sessionId = reserved.sessionId;
    const proposal = await createTailorProposal(
      {
        csv: input.csv,
        job: { role: input.role, company: input.company, text: input.jobText },
        requiredSkills: input.requiredSkills,
        missingSkills: input.missingSkills,
      },
      createClaudeLlmFromEnv(
        input.apiKey ? { ...process.env, ANTHROPIC_API_KEY: input.apiKey } : process.env,
      ),
    );
    if (
      !proposal.rewrites.length &&
      !proposal.priority.bulletOrder.length &&
      !proposal.priority.skillOrder.length
    ) {
      await finishCreditSession(user.id, sessionId, false);
      return Response.json(
        { error: "No supported resume changes were found for this job." },
        { status: 422 },
      );
    }
    let balanceAfter = reserved.balance;
    try {
      if (sessionId) balanceAfter = await finishCreditSession(user.id, sessionId, true);
    } catch (creditError) {
      console.error("Tailor proposal succeeded but session finalization failed", creditError);
    }
    return Response.json({ proposal, sessionId, balance: balanceAfter, messagesRemaining: 10 });
  } catch (error) {
    if (sessionId) {
      try {
        await finishCreditSession(user.id, sessionId, false);
      } catch (refundError) {
        console.error("Tailor quota refund failed", refundError);
      }
    }
    console.error("Tailor proposal failed", error);
    if (error instanceof LlmError && (error.status === 503 || error.status === 529)) {
      return Response.json(
        {
          error: "Claude is temporarily overloaded. Please wait a moment and try again.",
          code: "CLAUDE_BUSY",
        },
        { status: 503 },
      );
    }
    if (error instanceof LlmError && error.status === 429) {
      return Response.json(
        {
          error: "Claude's request limit was reached. Please wait and try again.",
          code: "CLAUDE_RATE_LIMIT",
        },
        { status: 429 },
      );
    }
    return Response.json(
      { error: "Claude could not create a verified proposal. Your credit was refunded." },
      { status: 502 },
    );
  }
}
