// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { groupPrintableColumns, printHtml } from "./export";

describe("groupPrintableColumns", () => {
  it("includes every data column exactly once across wide-table pages", () => {
    const groups = groupPrintableColumns([140, 220, 220, 220, 220, 220, 220], 1460);

    expect(groups.length).toBeGreaterThan(1);
    expect(groups.flat()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(groups.every((group) => group.length <= 5)).toBe(true);
  });

  it("uses a fallback when the browser cannot measure table columns", () => {
    const groups = groupPrintableColumns(Array(10).fill(0), 1400);

    expect(groups.length).toBeGreaterThan(1);
    expect(groups.flat()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("keeps a table that fits on one page together", () => {
    expect(groupPrintableColumns([120, 220, 220], 560)).toEqual([[1, 2]]);
  });
});

describe("printHtml", () => {
  it("waits for fonts and images, keeps the styled resume on one A4 page, and sets the PDF title", async () => {
    const resume = document.createElement("article");
    resume.className = "resume";
    Object.defineProperties(resume, {
      offsetWidth: { value: 1600 },
      offsetHeight: { value: 2000 },
      scrollWidth: { value: 2700 },
      scrollHeight: { value: 2000 },
    });
    vi.spyOn(resume, "getBoundingClientRect").mockImplementation(() => {
      const height = Number(resume.style.zoom) * 2400;
      return { top: 0, bottom: height, height } as DOMRect;
    });
    const styles = document.createElement("style");
    styles.textContent = "@page { size: Letter landscape; }";

    const print = vi.fn();
    let resolveImage: (() => void) | undefined;
    const imageDecoded = new Promise<void>((resolve) => {
      resolveImage = resolve;
    });
    const decodeImage = vi.fn(() => imageDecoded);
    const previousTitle = document.title;
    let resolveFonts: (() => void) | undefined;
    const fontsReady = new Promise<void>((resolve) => {
      resolveFonts = resolve;
    });
    const contentWindow = {
      document: {
        documentElement: {
          classList: {
            add: vi.fn(),
          },
        },
        querySelector: vi.fn((selector: string) =>
          selector === "#resume-styles" ? styles : resume,
        ),
        body: { scrollHeight: 0 },
        fonts: { ready: fontsReady },
        images: [
          {
            decode: decodeImage,
          },
        ],
      },
      focus: vi.fn(),
      addEventListener: vi.fn(),
      innerHeight: 1123,
      print,
    } as unknown as Window;

    let frame: HTMLIFrameElement | undefined;
    vi.spyOn(document.body, "appendChild").mockImplementation((element) => {
      frame = element as HTMLIFrameElement;
      Object.defineProperty(frame, "contentWindow", { value: contentWindow });
      return element;
    });

    vi.useFakeTimers();
    printHtml("<html></html>", { fitResumeToPage: true });
    const loadPromise = frame?.onload?.call(frame, new Event("load"));
    await Promise.resolve();
    expect(print).not.toHaveBeenCalled();
    resolveFonts?.();
    await Promise.resolve();
    expect(print).not.toHaveBeenCalled();
    resolveImage?.();
    await loadPromise;

    expect(decodeImage).toHaveBeenCalledOnce();
    expect(contentWindow.document.documentElement.classList.add).toHaveBeenCalledWith(
      "is-printing",
    );
    expect(Number(resume.style.zoom)).toBeLessThan((210 * 96) / 25.4 / 2700);
    expect(Number(resume.style.zoom) * 2400).toBeLessThanOrEqual((297 * 96) / 25.4 - 4);
    expect(Number.parseFloat(resume.style.width)).toBeCloseTo(210 / Number(resume.style.zoom), 2);
    expect(resume.style.width).toMatch(/mm$/);
    expect(resume.style.maxWidth).toBe(resume.style.width);
    expect(resume.style.getPropertyPriority("width")).toBe("important");
    expect(frame?.style.width).toBe("210mm");
    expect(frame?.style.height).toBe("297mm");
    expect(styles.textContent).toContain("@page { size: A4 portrait; margin: 0; }");
    expect(styles.textContent).toContain("print-color-adjust: exact !important");
    expect(styles.textContent).toContain("page-break-inside: avoid !important");
    expect(styles.textContent).toContain(".resume.is-print-compact .r-body");
    expect(resume.classList.contains("is-print-compact")).toBe(true);
    expect(document.title).toBe("resume");
    expect(contentWindow.addEventListener).toHaveBeenCalledWith(
      "afterprint",
      expect.any(Function),
      { once: true },
    );
    expect(print).toHaveBeenCalledOnce();

    vi.runAllTimers();
    expect(document.title).toBe(previousTitle);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("scales an ATS resume to one A4 page", async () => {
    const resume = document.createElement("article");
    resume.className = "resume resume--ats";
    Object.defineProperties(resume, {
      offsetWidth: { value: 700 },
      offsetHeight: { value: 2400 },
      scrollWidth: { value: 700 },
      scrollHeight: { value: 2400 },
    });
    const styles = document.createElement("style");
    styles.textContent = "@page { size: A4 portrait; margin: 12mm; }";
    const print = vi.fn();
    const contentWindow = {
      document: {
        documentElement: { classList: { add: vi.fn() } },
        querySelector: vi.fn((selector: string) =>
          selector === "#resume-styles" ? styles : resume,
        ),
        body: { scrollHeight: 0 },
        fonts: { ready: Promise.resolve() },
        images: [],
      },
      focus: vi.fn(),
      addEventListener: vi.fn(),
      print,
    } as unknown as Window;
    let frame: HTMLIFrameElement | undefined;
    vi.spyOn(document.body, "appendChild").mockImplementation((element) => {
      frame = element as HTMLIFrameElement;
      Object.defineProperty(frame, "contentWindow", { value: contentWindow });
      return element;
    });

    vi.useFakeTimers();
    printHtml("<html></html>", { fitResumeToPage: true });
    await frame?.onload?.call(frame, new Event("load"));

    expect(Number(resume.style.zoom)).toBeCloseTo((297 * 96) / 25.4 / 2400, 3);
    expect(Number.parseFloat(resume.style.width)).toBeCloseTo(210 / Number(resume.style.zoom), 2);
    expect(resume.style.width).toMatch(/mm$/);
    expect(resume.style.maxWidth).toBe(resume.style.width);
    expect(print).toHaveBeenCalledOnce();
    vi.runAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
});
