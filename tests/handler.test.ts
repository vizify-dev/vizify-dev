/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { makeTailorHandler, type TailorDeps } from "@/lib/ai/tailor/handler";
import { fetchJobPage } from "@/lib/ai/tailor/job-fetch";
import { createClaude } from "@/lib/ai/tailor/llm";
import { tailorResume } from "@/lib/ai/tailor/tailor";
import { JOB_HTML, JOB_TEXT, RESUME, modelReply, publicResolver } from "./fixtures";

// ---- in-memory fake of Supabase side ----
function fakeDb(credits = 3) {
  const db = {
    credits,
    projects: new Map<string, any>([
      [
        "p1",
        {
          name: "My Resume",
          csv: RESUME,
          css: "body{}",
          theme_id: "resume-sidebar",
          user_id: "u1",
        },
      ],
    ]),
    saved: [] as any[],
  };
  return db;
}
function makeDeps(
  db: ReturnType<typeof fakeDb>,
  over: Partial<TailorDeps> = {},
  user: string | null = "u1",
): TailorDeps {
  return {
    getUser: async () => (user ? { id: user } : null),
    loadProject: async (uid, id) => {
      const p = db.projects.get(id);
      return p && p.user_id === uid ? p : null;
    },
    reserveSession: async () => {
      if (db.credits <= 0) return { allowed: false, balance: db.credits };
      db.credits--;
      return { allowed: true, sessionId: "session-1", balance: db.credits };
    },
    finishSession: async (_userId, _sessionId, succeeded) => {
      if (!succeeded) db.credits++;
      return db.credits;
    },
    saveVersion: async (uid, v) => {
      const id = `v${db.saved.length + 1}`;
      db.saved.push({ id, uid, ...v });
      return { id, name: v.name };
    },
    fetchJob: async () => ({ title: "Backend Engineer", text: JOB_TEXT }),
    tailor: (i) => tailorResume(i, { llm: async () => modelReply() }),
    ...over,
  };
}
const post = (h: (r: Request) => Promise<Response>, body: unknown) =>
  h(
    new Request("http://x/api/ai/tailor", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("POST /api/ai/tailor (handler)", () => {
  it("401 when signed out", async () => {
    const r = await post(makeTailorHandler(makeDeps(fakeDb(), {}, null)), {
      projectId: "p1",
      jobUrl: "https://a.com",
    });
    expect(r.status).toBe(401);
  });
  it("400 on bad json / missing job / missing csv", async () => {
    const h = makeTailorHandler(makeDeps(fakeDb()));
    expect((await post(h, "{nope")).status).toBe(400);
    expect((await post(h, { projectId: "p1" })).status).toBe(400);
    expect((await post(h, { jobText: JOB_TEXT })).status).toBe(400);
  });
  it("404 for someone else's project", async () => {
    const r = await post(makeTailorHandler(makeDeps(fakeDb(), {}, "intruder")), {
      projectId: "p1",
      jobUrl: "https://a.com",
    });
    expect(r.status).toBe(404);
  });
  it("happy path: new version saved, original untouched, credit spent", async () => {
    const db = fakeDb();
    const r = await post(makeTailorHandler(makeDeps(db)), {
      projectId: "p1",
      jobUrl: "https://a.com/job",
    });
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j.creditsLeft).toBe(2);
    expect(j.version.name).toBe("My Resume - tailored (Backend Engineer)");
    expect(j.diff.added).toBe(2);
    expect(db.saved[0]).toMatchObject({ css: "body{}", themeId: "resume-sidebar" });
    expect(db.projects.get("p1").csv).toBe(RESUME); // original not overwritten
  });
  it("402 with zero credits, nothing saved, LLM never called", async () => {
    const db = fakeDb(0);
    let called = false;
    const r = await post(
      makeTailorHandler(
        makeDeps(db, {
          tailor: async () => {
            called = true;
            throw new Error();
          },
        }),
      ),
      { projectId: "p1", jobText: JOB_TEXT },
    );
    expect(r.status).toBe(402);
    expect(called).toBe(false);
    expect(db.saved).toHaveLength(0);
  });
  it("refunds credit when AI fails", async () => {
    const db = fakeDb(1);
    const r = await post(
      makeTailorHandler(
        makeDeps(db, {
          tailor: async () => {
            throw new Error("boom");
          },
        }),
      ),
      { projectId: "p1", jobText: JOB_TEXT },
    );
    expect(r.status).toBe(502);
    expect(db.credits).toBe(1);
  });
  it("refunds credit when save fails", async () => {
    const db = fakeDb(1);
    const r = await post(
      makeTailorHandler(
        makeDeps(db, {
          saveVersion: async () => {
            throw new Error("db");
          },
        }),
      ),
      { projectId: "p1", jobText: JOB_TEXT },
    );
    expect(r.status).toBe(500);
    expect(db.credits).toBe(1);
  });
  it("job fetch failure does not spend a credit", async () => {
    const { JobFetchError } = await import("@/lib/ai/tailor/job-fetch");
    const db = fakeDb(1);
    const r = await post(
      makeTailorHandler(
        makeDeps(db, {
          fetchJob: async () => {
            throw new JobFetchError("UNSAFE_URL", "Host not allowed");
          },
        }),
      ),
      { projectId: "p1", jobUrl: "http://169.254.169.254" },
    );
    expect(r.status).toBe(400);
    expect(db.credits).toBe(1);
  });
  it("concurrent requests cannot overspend credits", async () => {
    const db = fakeDb(2);
    const h = makeTailorHandler(makeDeps(db));
    const rs = await Promise.all(
      [1, 2, 3, 4].map(() => post(h, { projectId: "p1", jobText: JOB_TEXT })),
    );
    expect(rs.filter((r) => r.status === 200)).toHaveLength(2);
    expect(rs.filter((r) => r.status === 402)).toHaveLength(2);
  });
});

// ---- real HTTP stack: local "job site" + local fake Anthropic API ----
describe("end-to-end over real HTTP (stub job site + stub Anthropic)", () => {
  let jobSrv: http.Server, llmSrv: http.Server;
  let jobPort = 0,
    llmPort = 0;
  let seen: any;
  beforeAll(async () => {
    jobSrv = http
      .createServer((_, res) => {
        res.setHeader("content-type", "text/html");
        res.end(JOB_HTML);
      })
      .listen(0);
    llmSrv = http
      .createServer((req, res) => {
        let b = "";
        req.on("data", (c) => (b += c));
        req.on("end", () => {
          seen = { url: req.url, headers: req.headers, body: JSON.parse(b) };
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ content: [{ type: "text", text: modelReply() }] }));
        });
      })
      .listen(0);
    await new Promise((r) => setTimeout(r, 50));
    jobPort = (jobSrv.address() as AddressInfo).port;
    llmPort = (llmSrv.address() as AddressInfo).port;
  });
  afterAll(() => {
    jobSrv.close();
    llmSrv.close();
  });

  it("fetches the page, calls the Messages API correctly, returns a diff", async () => {
    const db = fakeDb();
    const llm = createClaude({ apiKey: "test-key", baseUrl: `http://127.0.0.1:${llmPort}` });
    // Public hostname passes the SSRF check; transport is rewritten to the local stub over real HTTP.
    const toStub = ((u: URL, init?: RequestInit) =>
      fetch(`http://127.0.0.1:${jobPort}${new URL(u).pathname}`, init)) as typeof fetch;
    const deps = makeDeps(db, {
      fetchJob: (u) => fetchJobPage(u, { resolve: publicResolver, fetchImpl: toStub }),
      tailor: (i) => tailorResume(i, { llm }),
    });
    const blocked = await post(makeTailorHandler(deps), {
      projectId: "p1",
      jobUrl: `http://127.0.0.1:${jobPort}/x`,
    });
    expect(blocked.status).toBe(400); // literal private IP rejected before any request
    const ok = await post(makeTailorHandler(deps), {
      projectId: "p1",
      jobUrl: "https://jobs.example.com/x",
    });
    expect(ok.status).toBe(200);
    const j = await ok.json();
    expect(j.csv).toContain("NestJS");
    expect(seen.url).toBe("/v1/messages");
    expect(seen.headers["x-api-key"]).toBe("test-key");
    expect(seen.headers["anthropic-version"]).toBe("2026-10-21");
    expect(seen.body.messages[0].content).toContain("<job_posting>");
    expect(seen.body.messages[0].content).toContain("Backend Engineer");
    expect(seen.body.messages[0].content).not.toContain("evil()");
  });
});

describe.skipIf(!process.env.ANTHROPIC_API_KEY)("live Anthropic (set ANTHROPIC_API_KEY)", () => {
  it("tailors a real resume", async () => {
    const r = await tailorResume(
      { csv: RESUME, job: { text: JOB_TEXT } },
      { llm: createClaude({ apiKey: process.env.ANTHROPIC_API_KEY! }) },
    );
    expect(r.csv.split("\n")[0]).toBe("section,key,value");
  }, 90_000);
});
