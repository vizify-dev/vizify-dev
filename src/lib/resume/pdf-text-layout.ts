import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import type { ResumeDocument } from "./resume-document";

type ResumePage = ResumeDocument["pages"][number];
type TextElement = Extract<ResumePage["elements"][number], { type: "text" }>;
type TextRun = TextElement["runs"][number];
type TextContentItem = Awaited<ReturnType<PDFPageProxy["getTextContent"]>>["items"][number];
type PdfTextItem = Extract<TextContentItem, { str: string }>;
type PdfTextStyle = Awaited<ReturnType<PDFPageProxy["getTextContent"]>>["styles"][string];
type PositionedRun = {
  text: string;
  bounds: TextRun["bounds"];
  style: TextRun;
};
type TextLine = {
  text: string;
  bounds: TextRun["bounds"];
  runs: PositionedRun[];
  style: TextRun;
};

function unionBounds(first: TextRun["bounds"], second: TextRun["bounds"]): TextRun["bounds"] {
  const x = Math.min(first.x, second.x);
  const y = Math.min(first.y, second.y);
  const right = Math.max(first.x + first.width, second.x + second.width);
  const bottom = Math.max(first.y + first.height, second.y + second.height);
  return { x, y, width: right - x, height: bottom - y };
}

function overlapArea(first: TextRun["bounds"], second: TextRun["bounds"]): number {
  const width = Math.max(
    0,
    Math.min(first.x + first.width, second.x + second.width) - Math.max(first.x, second.x),
  );
  const height = Math.max(
    0,
    Math.min(first.y + first.height, second.y + second.height) - Math.max(first.y, second.y),
  );
  return width * height;
}

function matchingStyle(
  bounds: TextRun["bounds"],
  sourceRuns: TextRun[],
  fontSize: number,
): TextRun {
  let best: TextRun | undefined;
  let bestOverlap = 0;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const run of sourceRuns) {
    const overlap = overlapArea(bounds, run.bounds);
    const distance = Math.hypot(
      bounds.x + bounds.width / 2 - (run.bounds.x + run.bounds.width / 2),
      bounds.y + bounds.height / 2 - (run.bounds.y + run.bounds.height / 2),
    );
    if (overlap > bestOverlap || (overlap === bestOverlap && distance < bestDistance)) {
      best = run;
      bestOverlap = overlap;
      bestDistance = distance;
    }
  }

  return best
    ? { ...best, text: "", bounds, fontSize: best.fontSize || fontSize }
    : {
        text: "",
        bounds,
        fontFamily: "sans-serif",
        fontSize,
        fontWeight: 400,
        italic: false,
        color: "#000000",
      };
}

function itemBounds(
  item: PdfTextItem,
  page: PDFPageProxy,
  style: PdfTextStyle | undefined,
): { bounds: TextRun["bounds"]; baseline: number } {
  const viewport = page.getViewport({ scale: 1 });
  const [x, baseline] = viewport.convertToViewportPoint(
    Number(item.transform[4]),
    Number(item.transform[5]),
  );
  const fontSize = Math.max(0.1, Math.abs(item.height) || Math.abs(Number(item.transform[3])) || 1);
  const ascent = style?.ascent ?? 0.8;
  const descent = style?.descent ?? -0.2;
  const top = baseline - fontSize * ascent;
  const bottom = baseline - fontSize * descent;
  return {
    bounds: {
      x,
      y: top,
      width: Math.max(0, item.width),
      height: Math.max(0, bottom - top),
    },
    baseline,
  };
}

function dominantRun(runs: PositionedRun[]): TextRun {
  return runs.reduce(
    (best, run) => (run.text.trim().length > best.text.trim().length ? run : best),
    runs[0]!,
  ).style;
}

function isHeading(text: string): boolean {
  const letters = text.replace(/[^a-z]/gi, "");
  return letters.length > 0 && letters.length <= 48 && letters === letters.toUpperCase();
}

function isBullet(text: string): boolean {
  return /^\s*[•●▪◦‣]\s*/u.test(text);
}

function isLabeledLine(text: string): boolean {
  return /^[^:\n]{1,36}:\s/u.test(text);
}

function sameStyle(first: TextRun, second: TextRun): boolean {
  return (
    first.fontFamily === second.fontFamily &&
    Math.abs(first.fontSize - second.fontSize) < 0.6 &&
    first.fontWeight === second.fontWeight &&
    first.italic === second.italic &&
    first.color === second.color
  );
}

export function inferTextAlignment(
  lines: Array<{ bounds: TextRun["bounds"] }>,
  bounds: TextRun["bounds"],
  pageWidth: number,
): TextElement["alignment"] {
  if (lines.length > 1) {
    const starts = lines.map((line) => line.bounds.x);
    const ends = lines.map((line) => line.bounds.x + line.bounds.width);
    const centers = lines.map((line) => line.bounds.x + line.bounds.width / 2);
    const range = (values: number[]) => Math.max(...values) - Math.min(...values);
    if (range(centers) <= 4 && range(starts) > 4) return "center";
    if (range(ends) <= 4 && range(starts) > 4) return "right";
  }

  const centerOffset = Math.abs(bounds.x + bounds.width / 2 - pageWidth / 2);
  if (centerOffset < pageWidth * 0.04 && bounds.width < pageWidth * 0.8) return "center";
  if (bounds.x > pageWidth * 0.65 && bounds.x + bounds.width > pageWidth * 0.8) return "right";
  return "left";
}

async function buildTextLines(page: ResumePage, pdfPage: PDFPageProxy): Promise<TextLine[]> {
  const textContent = await pdfPage.getTextContent();
  const sourceRuns = page.elements.flatMap((element) =>
    element.type === "text" ? element.runs : [],
  );
  const lines: TextLine[] = [];
  let currentRuns: PositionedRun[] = [];
  let currentBaseline = 0;

  const flushLine = () => {
    if (currentRuns.length === 0) return;
    const bounds = currentRuns
      .slice(1)
      .reduce((current, run) => unionBounds(current, run.bounds), currentRuns[0]!.bounds);
    const style = dominantRun(currentRuns);
    lines.push({
      text: currentRuns.map((run) => run.text).join(""),
      bounds,
      runs: currentRuns,
      style,
    });
    currentRuns = [];
  };

  for (const item of textContent.items) {
    if (!("str" in item)) continue;
    if (!item.str) {
      if (item.hasEOL) flushLine();
      continue;
    }
    const positioned = itemBounds(item, pdfPage, textContent.styles[item.fontName]);
    if (currentRuns.length > 0 && Math.abs(positioned.baseline - currentBaseline) > 1.5) {
      flushLine();
    }
    if (currentRuns.length === 0) currentBaseline = positioned.baseline;
    const style = matchingStyle(positioned.bounds, sourceRuns, item.height);
    currentRuns.push({
      text: item.str,
      bounds: positioned.bounds,
      style: { ...style, text: item.str, bounds: positioned.bounds },
    });
    if (item.hasEOL) flushLine();
  }
  flushLine();

  return lines.filter((line) => line.text.trim());
}

function buildParagraphs(lines: TextLine[], pageNumber: number, pageWidth: number): TextElement[] {
  const groups: TextLine[][] = [];

  for (const line of lines) {
    const current = groups[groups.length - 1];
    const previous = current?.[current.length - 1];
    if (!previous || !current) {
      groups.push([line]);
      continue;
    }

    const gap = line.bounds.y - previous.bounds.y;
    const continuedBullet =
      isBullet(previous.text) &&
      line.bounds.x > previous.bounds.x + 5 &&
      sameStyle(line.style, previous.style);
    const beginsParagraph =
      !sameStyle(previous.style, line.style) ||
      gap > Math.max(previous.style.fontSize, line.style.fontSize) * 1.55 ||
      (Math.abs(line.bounds.x - previous.bounds.x) > 8 && !continuedBullet) ||
      isHeading(line.text) ||
      isHeading(previous.text) ||
      isBullet(line.text) ||
      isLabeledLine(line.text) ||
      (isBullet(previous.text) && !continuedBullet);

    if (beginsParagraph) groups.push([line]);
    else current.push(line);
  }

  return groups.map((group, index) => {
    const bounds = group
      .slice(1)
      .reduce((current, line) => unionBounds(current, line.bounds), group[0]!.bounds);
    const runs = group.flatMap((line) =>
      line.runs.map((run) => ({
        ...run.style,
        text: run.text,
        bounds: run.bounds,
      })),
    );
    const style = dominantRun(group.flatMap((line) => line.runs));
    const lineGaps = group
      .slice(1)
      .map((line, lineIndex) => line.bounds.y - group[lineIndex]!.bounds.y)
      .filter((gap) => gap > 0);
    const lineSpacing =
      lineGaps.length > 0
        ? lineGaps.sort((left, right) => left - right)[Math.floor(lineGaps.length / 2)]!
        : style.fontSize * 1.2;
    const alignment = inferTextAlignment(group, bounds, pageWidth);

    return {
      type: "text",
      id: `p${pageNumber}-text-${index + 1}`,
      bounds,
      text: group.map((line) => line.text).join("\n"),
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      color: style.color,
      alignment,
      lineSpacing,
      runs,
    };
  });
}

export async function applyPdfJsTextLayout(
  pdf: PDFDocumentProxy,
  document: ResumeDocument,
): Promise<ResumeDocument> {
  const pages = await Promise.all(
    document.pages.map(async (pageModel) => {
      const pdfPage = await pdf.getPage(pageModel.pageNumber);
      const textElements = buildParagraphs(
        await buildTextLines(pageModel, pdfPage),
        pageModel.pageNumber,
        pageModel.width,
      );
      const otherElements = pageModel.elements.filter((element) => element.type !== "text");
      return {
        ...pageModel,
        elements: [...otherElements, ...textElements].sort(
          (left, right) => left.bounds.y - right.bounds.y || left.bounds.x - right.bounds.x,
        ),
      };
    }),
  );
  return { ...document, pages };
}
