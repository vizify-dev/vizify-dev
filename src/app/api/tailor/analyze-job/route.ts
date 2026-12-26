import { currentUser } from "@/lib/session";
import { fetchJobPage, JobFetchError } from "@/lib/ai/tailor/job-fetch";
import { createClaudeLlmFromEnv, LlmError } from "@/lib/ai/tailor/llm";
import { analyzeJobPostingWithCache } from "@/lib/tailor/job-analysis-cache";

export const maxDuration = 60;

export async function POST(request: Request) {
  if (!(await currentUser()))
    return Response.json({ error: "Sign in to analyze a job." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    jobText?: unknown;
    jobUrl?: unknown;
    title?: unknown;
    company?: unknown;
    apiKey?: unknown;
  } | null;
  if (!body) return Response.json({ error: "Invalid request." }, { status: 400 });

  const jobUrl = typeof body.jobUrl === "string" ? body.jobUrl.trim() : "";
  let text = typeof body.jobText === "string" ? body.jobText.trim() : "";
  let title = typeof body.title === "string" ? body.title.slice(0, 160) : "";
  let company = typeof body.company === "string" ? body.company.slice(0, 160) : "";
  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  if (
    body.apiKey !== undefined &&
    (typeof body.apiKey !== "string" || apiKey.length < 20 || apiKey.length > 256)
  ) {
    return Response.json({ error: "Enter a valid Anthropic API key." }, { status: 400 });
  }
  if (jobUrl && !text) {
    try {
      const job = await fetchJobPage(jobUrl);
      text = job.text;
      title = job.title;
      company = job.company ?? "";
    } catch (error) {
      if (error instanceof JobFetchError) {
        return Response.json(
          { error: error.message, code: `JOB_${error.code}` },
          { status: error.code === "UNSAFE_URL" ? 400 : 422 },
        );
      }
      console.error("Tailor job import failed", error);
      return Response.json({ error: "Could not import this job posting." }, { status: 502 });
    }
  }
  if (text.length < 20 || text.length > 12_000) {
    return Response.json(
      { error: "Paste a job description between 20 and 12,000 characters." },
      { status: 400 },
    );
  }

  try {
    const analysis = await analyzeJobPostingWithCache(
      text,
      { title, company },
      createClaudeLlmFromEnv(apiKey ? { ...process.env, ANTHROPIC_API_KEY: apiKey } : process.env),
    );
    return Response.json({ ...analysis, text, jobUrl: jobUrl || null });
  } catch (error) {
    console.error("Tailor job analysis failed", error);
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
      { error: "Could not extract the role requirements. Try editing the job text and retry." },
      { status: 502 },
    );
  }
}
