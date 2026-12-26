const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : " ";
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

export function htmlToText(html: string): string {
  return decode(
    html
      .replace(/<(script|style|noscript|svg|head|nav|footer)\b[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>|<br\s*\/?>/gi, "\n")
      .replace(/<li\b[^>]*>/gi, "- ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export type JobPage = { title: string; text: string; company?: string };

function readMeta(html: string, key: string): string {
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = tag[0];
    const name = attrs.match(/\b(?:property|name)=["']([^"']+)["']/i)?.[1];
    if (name?.toLowerCase() !== key.toLowerCase()) continue;
    return decode(attrs.match(/\bcontent=["']([^"']*)["']/i)?.[1] ?? "").trim();
  }
  return "";
}

function findJobPosting(node: unknown): Record<string, unknown> | null {
  if (Array.isArray(node)) {
    for (const n of node) {
      const f = findJobPosting(n);
      if (f) return f;
    }
    return null;
  }
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    const t = o["@type"];
    if (t === "JobPosting" || (Array.isArray(t) && t.includes("JobPosting"))) return o;
    return findJobPosting(o["@graph"]);
  }
  return null;
}

/** Prefers schema.org JobPosting JSON-LD (clean), falls back to visible page text. */
export function extractJob(html: string): JobPage {
  const pageTitle =
    readMeta(html, "og:title") ||
    decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim();
  for (const m of html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const job = findJobPosting(JSON.parse(m[1]));
      if (job && typeof job.description === "string") {
        const org = (job.hiringOrganization as { name?: string } | undefined)?.name;
        const title = String(job.title ?? pageTitle);
        const text = [title, org && `Company: ${org}`, htmlToText(job.description as string)]
          .filter(Boolean)
          .join("\n");
        return { title, text, ...(org ? { company: org } : {}) };
      }
    } catch {
      /* invalid JSON-LD: try next block / fallback */
    }
  }
  const content =
    html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0] ??
    html.match(/<article\b[^>]*>[\s\S]*?<\/article>/i)?.[0] ??
    html;
  const text = htmlToText(content) || readMeta(html, "description");
  const company = readMeta(html, "og:site_name");
  return { title: pageTitle, text, ...(company ? { company } : {}) };
}
