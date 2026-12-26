import { currentUser } from "@/lib/session";
import { fetchJobPage, JobFetchError } from "@/lib/ai/tailor/job-fetch";

const MAX_URL_LENGTH = 2_048;

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to import a job posting." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
  if (!body || typeof body.url !== "string" || body.url.length > MAX_URL_LENGTH) {
    return Response.json({ error: "Enter a valid job posting URL." }, { status: 400 });
  }

  try {
    const job = await fetchJobPage(body.url.trim());
    return Response.json(job);
  } catch (error) {
    if (error instanceof JobFetchError) {
      const status = error.code === "UNSAFE_URL" ? 400 : 422;
      return Response.json({ error: error.message }, { status });
    }
    console.error("Job URL import failed", error);
    return Response.json({ error: "Could not import this job posting." }, { status: 502 });
  }
}
