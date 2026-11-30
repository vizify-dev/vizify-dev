import { describe, it, expect } from "vitest";
import { diffLines, diffRows } from "@/lib/ai/tailor/diff";
import {
  parseModelOutput,
  tailorResume,
  TailorError,
  validateTailored,
} from "@/lib/ai/tailor/tailor";
import { parseCsv } from "@/lib/csv-parser";
import { JOB_TEXT, RESUME, TAILORED, modelReply } from "./fixtures";

describe("resume diff", () => {
  it("marks additions, deletions and unchanged lines", () => {
    const diff = diffLines(["a", "b", "c"], ["a", "x", "c"]);
    expect(diff).toEqual([
      { type: "same", line: "a" },
      { type: "del", line: "b" },
      { type: "add", line: "x" },
      { type: "same", line: "c" },
    ]);
  });
  it("counts changes on a resume", () => {
    const result = diffRows(parseCsv(RESUME), parseCsv(TAILORED));
    expect(result.added).toBe(2);
    expect(result.removed).toBe(2);
  });
});

describe("tailorResume", () => {
  it("parses model output including code fences", () => {
    const parsed = parseModelOutput(
      "<csv>\n```csv\na,b\n1,2\n```\n</csv><changes>- one\n- two</changes>",
    )!;
    expect(parsed.csv).toBe("a,b\n1,2");
    expect(parsed.changes).toEqual(["one", "two"]);
    expect(parseModelOutput("no tags")).toBeNull();
  });
  it("validates headers, columns and output size", () => {
    const original = parseCsv(RESUME);
    expect(validateTailored(original, parseCsv("section,key\nx,y"))).toMatch(/header/);
    expect(validateTailored(original, parseCsv("section,key,value\na,b,c,d"))).toMatch(
      /columns/,
    );
    expect(validateTailored(original, parseCsv(TAILORED))).toBeNull();
  });
  it("returns a tailored CSV and diff for a job posting", async () => {
    const calls: string[] = [];
    const result = await tailorResume(
      { csv: RESUME, job: { text: JOB_TEXT } },
      {
        llm: async ({ user }) => {
          calls.push(user);
          return modelReply();
        },
      },
    );
    expect(result.csv).toContain("Node.js / NestJS");
    expect(result.diff.added).toBe(2);
    expect(calls[0]).toContain("<job_posting>");
  });
  it("retries once with feedback, then succeeds", async () => {
    const replies = [modelReply("wrong,header\n1,2\n"), modelReply()];
    const users: string[] = [];
    const result = await tailorResume(
      { csv: RESUME, job: { text: JOB_TEXT } },
      {
        llm: async ({ user }) => {
          users.push(user);
          return replies.shift()!;
        },
      },
    );
    expect(users[1]).toMatch(/header row changed/);
    expect(result.changes).toHaveLength(2);
  });
  it("rejects two invalid model outputs", async () => {
    await expect(
      tailorResume({ csv: RESUME, job: { text: JOB_TEXT } }, { llm: async () => "garbage" }),
    ).rejects.toBeInstanceOf(TailorError);
  });
  it("rejects resumes with no data rows", async () => {
    await expect(
      tailorResume({ csv: "a,b", job: { text: JOB_TEXT } }, { llm: async () => "" }),
    ).rejects.toMatchObject({ code: "INVALID_RESUME" });
  });
});
