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
  it("retries a slow first response and succeeds when the parser wakes", async () => {
    vi.useFakeTimers();
    vi.stubEnv("NEXT_PUBLIC_RESUME_PARSER_URL", "https://parser.example");
    const parsedDocument = {
      version: 1,
      sourceFormat: "pdf",
      pages: [],
      resources: {},
    };
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementationOnce(
          (_url: RequestInfo | URL, init?: RequestInit) =>
            new Promise<Response>((_resolve, reject) => {
              init?.signal?.addEventListener(
                "abort",
                () => reject(new DOMException("Aborted", "AbortError")),
                { once: true },
              );
            }),
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ document: parsedDocument }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        ),
    );

    const file = new File(["pdf bytes"], "resume.pdf", { type: "application/pdf" });
    const result = parseResumeUpload(file, { extractEditableText: false });
    await vi.advanceTimersByTimeAsync(60_000);
    await expect(result).resolves.toMatchObject({ document: parsedDocument });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retries a parser network failure once and then gives a clear next step", async () => {
    vi.stubEnv("NEXT_PUBLIC_RESUME_PARSER_URL", "https://parser.example");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));

    const file = new File(["pdf bytes"], "resume.pdf", { type: "application/pdf" });
    await expect(parseResumeUpload(file)).rejects.toThrow(
      "Could not reach the resume reader. Check your connection and try again.",
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("retries gateway errors but does not retry validation errors", async () => {
    vi.stubEnv("NEXT_PUBLIC_RESUME_PARSER_URL", "https://parser.example");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Choose a PDF or DOCX resume." }), {
          status: 415,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    const file = new File(["pdf bytes"], "resume.pdf", { type: "application/pdf" });
    await expect(parseResumeUpload(file)).rejects.toThrow("Choose a PDF or DOCX resume.");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
