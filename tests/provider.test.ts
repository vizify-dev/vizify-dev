/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { createChatLlmFromEnv, createOpenAICompatChat, LlmError } from "@/lib/ai/tailor/llm";
import { tailorResume } from "@/lib/ai/tailor/tailor";
import { JOB_TEXT, RESUME, modelReply } from "./fixtures";

describe("OpenAI-compatible provider (stub server)", () => {
  let srv: http.Server,
    port = 0;
  const seen: any[] = [];
  let status = 200;
  beforeAll(async () => {
    srv = http
      .createServer((req, res) => {
        let b = "";
        req.on("data", (c) => (b += c));
        req.on("end", () => {
          seen.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(b) });
          res.statusCode = status;
          res.setHeader("content-type", "application/json");
          res.end(
            JSON.stringify(
              status === 200
                ? { choices: [{ message: { content: modelReply() } }] }
                : {
                    error: {
                      code: 503,
                      status: "UNAVAILABLE",
                      message: "provider temporarily busy",
                    },
                  },
            ),
          );
        });
      })
      .listen(0);
    await new Promise((r) => setTimeout(r, 50));
    port = (srv.address() as AddressInfo).port;
  });
  afterAll(() => srv.close());

  it("calls /chat/completions with bearer auth and system as first message", async () => {
    const llm = createOpenAICompatChat({
      apiKey: "free-key",
      model: "m1",
      baseUrl: `http://127.0.0.1:${port}/v1/`,
    });
    const r = await tailorResume(
      { csv: RESUME, job: { text: JOB_TEXT } },
      { llm: ({ system, user }) => llm({ system, messages: [{ role: "user", content: user }] }) },
    );
    expect(r.diff.added).toBe(2);
    expect(seen[0].url).toBe("/v1/chat/completions");
    expect(seen[0].auth).toBe("Bearer free-key");
    expect(seen[0].body.model).toBe("m1");
    expect(seen[0].body.messages[0].role).toBe("system");
    expect(seen[0].body.messages[1].role).toBe("user");
  });
  it("includes safe provider details on a non-200 response", async () => {
    status = 503;
    const llm = createOpenAICompatChat({
      apiKey: "k",
      model: "m",
      baseUrl: `http://127.0.0.1:${port}`,
    });
    await expect(llm({ system: "s", messages: [{ role: "user", content: "x" }] })).rejects.toThrow(
      new LlmError(
        'LLM request failed (503) for model "m": UNAVAILABLE 503 provider temporarily busy',
      ),
    );
    status = 200;
  });
});

describe("provider selection from env", () => {
  it("defaults to anthropic and needs its key", () =>
    expect(() => createChatLlmFromEnv({})).toThrow(/ANTHROPIC_API_KEY/));
  it("openai-compatible needs all three vars", () => {
    expect(() =>
      createChatLlmFromEnv({ AI_PROVIDER: "openai-compatible", AI_API_KEY: "k" }),
    ).toThrow(/AI_BASE_URL/);
    expect(
      typeof createChatLlmFromEnv({
        AI_PROVIDER: "openai-compatible",
        AI_API_KEY: "k",
        AI_BASE_URL: "http://x",
        AI_MODEL: "m",
      }),
    ).toBe("function");
  });
  it("rejects unknown provider", () =>
    expect(() => createChatLlmFromEnv({ AI_PROVIDER: "nope" })).toThrow(/Unknown/));
});
