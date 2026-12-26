import { assertPublicUrl, UnsafeUrlError, type Resolver } from "./ssrf";
import { extractJob, type JobPage } from "./html";

export class JobFetchError extends Error {
  constructor(
    public code: "UNSAFE_URL" | "UNREADABLE" | "TOO_LARGE",
    message: string,
  ) {
    super(message);
  }
}
export const MAX_JOB_CHARS = 12_000;
const MAX_REDIRECTS = 3;

export async function fetchJobPage(
  rawUrl: string,
  o: { fetchImpl?: typeof fetch; resolve?: Resolver; maxBytes?: number; timeoutMs?: number } = {},
): Promise<JobPage> {
  const { fetchImpl = fetch, maxBytes = 1_500_000, timeoutMs = 8_000 } = o;
  let current = rawUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let url: URL;
    try {
      url = await assertPublicUrl(current, o.resolve);
    } catch (e) {
      if (e instanceof UnsafeUrlError) throw new JobFetchError("UNSAFE_URL", e.message);
      throw e;
    }
    if (/(^|\.)linkedin\.com$/i.test(url.hostname)) {
      throw new JobFetchError(
        "UNREADABLE",
        "LinkedIn blocks automated reads. Paste the job description instead.",
      );
    }

    let res: Response;
    try {
      res = await fetchImpl(url, {
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; VizifyBot/1.0)",
          accept: "text/html,text/plain",
        },
      });
    } catch {
      throw new JobFetchError("UNREADABLE", "Could not reach the job page");
    }

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new JobFetchError("UNREADABLE", "Bad redirect");
      current = new URL(loc, url).toString();
      continue;
    }
    if (!res.ok) throw new JobFetchError("UNREADABLE", `Job page returned ${res.status}`);
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/(html|plain)|application\/xhtml/i.test(type))
      throw new JobFetchError("UNREADABLE", "Job page is not HTML");

    const reader = res.body?.getReader();
    if (!reader) throw new JobFetchError("UNREADABLE", "Empty response");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new JobFetchError("TOO_LARGE", "Job page is too large");
      }
      chunks.push(value);
    }
    const job = extractJob(Buffer.concat(chunks).toString("utf8"));
    if (job.text.length < 200)
      throw new JobFetchError(
        "UNREADABLE",
        "Not enough text on the page (login wall?). Paste the job description instead.",
      );
    return {
      title: job.title,
      text: job.text.slice(0, MAX_JOB_CHARS),
      ...(job.company ? { company: job.company } : {}),
    };
  }
  throw new JobFetchError("UNREADABLE", "Too many redirects");
}
