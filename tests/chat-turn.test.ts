import { describe, it, expect } from "vitest";
import {
  chatTurn,
  sanitizeHistory,
  stripBlocks,
  validateMessages,
  ChatInputError,
} from "@/lib/ai/tailor/chat";
import type { ChatLlmFn, ChatMessage } from "@/lib/ai/tailor/llm";
import { JOB_TEXT, RESUME, modelReply } from "./fixtures";

const userMessage = (content: string): ChatMessage => ({ role: "user", content });
const assistantMessage = (content: string): ChatMessage => ({ role: "assistant", content });

describe("message validation", () => {
  it("accepts alternating history ending with user", () =>
    expect(
      validateMessages([userMessage("a"), assistantMessage("b"), userMessage("c")]),
    ).toHaveLength(3));
  it.each([
    ["not array", "x"],
    ["empty", []],
    ["bad role", [{ role: "system", content: "x" }]],
    ["ends with assistant", [userMessage("a"), assistantMessage("b")]],
    ["starts with assistant", [assistantMessage("a"), userMessage("b")]],
    ["two users", [userMessage("a"), userMessage("b")]],
    ["empty content", [userMessage("  ")]],
    ["too long", [userMessage("x".repeat(4001))]],
    [
      "too many",
      Array.from({ length: 21 }, (_, i) => (i % 2 ? assistantMessage("a") : userMessage("a"))),
    ],
  ])("rejects %s", (_name, messages) =>
    expect(() => validateMessages(messages)).toThrow(ChatInputError),
  );
});

describe("history sanitizing", () => {
  it("drops old CSV proposals from assistant turns only", () => {
    const history = sanitizeHistory([
      userMessage("<csv>keep</csv> hi"),
      assistantMessage(modelReply()),
      userMessage("more"),
    ]);
    expect(history[0].content).toContain("<csv>keep</csv>");
    expect(history[1].content).toBe("(proposed a revised resume)");
  });
  it("strips unclosed blocks", () => expect(stripBlocks("hello <csv>a,b\n1,2")).toBe("hello"));
});

describe("chatTurn", () => {
  const llmOf =
    (replies: string[], log: Array<{ system: string; messages: ChatMessage[] }> = []): ChatLlmFn =>
    async (prompt) => {
      log.push(prompt);
      return replies.shift()!;
    };

  it("answers questions without proposing a resume", async () => {
    const result = await chatTurn(
      { csv: RESUME, messages: [userMessage("what is ATS?")] },
      { llm: llmOf(["ATS parses resumes into fields."]) },
    );
    expect(result.proposal).toBeNull();
    expect(result.reply).toMatch(/ATS/);
  });
  it("validates and diffs a proposal while stripping CSV from the reply", async () => {
    const log: Array<{ system: string; messages: ChatMessage[] }> = [];
    const result = await chatTurn(
      {
        csv: RESUME,
        messages: [userMessage("tailor it")],
        job: { title: "Backend Engineer", text: JOB_TEXT },
      },
      { llm: llmOf(["Done, sharper title.\n" + modelReply()], log) },
    );
    expect(result.proposal!.diff.added).toBe(2);
    expect(result.proposal!.csv).toContain("NestJS");
    expect(result.reply).toBe("Done, sharper title.");
    expect(result.changes).toHaveLength(2);
    expect(log[0].system).toContain("<resume_csv>");
    expect(log[0].system).toContain("<job_posting>");
  });
  it("retries invalid CSV with feedback and alternating roles", async () => {
    const log: Array<{ system: string; messages: ChatMessage[] }> = [];
    const result = await chatTurn(
      { csv: RESUME, messages: [userMessage("edit")] },
      { llm: llmOf([modelReply("bad,header\n1,2\n"), modelReply()], log) },
    );
    expect(result.proposal).not.toBeNull();
    expect(log[1].messages.map((message) => message.role)).toEqual(["user", "assistant", "user"]);
    expect(log[1].messages[2].content).toMatch(/header row changed/);
  });
  it("rejects two invalid proposals", async () => {
    const result = await chatTurn(
      { csv: RESUME, messages: [userMessage("edit")] },
      { llm: llmOf([modelReply("bad,h\n1,2\n"), modelReply("bad,h\n1,2\n")]) },
    );
    expect(result.proposal).toBeNull();
    expect(result.proposalRejected).toMatch(/header/);
  });
  it("rejects truncated CSV blocks", async () => {
    const result = await chatTurn(
      { csv: RESUME, messages: [userMessage("edit")] },
      { llm: llmOf(["<csv>section,key,value\nprofile", "ok no csv now"]) },
    );
    expect(result.proposal).toBeNull();
  });
  it("does not propose an unchanged resume", async () => {
    const result = await chatTurn(
      { csv: RESUME, messages: [userMessage("edit")] },
      { llm: llmOf([modelReply(RESUME)]) },
    );
    expect(result.proposal).toBeNull();
  });
});
