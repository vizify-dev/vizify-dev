/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from "vitest";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { chatTurn } from "@/lib/ai/tailor/chat";
import { makeApplyHandler, makeChatHandler, type ChatDeps } from "@/lib/ai/tailor/chat-handler";
import { createClaudeChat, type ChatMessage } from "@/lib/ai/tailor/llm";
import { JOB_TEXT, RESUME, TAILORED, modelReply } from "./fixtures";

const creditMocks = vi.hoisted(() => {
  let balance = 3;
  return {
    setBalance(value: number) {
      balance = value;
    },
    reset() {
      balance = 3;
    },
    reserveSession() {
      if (balance <= 0) return { allowed: false, balance: 0, code: "NO_CREDITS", sessionId: null };
      return {
        allowed: true,
        balance,
        sessionId: "test-credit-session",
        created: true,
      };
    },
    reserveMessage() {
      if (balance <= 0)
        return { allowed: false, code: "NO_CREDITS", balance: 0, messagesRemaining: 0 };
      balance -= 1;
      return {
        allowed: true,
        balance,
        messagesRemaining: Math.max(0, balance),
      };
    },
  };
});

vi.mock("@/lib/tailor/credits", () => ({
  reserveCreditSession: async () => creditMocks.reserveSession(),
  finishCreditSession: async () => 1,
  reserveChatMessage: async () => creditMocks.reserveMessage(),
  completeChatMessage: async () => {},
  refundChatMessage: async () => 1,
  getCreditSession: async () => null,
}));

const userMessage = (content: string): ChatMessage => ({ role: "user", content });
const assistantMessage = (content: string): ChatMessage => ({ role: "assistant", content });

function fakeDb(credits = 3) {
  return {
    credits,
    saved: [] as any[],
    projects: new Map<string, any>([
      ["p1", { name: "My Resume", csv: RESUME, css: "body{}", theme_id: "t1", user_id: "u1" }],
    ]),
  };
}

function makeDeps(
  db: ReturnType<typeof fakeDb>,
  overrides: Partial<ChatDeps> = {},
  user: string | null = "u1",
): ChatDeps & { saveVersion: any } {
  return {
    getUser: async () => (user ? { id: user } : null),
    loadProject: async (userId, id) => {
      const project = db.projects.get(id);
      return project && project.user_id === userId ? project : null;
    },
    fetchJob: async () => ({ title: "Backend Engineer", text: JOB_TEXT }),
    saveVersion: async (_userId: string, version: any) => {
      db.saved.push(version);
      return { id: `v${db.saved.length}`, name: version.name };
    },
    chat: (input) => chatTurn(input, { llm: async () => "Sure.\n" + modelReply() }),
    ...overrides,
  };
}

let idempotencySequence = 0;
const post = (handler: (request: Request) => Promise<Response>, body: unknown) =>
  handler(
    new Request("http://x/", {
      method: "POST",
      body:
        typeof body === "string"
          ? body
          : JSON.stringify({
              idempotencyKey: `chat-test-${++idempotencySequence}`,
              ...(body as Record<string, unknown>),
            }),
    }),
  );

beforeEach(() => {
  creditMocks.reset();
});

describe("POST /api/ai/chat", () => {
  it("handles unauthenticated, invalid and inaccessible requests", async () => {
    expect(
      (
        await post(makeChatHandler(makeDeps(fakeDb(), {}, null)), {
          projectId: "p1",
          messages: [userMessage("hi")],
        })
      ).status,
    ).toBe(401);
    const handler = makeChatHandler(makeDeps(fakeDb()));
    expect((await post(handler, "{bad")).status).toBe(400);
    expect((await post(handler, { projectId: "p1", messages: [] })).status).toBe(400);
    expect((await post(handler, { messages: [userMessage("hi")] })).status).toBe(400);
    expect(
      (
        await post(makeChatHandler(makeDeps(fakeDb(), {}, "intruder")), {
          projectId: "p1",
          messages: [userMessage("hi")],
        })
      ).status,
    ).toBe(404);
  });

  it("returns a proposal, spends one credit and preserves the source project", async () => {
    const db = fakeDb();
    const response = await post(makeChatHandler(makeDeps(db)), {
      projectId: "p1",
      messages: [userMessage("tailor")],
      jobUrl: "https://a.com/j",
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.proposal.diff.added).toBe(2);
    expect(result.creditsLeft).toBe(2);
    expect(db.projects.get("p1").csv).toBe(RESUME);
  });

  it("does not charge for missing credits or failed job fetch and refunds AI errors", async () => {
    creditMocks.setBalance(0);
    expect(
      (
        await post(makeChatHandler(makeDeps(fakeDb(0))), {
          projectId: "p1",
          messages: [userMessage("hi")],
        })
      ).status,
    ).toBe(402);
    const { JobFetchError } = await import("@/lib/ai/tailor/job-fetch");
    const noChargeDb = fakeDb(1);
    const jobError = await post(
      makeChatHandler(
        makeDeps(noChargeDb, {
          fetchJob: async () => {
            throw new JobFetchError("UNSAFE_URL", "no");
          },
        }),
      ),
      { projectId: "p1", messages: [userMessage("hi")], jobUrl: "http://10.0.0.1" },
    );
    expect(jobError.status).toBe(400);
    expect(noChargeDb.credits).toBe(1);

    creditMocks.setBalance(1);
    const refundDb = fakeDb(1);
    const aiError = await post(
      makeChatHandler(
        makeDeps(refundDb, {
          chat: async () => {
            throw new Error("provider failure");
          },
        }),
      ),
      { projectId: "p1", messages: [userMessage("hi")] },
    );
    expect(aiError.status).toBe(502);
    expect(refundDb.credits).toBe(1);
  });

  it("prevents concurrent turns from overspending", async () => {
    creditMocks.setBalance(2);
    const handler = makeChatHandler(makeDeps(fakeDb(2)));
    const responses = await Promise.all(
      [1, 2, 3, 4].map(() => post(handler, { projectId: "p1", messages: [userMessage("hi")] })),
    );
    expect(responses.map((response) => response.status).sort()).toEqual([200, 200, 402, 402]);
  });
});

describe("POST /api/ai/chat/apply", () => {
  it("saves a validated revision as a new version without changing the original", async () => {
    const db = fakeDb(0);
    const response = await post(makeApplyHandler(makeDeps(db)), {
      projectId: "p1",
      csv: TAILORED,
    });
    expect(response.status).toBe(200);
    expect(db.saved[0]).toMatchObject({
      name: "My Resume - AI revision",
      css: "body{}",
      themeId: "t1",
    });
    expect(db.projects.get("p1").csv).toBe(RESUME);
  });

  it("rejects tampered CSV, other users and signed-out requests", async () => {
    const db = fakeDb();
    expect(
      (await post(makeApplyHandler(makeDeps(db)), { projectId: "p1", csv: "evil,header\n1,2\n" }))
        .status,
    ).toBe(400);
    expect(
      (
        await post(makeApplyHandler(makeDeps(db, {}, "intruder")), {
          projectId: "p1",
          csv: TAILORED,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await post(makeApplyHandler(makeDeps(db, {}, null)), {
          projectId: "p1",
          csv: TAILORED,
        })
      ).status,
    ).toBe(401);
    expect(db.saved).toHaveLength(0);
  });
});

describe("chat endpoint with a stub Anthropic server", () => {
  let server: http.Server;
  let port = 0;
  const seen: any[] = [];

  beforeAll(async () => {
    server = http
      .createServer((request, response) => {
        let body = "";
        request.on("data", (chunk) => (body += chunk));
        request.on("end", () => {
          seen.push({ headers: request.headers, body: JSON.parse(body) });
          response.setHeader("content-type", "application/json");
          response.end(
            JSON.stringify({ content: [{ type: "text", text: "Sure.\n" + modelReply() }] }),
          );
        });
      })
      .listen(0);
    await new Promise((resolve) => setTimeout(resolve, 50));
    port = (server.address() as AddressInfo).port;
  });

  afterAll(() => server.close());

  it("sends multi-turn messages and returns a proposal", async () => {
    const llm = createClaudeChat({ apiKey: "test-key", baseUrl: `http://127.0.0.1:${port}` });
    const dependencies = makeDeps(fakeDb(), {
      chat: (input) => chatTurn(input, { llm }),
    });
    const response = await post(makeChatHandler(dependencies), {
      projectId: "p1",
      jobText: JOB_TEXT,
      messages: [
        userMessage("hi"),
        assistantMessage("Hello! " + modelReply()),
        userMessage("tailor it"),
      ],
    });
    const result = await response.json();
    expect(response.status).toBe(200);
    expect(result.proposal.csv).toContain("NestJS");
    const request = seen[0];
    expect(request.headers["x-api-key"]).toBe("test-key");
    expect(request.body.messages.map((message: any) => message.role)).toEqual([
      "user",
      "assistant",
      "user",
    ]);
    expect(request.body.messages[1].content).not.toContain("<csv>");
    expect(request.body.system).toContain("<resume_csv>");
    expect(request.body.system).toContain("<job_posting>");
  });
});
