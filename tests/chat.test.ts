/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import http from "node:http";
import type { AddressInfo } from "node:net";
import {
  chatTurn,
  sanitizeHistory,
  stripBlocks,
  validateMessages,
  ChatInputError,
} from "@/lib/ai/tailor/chat";
import { makeApplyHandler, makeChatHandler, type ChatDeps } from "@/lib/ai/tailor/chat-handler";
import { createClaudeChat, type ChatMessage } from "@/lib/ai/tailor/llm";
import { JOB_TEXT, RESUME, TAILORED, modelReply } from "./fixtures";

const U = (content: string): ChatMessage => ({ role: "user", content });
const A = (content: string): ChatMessage => ({ role: "assistant", content });

describe("message validation", () => {
  it("accepts alternating history ending with user", () =>
    expect(validateMessages([U("a"), A("b"), U("c")])).toHaveLength(3));
  it.each([
    ["not array", "x"],
    ["empty", []],
    ["bad role", [{ role: "system", content: "x" }]],
    ["ends with assistant", [U("a"), A("b")]],
    ["starts with assistant", [A("a"), U("b")]],
    ["two users", [U("a"), U("b")]],
    ["empty content", [U("  ")]],
    ["too long", [U("x".repeat(4001))]],
    ["too many", Array.from({ length: 21 }, (_, i) => (i % 2 ? A("a") : U("a")))],
  ])("rejects %s", (_n, v) => expect(() => validateMessages(v)).toThrow(ChatInputError));
});

describe("history sanitising", () => {
  it("drops old csv proposals from assistant turns only", () => {
    const out = sanitizeHistory([U("<csv>keep</csv> hi"), A(modelReply()), U("more")]);
    expect(out[0].content).toContain("<csv>keep</csv>");
    expect(out[1].content).toBe("(proposed a revised resume)");
  });
  it("strips unclosed blocks", () => expect(stripBlocks("hello <csv>a,b\n1,2")).toBe("hello"));
});

describe("chatTurn", () => {
  const llmOf =
    (replies: string[], log: any[] = []) =>
    async (p: any) => {
      log.push(p);
      return replies.shift()!;
    };
  it("plain answer: no proposal", async () => {
    const r = await chatTurn(
      { csv: RESUME, messages: [U("what is ATS?")] },
      { llm: llmOf(["ATS parses resumes into fields."]) },
    );
    expect(r.proposal).toBeNull();
    expect(r.reply).toMatch(/ATS/);
  });
  it("proposal: validated, diffed, reply stripped of blocks", async () => {
    const log: any[] = [];
    const r = await chatTurn(
      {
        csv: RESUME,
        messages: [U("tailor it")],
        job: { title: "Backend Engineer", text: JOB_TEXT },
      },
      { llm: llmOf(["Done, sharper title.\n" + modelReply()], log) },
    );
    expect(r.proposal!.diff.added).toBe(2);
    expect(r.proposal!.csv).toContain("NestJS");
    expect(r.reply).toBe("Done, sharper title.");
    expect(r.changes).toHaveLength(2);
    expect(log[0].system).toContain("<resume_csv>");
    expect(log[0].system).toContain("<job_posting>");
  });
  it("retries once after invalid csv, with feedback and alternating roles", async () => {
    const log: any[] = [];
    const r = await chatTurn(
      { csv: RESUME, messages: [U("edit")] },
      { llm: llmOf([modelReply("bad,header\n1,2\n"), modelReply()], log) },
    );
    expect(r.proposal).not.toBeNull();
    expect(log[1].messages.map((m: any) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(log[1].messages[2].content).toMatch(/header row changed/);
  });
  it("two invalid proposals -> reply + proposalRejected, no proposal", async () => {
    const r = await chatTurn(
      { csv: RESUME, messages: [U("edit")] },
      { llm: llmOf([modelReply("bad,h\n1,2\n"), modelReply("bad,h\n1,2\n")]) },
    );
    expect(r.proposal).toBeNull();
    expect(r.proposalRejected).toMatch(/header/);
  });
  it("truncated csv block counts as invalid", async () => {
    const r = await chatTurn(
      { csv: RESUME, messages: [U("edit")] },
      { llm: llmOf(["<csv>section,key,value\nprofile", "ok no csv now"]) },
    );
    expect(r.proposal).toBeNull();
  });
  it("identical csv -> no proposal", async () => {
    const r = await chatTurn(
      { csv: RESUME, messages: [U("edit")] },
      { llm: llmOf([modelReply(RESUME)]) },
    );
    expect(r.proposal).toBeNull();
  });
});

// ---------- handlers ----------
function fakeDb(credits = 3) {
  return {
    credits,
    saved: [] as any[],
    projects: new Map<string, any>([
      ["p1", { name: "My Resume", csv: RESUME, css: "body{}", theme_id: "t1", user_id: "u1" }],
    ]),
  };
}
function deps(
  db: ReturnType<typeof fakeDb>,
  over: Partial<ChatDeps> = {},
  user: string | null = "u1",
): ChatDeps & { saveVersion: any } {
  return {
    getUser: async () => (user ? { id: user } : null),
    loadProject: async (uid, id) => {
      const p = db.projects.get(id);
      return p && p.user_id === uid ? p : null;
    },
    consumeCredit: async () => (db.credits > 0 ? --db.credits : null),
    refundCredit: async () => {
      db.credits++;
    },
    fetchJob: async () => ({ title: "Backend Engineer", text: JOB_TEXT }),
    saveVersion: async (_u: string, v: any) => {
      db.saved.push(v);
      return { id: `v${db.saved.length}`, name: v.name };
    },
    chat: (i) => chatTurn(i, { llm: async () => "Sure.\n" + modelReply() }),
    ...over,
  };
}
const post = (h: (r: Request) => Promise<Response>, body: unknown) =>
  h(
    new Request("http://x/", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

describe("POST /api/ai/chat", () => {
  it("401 / 400 / 404", async () => {
    expect(
      (
        await post(makeChatHandler(deps(fakeDb(), {}, null)), {
          projectId: "p1",
          messages: [U("hi")],
        })
      ).status,
    ).toBe(401);
    const h = makeChatHandler(deps(fakeDb()));
    expect((await post(h, "{bad")).status).toBe(400);
    expect((await post(h, { projectId: "p1", messages: [] })).status).toBe(400);
    expect((await post(h, { messages: [U("hi")] })).status).toBe(400);
    expect(
      (
        await post(makeChatHandler(deps(fakeDb(), {}, "intruder")), {
          projectId: "p1",
          messages: [U("hi")],
        })
      ).status,
    ).toBe(404);
  });
  it("happy path returns reply + proposal, spends one credit", async () => {
    const db = fakeDb();
    const r = await post(makeChatHandler(deps(db)), {
      projectId: "p1",
      messages: [U("tailor")],
      jobUrl: "https://a.com/j",
    });
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j.reply).toBe("Sure.");
    expect(j.proposal.diff.added).toBe(2);
    expect(j.creditsLeft).toBe(2);
    expect(db.projects.get("p1").csv).toBe(RESUME);
  });
  it("402 with no credits; job fetch error spends nothing; AI failure refunds", async () => {
    expect(
      (await post(makeChatHandler(deps(fakeDb(0))), { projectId: "p1", messages: [U("hi")] }))
        .status,
    ).toBe(402);
    const { JobFetchError } = await import("@/lib/ai/tailor/job-fetch");
    const d1 = fakeDb(1);
    const r1 = await post(
      makeChatHandler(
        deps(d1, {
          fetchJob: async () => {
            throw new JobFetchError("UNSAFE_URL", "no");
          },
        }),
      ),
      { projectId: "p1", messages: [U("hi")], jobUrl: "http://10.0.0.1" },
    );
    expect(r1.status).toBe(400);
    expect(d1.credits).toBe(1);
    const d2 = fakeDb(1);
    const r2 = await post(
      makeChatHandler(
        deps(d2, {
          chat: async () => {
            throw new Error("x");
          },
        }),
      ),
      { projectId: "p1", messages: [U("hi")] },
    );
    expect(r2.status).toBe(502);
    expect(d2.credits).toBe(1);
  });
  it("concurrent turns cannot overspend", async () => {
    const db = fakeDb(2);
    const h = makeChatHandler(deps(db));
    const rs = await Promise.all(
      [1, 2, 3, 4].map(() => post(h, { projectId: "p1", messages: [U("hi")] })),
    );
    expect(rs.map((r) => r.status).sort()).toEqual([200, 200, 402, 402]);
  });
});

describe("POST /api/ai/chat/apply", () => {
  it("saves a valid revision as a new version, free", async () => {
    const db = fakeDb(0);
    const r = await post(makeApplyHandler(deps(db)), { projectId: "p1", csv: TAILORED });
    expect(r.status).toBe(200);
    expect(db.saved[0]).toMatchObject({
      name: "My Resume - AI revision",
      css: "body{}",
      themeId: "t1",
    });
    expect(db.projects.get("p1").csv).toBe(RESUME);
  });
  it("rejects tampered csv, other users, signed out", async () => {
    const db = fakeDb();
    expect(
      (await post(makeApplyHandler(deps(db)), { projectId: "p1", csv: "evil,header\n1,2\n" }))
        .status,
    ).toBe(400);
    expect(
      (await post(makeApplyHandler(deps(db, {}, "intruder")), { projectId: "p1", csv: TAILORED }))
        .status,
    ).toBe(404);
    expect(
      (await post(makeApplyHandler(deps(db, {}, null)), { projectId: "p1", csv: TAILORED })).status,
    ).toBe(401);
    expect(db.saved).toHaveLength(0);
  });
});

describe("end-to-end over real HTTP (stub Anthropic)", () => {
  let srv: http.Server,
    port = 0;
  const seen: any[] = [];
  beforeAll(async () => {
    srv = http
      .createServer((req, res) => {
        let b = "";
        req.on("data", (c) => (b += c));
        req.on("end", () => {
          const body = JSON.parse(b);
          seen.push({ headers: req.headers, body });
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ content: [{ type: "text", text: "Sure.\n" + modelReply() }] }));
        });
      })
      .listen(0);
    await new Promise((r) => setTimeout(r, 50));
    port = (srv.address() as AddressInfo).port;
  });
  afterAll(() => srv.close());
  it("sends a correct multi-turn Messages API request and returns a proposal", async () => {
    const llm = createClaudeChat({ apiKey: "k", baseUrl: `http://127.0.0.1:${port}` });
    const d = deps(fakeDb(), { chat: (i) => chatTurn(i, { llm }) });
    const r = await post(makeChatHandler(d), {
      projectId: "p1",
      jobText: JOB_TEXT,
      messages: [U("hi"), A("Hello! " + modelReply()), U("tailor it")],
    });
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j.proposal.csv).toContain("NestJS");
    const req = seen[0];
    expect(req.headers["x-api-key"]).toBe("k");
    expect(req.body.messages.map((m: any) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(req.body.messages[1].content).not.toContain("<csv>"); // old proposal not replayed
    expect(req.body.system).toContain("<resume_csv>");
    expect(req.body.system).toContain("<job_posting>");
  });
});
