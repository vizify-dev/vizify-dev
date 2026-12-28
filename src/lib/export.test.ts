// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { buildResumePdfFilename, groupPrintableColumns, printHtml } from "./export";

function printScale(resume: HTMLElement) {
  if (resume.style.transform === "none") return Number(resume.style.zoom) || 1;
  return Number(resume.style.transform.match(/scale\(([\d.]+)\)/)?.[1] ?? 1);
}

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

describe("buildResumePdfFilename", () => {
  it("uses the name, role, and optional company in a safe PDF filename", () => {
    expect(buildResumePdfFilename("Jordan Lee", "Senior Frontend Engineer", "Northstar")).toBe(
      "Jordan_Lee_Senior_Frontend_Engineer_Northstar.pdf",
    );
    expect(buildResumePdfFilename("Jordan Lee", "Senior Frontend Engineer")).toBe(
      "Jordan_Lee_Senior_Frontend_Engineer.pdf",
    );
    expect(buildResumePdfFilename("", "")).toBe("Resume.pdf");
    expect(buildResumePdfFilename("A/B: Lee", "Frontend Engineer?", "Acme/Inc")).toBe(
      "A_B_Lee_Frontend_Engineer_Acme_Inc.pdf",
    );
  });
});

describe("printHtml", () => {
  it("wraps overflow-prone resume text and keeps a slightly over-page resume visible and readable", async () => {
    const longUrl = `https://${"careers.example/".repeat(22)}open-role`;
    const longWord = "unbroken".repeat(34);
    const wideSkills = `Skills: ${Array.from({ length: 28 }, (_, index) => `Skill${index + 1}`).join(" · ")}`;
    const bullets = Array.from(
      { length: 38 },
      (_, index) =>
        `<li>Experience achievement ${index + 1}: delivered a clear project outcome.</li>`,
    ).join("");
    const html = `<html><head><style id="resume-styles"></style></head><body><article class="resume"><p class="r-text">${longUrl}</p><ul class="r-bullets"><li>${longWord}</li></ul><ul class="r-clist"><li>${wideSkills}</li></ul><ul class="r-bullets">${bullets}</ul></article></body></html>`;
    const resume = document.createElement("article");
    resume.className = "resume";
    Object.defineProperties(resume, {
      offsetWidth: { value: 794 },
      offsetHeight: { value: 1350 },
      scrollWidth: { value: 794 },
      scrollHeight: { value: 1350 },
    });
    vi.spyOn(resume, "getBoundingClientRect").mockImplementation(() => {
      const height = printScale(resume) * 1350;
      const width = (210 * 96) / 25.4;
      return { top: 0, right: width, bottom: height, width, height } as DOMRect;
    });
    const styles = document.createElement("style");
    const print = vi.fn();
    const previousTitle = document.title;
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
    printHtml(html, { fitResumeToPage: true });
    await frame?.onload?.call(frame, new Event("load"));

    const pageHeight = (297 * 96) / 25.4;
    expect(frame?.srcdoc).toContain(longUrl);
    expect(frame?.srcdoc).toContain(longWord);
    expect(frame?.srcdoc).toContain(wideSkills);
    expect(frame?.srcdoc).toContain("Experience achievement 38");
    expect(printScale(resume)).toBeGreaterThan(0.8);
    expect(resume.getBoundingClientRect().bottom).toBeLessThanOrEqual(pageHeight - 24);
    expect(styles.textContent).toContain("max-width: 100% !important");
    expect(styles.textContent).toContain("white-space: normal !important");
    expect(styles.textContent).toContain("overflow-wrap: anywhere !important");
    expect(styles.textContent).toContain("font: 10pt/1.25 Arial, Helvetica, sans-serif");
    expect(styles.textContent).toContain(".resume .r-contact, .resume .r-clist");
    expect(print).toHaveBeenCalledOnce();

    vi.runAllTimers();
    expect(document.title).toBe(previousTitle);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("waits for fonts and images, keeps a readable resume on one A4 page, and sets the PDF title", async () => {
    const resume = document.createElement("article");
    resume.className = "resume";
    Object.defineProperties(resume, {
      offsetWidth: { value: 1600 },
      offsetHeight: { value: 1350 },
      scrollWidth: { value: 2700 },
      scrollHeight: { value: 1350 },
    });
    vi.spyOn(resume, "getBoundingClientRect").mockImplementation(() => {
      const height = printScale(resume) * 1350;
      return { top: 0, bottom: height, height } as DOMRect;
    });
    const styles = document.createElement("style");
    styles.textContent = "@page { size: Letter landscape; }";

    const print = vi.fn();
    const onAfterPrint = vi.fn();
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
    printHtml("<html></html>", {
      fitResumeToPage: true,
      onePage: true,
      filename: "Jordan_Lee_Senior_Frontend_Engineer_Northstar.pdf",
      onAfterPrint,
    });
    const loadPromise = frame?.onload?.call(frame, new Event("load"));
    await Promise.resolve();
    expect(print).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3_500);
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
    const pageHeight = (297 * 96) / 25.4;
    const pageWidth = (210 * 96) / 25.4;
    expect(printScale(resume)).toBeCloseTo(((pageHeight - 24) / 1350) * 0.9, 3);
    expect(printScale(resume)).toBeGreaterThan(pageWidth / 2700);
    expect(printScale(resume)).toBeGreaterThan(0.7);
    expect(printScale(resume) * 1350).toBeLessThan((pageHeight - 24) * 0.91);
    expect(Number.parseFloat(resume.style.width)).toBeCloseTo(210 / printScale(resume), 2);
    expect(resume.style.width).toMatch(/mm$/);
    expect(resume.style.maxWidth).toBe(resume.style.width);
    expect(resume.style.getPropertyPriority("width")).toBe("important");
    expect(frame?.style.width).toBe("210mm");
    expect(frame?.style.height).toBe("297mm");
    expect(styles.textContent).toContain("@page { size: A4 portrait; margin: 0; }");
    expect(styles.textContent).toContain("print-color-adjust: exact !important");
    expect(styles.textContent).toContain("page-break-inside: avoid !important");
    expect(styles.textContent).toContain("max-width: 100% !important");
    expect(styles.textContent).toContain("white-space: normal !important");
    expect(styles.textContent).toContain("overflow-wrap: anywhere !important");
    expect(styles.textContent).toContain(".resume.is-print-compact .r-body");
    expect(resume.classList.contains("is-print-compact")).toBe(true);
    expect(document.title).toBe("Jordan_Lee_Senior_Frontend_Engineer_Northstar");
    expect(onAfterPrint).not.toHaveBeenCalled();
    expect(contentWindow.addEventListener).toHaveBeenCalledWith(
      "afterprint",
      expect.any(Function),
      { once: true },
    );
    expect(print).toHaveBeenCalledOnce();
    const afterPrintHandler = vi
      .mocked(contentWindow.addEventListener)
      .mock.calls.find(([eventName]) => eventName === "afterprint")?.[1];
    expect(typeof afterPrintHandler).toBe("function");
    if (typeof afterPrintHandler === "function") afterPrintHandler(new Event("afterprint"));
    expect(onAfterPrint).toHaveBeenCalledOnce();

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
      offsetHeight: { value: 1300 },
      scrollWidth: { value: 700 },
      scrollHeight: { value: 1300 },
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

    expect(printScale(resume)).toBeCloseTo(((297 * 96) / 25.4 - 24) / 1300, 3);
    expect(printScale(resume)).toBeGreaterThanOrEqual(0.8);
    expect(Number.parseFloat(resume.style.width)).toBe(210);
    expect(resume.style.width).toMatch(/mm$/);
    expect(resume.style.maxWidth).toBe(resume.style.width);
    expect(print).toHaveBeenCalledOnce();
    vi.runAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
});
