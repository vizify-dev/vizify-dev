import type { ResumeDocument } from "./resume-document";

type TextElement = Extract<ResumeDocument["pages"][number]["elements"][number], { type: "text" }>;
type TextRun = TextElement["runs"][number];

function alignmentForBounds(x: number, width: number, pageWidth: number): TextElement["alignment"] {
  if (x <= pageWidth * 0.18) return "left";
  if (x + width > pageWidth * 0.82 && x > pageWidth * 0.4) return "right";
  const centerOffset = Math.abs(x + width / 2 - pageWidth / 2);
  if (centerOffset < pageWidth * 0.08) return "center";
  return "left";
}

function splitTextElement(element: TextElement, pageWidth: number): TextElement[] {
  const orderedRuns = element.runs
    .filter((run) => run.text.trim())
    .toSorted(
      (left, right) =>
        left.bounds.y + left.bounds.height / 2 - (right.bounds.y + right.bounds.height / 2) ||
        left.bounds.x - right.bounds.x,
    );
  if (orderedRuns.length < 2) return [element];

  const lines: TextRun[][] = [];
  for (const run of orderedRuns) {
    const centerY = run.bounds.y + run.bounds.height / 2;
    const previousLine = lines[lines.length - 1];
    const previousCenter = previousLine?.reduce(
      (sum, item) => sum + item.bounds.y + item.bounds.height / 2,
      0,
    );
    const lineCenter = previousLine ? previousCenter! / previousLine.length : Number.NaN;
    const tolerance = Math.max(
      2.5,
      Math.min(run.fontSize, previousLine?.[0]?.fontSize ?? run.fontSize) * 0.35,
    );
    if (!previousLine || Math.abs(centerY - lineCenter) > tolerance) {
      lines.push([run]);
    } else {
      previousLine.push(run);
      previousLine.sort((left, right) => left.bounds.x - right.bounds.x);
    }
  }
  if (lines.length < 2) return [element];

  return lines.map((runs, index) => {
    const x = Math.min(...runs.map((run) => run.bounds.x));
    const y = Math.min(...runs.map((run) => run.bounds.y));
    const right = Math.max(...runs.map((run) => run.bounds.x + run.bounds.width));
    const bottom = Math.max(...runs.map((run) => run.bounds.y + run.bounds.height));
    const firstRun = runs[0]!;
    return {
      ...element,
      id: index === 0 ? element.id : `${element.id}-line-${index}`,
      text: runs
        .map((run) => run.text)
        .join("")
        .trim(),
      bounds: { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) },
      fontFamily: firstRun.fontFamily,
      fontSize: firstRun.fontSize,
      fontWeight: firstRun.fontWeight,
      color: firstRun.color,
      alignment: alignmentForBounds(x, right - x, pageWidth),
      runs,
    };
  });
}

export function splitResumeTextElementsIntoLines(
  document: ResumeDocument | null,
): ResumeDocument | null {
  if (!document) return null;
  return {
    ...document,
    pages: document.pages.map((page) => ({
      ...page,
      elements: page.elements.flatMap((element): ResumeDocument["pages"][number]["elements"] =>
        element.type === "text" ? splitTextElement(element, page.width) : [element],
      ),
    })),
  };
}
