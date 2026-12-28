import { describe, expect, it, vi } from "vitest";
import type { LlmFn } from "@/lib/ai/tailor/llm";
import { analyzeJobPosting } from "./job-analysis";

describe("job analysis", () => {
  it("extracts score requirements from JD text without user-specific page metadata", async () => {
    const llm = vi.fn(async (_request: Parameters<LlmFn>[0]) => {
      void _request;
      return JSON.stringify({
        role: "",
        company: "",
        location: "",
        skills: ["React", "TypeScript", "React"],
      });
    });
    const result = await analyzeJobPosting(
      "Frontend Engineer required to build React and TypeScript applications.",
      { title: "My custom role title", company: "My company label" },
      llm,
    );

    expect(llm).toHaveBeenCalledOnce();
    expect(llm.mock.calls[0]?.[0].user).not.toContain("My custom role title");
    expect(llm.mock.calls[0]?.[0].user).not.toContain("My company label");
    expect(result.skills).toEqual(["React", "TypeScript"]);
    expect(result.role).toBe("My custom role title");
    expect(result.company).toBe("My company label");
  });

  it("keeps optional requirement weights and only accepts exact JD evidence quotes", async () => {
    const llm = vi.fn(async () =>
      JSON.stringify({
        role: "Frontend Engineer",
        company: "",
        location: "",
        skills: ["React", "TypeScript"],
        requirements: [
          {
            term: "React",
            type: "must-have",
            evidenceQuote: "Must have experience with React.",
          },
          {
            term: "TypeScript",
            type: "nice-to-have",
            evidenceQuote: "TypeScript is preferred.",
          },
        ],
      }),
    );
    const result = await analyzeJobPosting(
      "Frontend Engineer. Must have experience with React. TypeScript is preferred.",
      {},
      llm,
    );

    expect(result.skills).toEqual(["React", "TypeScript"]);
    expect(result.requirements).toEqual([
      {
        term: "React",
        type: "must-have",
        weight: 3,
        evidenceQuote: "Must have experience with React.",
      },
      {
        term: "TypeScript",
        type: "nice-to-have",
        weight: 1,
        evidenceQuote: "TypeScript is preferred.",
      },
    ]);
  });
});
