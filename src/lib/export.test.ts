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
  it("waits for images, scales long resumes to one page, and sets the PDF title", async () => {
    const resume = document.createElement("article");
    resume.className = "resume";
    Object.defineProperties(resume, {
      offsetWidth: { value: 1600 },
      offsetHeight: { value: 2000 },
      scrollWidth: { value: 2700 },
      scrollHeight: { value: 2000 },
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
    const fontsReady = Promise.resolve();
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
    resolveImage?.();
    await loadPromise;

    expect(decodeImage).toHaveBeenCalledOnce();
    expect(contentWindow.document.documentElement.classList.add).toHaveBeenCalledWith(
      "is-printing",
    );
    const expectedZoom = (((279.4 * 96) / 25.4) * 0.985) / 2700;
    expect(Number(resume.style.zoom)).toBeCloseTo(expectedZoom);
    expect(Number(resume.style.zoom)).toBeLessThan(0.75);
    expect(Number.parseFloat(resume.style.width)).toBeCloseTo(279.4 / expectedZoom);
    expect(Number.parseFloat(resume.style.maxWidth)).toBeCloseTo(279.4 / expectedZoom);
    expect(resume.style.width).toMatch(/mm$/);
    expect(frame?.style.width).toBe("279.4mm");
    expect(frame?.style.height).toBe("215.9mm");
    expect(resume.style.getPropertyPriority("width")).toBe("important");
    expect(document.title).toBe("resume");
    expect(print).toHaveBeenCalledOnce();

    vi.runAllTimers();
    expect(document.title).toBe(previousTitle);
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
});
