/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect } from "vitest";
import { assertPublicUrl, isPrivateIp } from "@/lib/ai/tailor/ssrf";
import { extractJob, htmlToText } from "@/lib/ai/tailor/html";
import { fetchJobPage, JobFetchError } from "@/lib/ai/tailor/job-fetch";
import { diffLines, diffRows } from "@/lib/ai/tailor/diff";
import {
  parseModelOutput,
  tailorResume,
  TailorError,
  validateTailored,
} from "@/lib/ai/tailor/tailor";
import { parseCsv } from "@/lib/csv-parser";
import { JOB_HTML, RESUME, TAILORED, modelReply, publicResolver, JOB_TEXT } from "./fixtures";

describe("ssrf", () => {
  it.each([
    "10.0.0.1",
    "127.0.0.1",
    "169.254.169.254",
    "192.168.1.5",
    "172.20.0.1",
    "::1",
    "fd00::1",
    "::ffff:127.0.0.1",
    "100.64.0.1",
  ])("blocks %s", (ip) => expect(isPrivateIp(ip)).toBe(true));
  it("allows public ip", () => expect(isPrivateIp("93.184.216.34")).toBe(false));
  it("rejects bad schemes/hosts", async () => {
    for (const u of [
      "file:///etc/passwd",
      "ftp://x.com",
      "http://localhost/x",
      "http://169.254.169.254/latest",
      "https://u:p@x.com",
      "not a url",
      "http://[::1]/",
    ])
      await expect(assertPublicUrl(u, publicResolver)).rejects.toThrow();
  });
  it("rejects host resolving to private ip", async () =>
    expect(assertPublicUrl("https://evil.com", async () => ["10.1.1.1"])).rejects.toThrow());
  it("accepts public host", async () =>
    expect((await assertPublicUrl("https://jobs.example.com/a", publicResolver)).hostname).toBe(
      "jobs.example.com",
    ));
});

describe("html extraction", () => {
  it("strips scripts/nav and decodes entities", () => {
    const t = htmlToText(JOB_HTML);
    expect(t).toContain("REST & GraphQL");
    expect(t).not.toContain("evil()");
    expect(t).not.toContain("menu");
  });
  it("prefers JobPosting JSON-LD", () => {
    const html = `<title>x</title><script type="application/ld+json">{"@graph":[{"@type":"JobPosting","title":"SRE","hiringOrganization":{"name":"Acme"},"description":"<p>Run &amp; scale systems</p>"}]}</script>`;
    const j = extractJob(html);
    expect(j.title).toBe("SRE");
    expect(j.text).toContain("Company: Acme");
    expect(j.text).toContain("Run & scale systems");
  });
});

const page =
  (body: string, init: ResponseInit = {}) =>
  async () =>
    new Response(body, { status: 200, headers: { "content-type": "text/html" }, ...init });

describe("fetchJobPage", () => {
  it("fetches and extracts", async () => {
    const j = await fetchJobPage("https://jobs.example.com/1", {
      fetchImpl: page(JOB_HTML) as any,
      resolve: publicResolver,
    });
    expect(j.title).toBe("Backend Engineer");
    expect(j.text).toContain("NestJS");
  });
  it("blocks redirect to private address", async () => {
    const f = (async () =>
      new Response(null, { status: 302, headers: { location: "http://169.254.169.254/" } })) as any;
    await expect(
      fetchJobPage("https://jobs.example.com/1", { fetchImpl: f, resolve: publicResolver }),
    ).rejects.toMatchObject({ code: "UNSAFE_URL" });
  });
  it("follows safe redirect", async () => {
    let n = 0;
    const f = (async () =>
      n++ === 0
        ? new Response(null, { status: 301, headers: { location: "/final" } })
        : new Response(JOB_HTML, { headers: { "content-type": "text/html" } })) as any;
    expect(
      (await fetchJobPage("https://jobs.example.com/1", { fetchImpl: f, resolve: publicResolver }))
        .title,
    ).toBe("Backend Engineer");
  });
  it("rejects oversize, non-html, short pages, redirect loops", async () => {
    await expect(
      fetchJobPage("https://a.com/", {
        fetchImpl: page("x".repeat(5000)) as any,
        resolve: publicResolver,
        maxBytes: 1000,
      }),
    ).rejects.toMatchObject({ code: "TOO_LARGE" });
    await expect(
      fetchJobPage("https://a.com/", {
        fetchImpl: page("{}", { headers: { "content-type": "application/json" } }) as any,
        resolve: publicResolver,
      }),
    ).rejects.toBeInstanceOf(JobFetchError);
    await expect(
      fetchJobPage("https://a.com/", {
        fetchImpl: page("<p>Please log in</p>") as any,
        resolve: publicResolver,
      }),
    ).rejects.toMatchObject({ code: "UNREADABLE" });
    const loop = (async () =>
      new Response(null, { status: 302, headers: { location: "https://a.com/" } })) as any;
    await expect(
      fetchJobPage("https://a.com/", { fetchImpl: loop, resolve: publicResolver }),
    ).rejects.toMatchObject({ code: "UNREADABLE" });
  });
});

describe("diff", () => {
  it("marks adds, dels, same", () => {
    const d = diffLines(["a", "b", "c"], ["a", "x", "c"]);
    expect(d).toEqual([
      { type: "same", line: "a" },
      { type: "del", line: "b" },
      { type: "add", line: "x" },
      { type: "same", line: "c" },
    ]);
  });
  it("counts changes on real resume", () => {
    const r = diffRows(parseCsv(RESUME), parseCsv(TAILORED));
    expect(r.added).toBe(2);
    expect(r.removed).toBe(2);
  });
});

describe("tailor", () => {
  it("parses model output incl. code fences", () => {
    const p = parseModelOutput(
      "<csv>\n```csv\na,b\n1,2\n```\n</csv><changes>- one\n- two</changes>",
    )!;
    expect(p.csv).toBe("a,b\n1,2");
    expect(p.changes).toEqual(["one", "two"]);
    expect(parseModelOutput("no tags")).toBeNull();
  });
  it("validates header, columns, size", () => {
    const o = parseCsv(RESUME);
    expect(validateTailored(o, parseCsv("section,key\nx,y"))).toMatch(/header/);
    expect(validateTailored(o, parseCsv("section,key,value\na,b,c,d"))).toMatch(/columns/);
    expect(validateTailored(o, parseCsv(TAILORED))).toBeNull();
  });
  it("returns tailored csv + diff and leaves input untouched", async () => {
    const calls: string[] = [];
    const r = await tailorResume(
      { csv: RESUME, job: { text: JOB_TEXT } },
      {
        llm: async ({ user }) => {
          calls.push(user);
          return modelReply();
        },
      },
    );
    expect(r.csv).toContain("Node.js / NestJS");
    expect(r.diff.added).toBe(2);
    expect(calls[0]).toContain("<job_posting>");
  });
  it("retries once with feedback, then succeeds", async () => {
    const replies = [modelReply("wrong,header\n1,2\n"), modelReply()];
    const users: string[] = [];
    const r = await tailorResume(
      { csv: RESUME, job: { text: JOB_TEXT } },
      {
        llm: async ({ user }) => {
          users.push(user);
          return replies.shift()!;
        },
      },
    );
    expect(users[1]).toMatch(/header row changed/);
    expect(r.changes.length).toBe(2);
  });
  it("fails after two bad outputs", async () => {
    await expect(
      tailorResume({ csv: RESUME, job: { text: JOB_TEXT } }, { llm: async () => "garbage" }),
    ).rejects.toBeInstanceOf(TailorError);
  });
  it("rejects a 1-line resume", async () => {
    await expect(
      tailorResume({ csv: "a,b", job: { text: JOB_TEXT } }, { llm: async () => "" }),
    ).rejects.toMatchObject({ code: "INVALID_RESUME" });
  });
});
