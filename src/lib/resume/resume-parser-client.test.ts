import { afterEach, describe, expect, it, vi } from "vitest";
import { createResumePreviewFile, parseResumeUpload } from "./resume-parser-client";
import type { ParsedResumeUpload } from "./resume-document";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("createResumePreviewFile", () => {
  it("uses the uploaded PDF unchanged as its preview", () => {
    const source = new File(["original pdf bytes"], "resume.pdf", { type: "application/pdf" });
    const parsed: ParsedResumeUpload = {
      document: {
        version: 1,
        sourceFormat: "pdf",
        pages: [],
        resources: {},
      },
      previewPdfBase64: null,
    };

    expect(createResumePreviewFile(source, parsed)).toBe(source);
  });
});

describe("parseResumeUpload", () => {
  it("reports a parser timeout instead of leaving the upload pending", async () => {
    vi.useFakeTimers();
    vi.stubEnv("NEXT_PUBLIC_RESUME_PARSER_URL", "https://parser.example");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              { once: true },
            );
          }),
      ),
    );

    const file = new File(["pdf bytes"], "resume.pdf", { type: "application/pdf" });
    const result = expect(parseResumeUpload(file)).rejects.toThrow(
      "Resume parsing timed out. Try a smaller file or upload it again.",
    );
    await vi.advanceTimersByTimeAsync(60_000);
    await result;
  });
});
