const RESUME_COLUMNS = ["section", "title", "subtitle", "date", "details"] as const;
const MAX_PDF_SIZE = 20 * 1024 * 1024;
const MAX_PDF_PAGES = 20;
const MONTH_PATTERN =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DATE_PATTERN = new RegExp(
  "\\b(?:" +
    MONTH_PATTERN +
    "\\s+)?(?:19|20)\\d{2}(?:\\s*(?:-|\\u2013|\\u2014|to)\\s*(?:" +
    MONTH_PATTERN +
    "\\s+)?(?:19|20)\\d{2}|\\s*(?:-|\\u2013|\\u2014|to)\\s*(?:present|current))?",
  "i",
);

type PdfTextLine = {
  text: string;
  x: number;
  y: number;
  width?: number;
};

export function groupPdfTextItemsByPosition(items: PdfTextLine[]): PdfTextLine[] {
  const orderedItems = [...items].sort((left, right) => right.y - left.y || left.x - right.x);
  const result: PdfTextLine[] = [];
  let currentY: number | null = null;
  let currentLine: PdfTextLine[] = [];
  const flushLine = () => {
    let segment: PdfTextLine[] = [];
    const flushSegment = () => {
      const text = segment
        .map(({ text: itemText }) => itemText)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (text) result.push({ text, x: segment[0]!.x, y: currentY ?? 0 });
      segment = [];
    };
    for (const item of currentLine) {
      const previous = segment[segment.length - 1];
      if (previous && item.x - (previous.x + (previous.width ?? 0)) > 28) flushSegment();
      segment.push(item);
    }
    if (segment.length) flushSegment();
    currentLine = [];
  };

  for (const item of orderedItems) {
    if (currentY === null || Math.abs(item.y - currentY) > 2) {
      flushLine();
      currentY = item.y;
    }
    currentLine.push(item);
  }
  flushLine();
  return result;
}

type ResumeSection =
  "summary" | "experience" | "education" | "skills" | "projects" | "certifications" | "other";

type ResumeEntry = {
  heading: string;
  details: string[];
};

export class ResumePdfImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResumePdfImportError";
  }
}

function quoteCsv(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function toResumeCsv(rows: string[][]): string {
  return [RESUME_COLUMNS.join(","), ...rows.map((row) => row.map(quoteCsv).join(","))].join("\n");
}

function cleanLine(value: string): string {
  return value
    .replace(/[\u2022\u25a0\u25aa\u25cf\u25e6\u25ab\u25cb\u25b8\u25b9\u25ba\u25c6]/g, " ")
    .replace(/^\s*[-*]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function findSection(line: string): ResumeSection | null {
  const heading = line.replace(/:$/, "").trim().toLowerCase();
  if (/^(?:professional\s+)?(?:summary|profile|objective|about(?:\s+me)?)$/.test(heading)) {
    return "summary";
  }
  if (/^(?:(?:professional|work)\s+)?(?:experience|employment|work history)$/.test(heading)) {
    return "experience";
  }
  if (/^(?:education|academic background)$/.test(heading)) return "education";
  if (/^(?:technical\s+)?skills(?:\s+and\s+technologies)?$/.test(heading)) return "skills";
  if (/^(?:(?:selected|ai|featured)\s+projects?|featured product)$/.test(heading))
    return "projects";
  if (
    /^(?:certifications?(?:\s*(?:&|and)\s*achievements?)?|licenses?|awards?|honors?|honours?)$/.test(
      heading,
    )
  ) {
    return "certifications";
  }
  if (/^(?:languages|publications|volunteer experience|interests)$/.test(heading)) {
    return "other";
  }
  return null;
}

function isContactLine(line: string): boolean {
  return (
    /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(line) ||
    /(?:https?:\/\/|www\.|linkedin\.com\/)/i.test(line) ||
    /\+?\d[\d\s().-]{7,}\d/.test(line)
  );
}

function extractContactValues(lines: string[], excluded: Set<number>) {
  const text = lines.join(" ");
  const email = text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0] ?? "";
  const withoutEmail = text.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, " ");
  const phoneCandidates = withoutEmail.match(/\+?\d[\d\s().-]{7,}\d/g) ?? [];
  const phone =
    phoneCandidates.find((candidate) => {
      const digits = candidate.replace(/\D/g, "");
      return digits.length >= 10 && digits.length <= 15;
    }) ?? "";
  const linkedIn =
    withoutEmail.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s,|]+/i)?.[0] ?? "";
  const urls = withoutEmail.match(/(?:https?:\/\/|www\.)[^\s,|]+/gi) ?? [];
  const domains = withoutEmail.match(/\b[a-z0-9-]+\.(?:com|org|net|dev|io)\/?[^\s,|]*/gi) ?? [];
  const website =
    urls.find((url) => !/linkedin\.com/i.test(url)) ??
    domains.find((domain) => !/linkedin\.com/i.test(domain)) ??
    "";

  const location = lines.find((line, index) => {
    if (excluded.has(index) || !isContactLine(line)) return false;
    const remainder = line
      .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "")
      .replace(/(?:https?:\/\/|www\.)[^\s,|]+/gi, "")
      .replace(/(?:linkedin\.com\/)[^\s,|]+/gi, "")
      .replace(/\+?\d[\d\s().-]{7,}\d/g, "")
      .replace(/[|·•;]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return (
      remainder.length > 2 &&
      !findSection(remainder) &&
      (/,/.test(remainder) || /^(?:remote|hybrid|on[- ]site)$/i.test(remainder))
    );
  });

  const locationValue = location
    ?.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "")
    .replace(/(?:https?:\/\/|www\.)[^\s,|]+/gi, "")
    .replace(/(?:linkedin\.com\/)[^\s,|]+/gi, "")
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "")
    .replace(/[|·•;]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^,|,$/g, "")
    .trim();

  return { email, phone, linkedIn, website, location: locationValue ?? "" };
}

function isTitleLike(line: string): boolean {
  if (line.length > 90 || /[.!?]$/.test(line)) return false;
  const titleParts = line
    .split(/[|\u00b7;]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (titleParts.length > 1) return titleParts.every(isTitleLike);
  const words = line.split(/\s+/).filter(Boolean);
  if (words.length < 2 || words.length > 12) return false;
  return words.every((word) => {
    const token = word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "");
    return (
      /^(?:and|of|at|for|in|with|on|the|to)$/i.test(token) ||
      /^(?:[A-Z0-9][A-Za-z0-9]*(?:[-/][A-Za-z0-9]+)*)$/.test(token)
    );
  });
}

function isNameLike(line: string): boolean {
  const words = cleanLine(line).split(/\s+/);
  return (
    words.length >= 2 &&
    words.length <= 5 &&
    words.every(
      (word) =>
        /^[\p{L}][\p{L}'’.-]*$/u.test(word) &&
        (/^\p{Lu}/u.test(word) || word === word.toUpperCase()),
    )
  );
}

function splitEntries(lines: string[], splitPlainHeadings = false): ResumeEntry[] {
  const entries: ResumeEntry[] = [];
  let current: ResumeEntry | null = null;
  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;
    const isBullet =
      /^\s*(?:[-*]|[\u2022\u25a0\u25aa\u25cf\u25e6\u25ab\u25cb\u25b8\u25b9\u25ba\u25c6])\s*/.test(
        rawLine,
      );
    const isHeading =
      !isBullet &&
      (DATE_PATTERN.test(line) ||
        /[|\u00b7\u2014\u2013]/.test(line) ||
        (Boolean(current?.details.length) &&
          (splitPlainHeadings || isTitleLike(line)) &&
          isTitleLike(line)));
    if (!current) {
      current = { heading: isBullet ? "" : line, details: isBullet ? [line] : [] };
    } else if (isHeading && current.details.length) {
      entries.push(current);
      current = { heading: line, details: [] };
    } else if (isHeading && current.heading) {
      current.heading = current.heading + " | " + line;
    } else if (isBullet) {
      current.details.push(line);
    } else if (current.details.length) {
      const last = current.details.length - 1;
      current.details[last] = (current.details[last] + " " + line).trim();
    } else if (current.heading) {
      current.heading = current.heading + " | " + line;
    } else {
      current.heading = line;
    }
  }
  if (current) entries.push(current);
  return entries;
}

function splitDetailLines(lines: string[]): string[] {
  const details: string[] = [];
  for (const rawLine of lines) {
    const line = cleanLine(rawLine);
    if (!line) continue;
    const bullet =
      /^\s*(?:[-*]|[\u2022\u25a0\u25aa\u25cf\u25e6\u25ab\u25cb\u25b8\u25b9\u25ba\u25c6])\s*/.test(
        rawLine,
      );
    if (bullet || (details.length > 0 && isTitleLike(line))) details.push(line);
    else if (details.length)
      details[details.length - 1] = (details[details.length - 1] + " " + line).trim();
    else details.push(line);
  }
  return details;
}

function entryCells(section: string, entry: ResumeEntry): string[] {
  const date = entry.heading.match(DATE_PATTERN)?.[0] ?? "";
  const heading = entry.heading.replace(DATE_PATTERN, "").trim();
  const parts = heading
    .split(/\s*(?:\||\u00b7|\u2014|\u2013|\bat\b)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);

  return [section, parts[0] ?? "", parts.slice(1).join(" · "), date, entry.details.join("|")];
}

export function pdfTextToResumeCsv(text: string, linkedUrls: readonly string[] = []): string {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) {
    throw new ResumePdfImportError(
      "This PDF has no selectable text. Upload a text-based PDF or DOCX instead.",
    );
  }

  const firstSection = lines.findIndex((line) => findSection(cleanLine(line)) !== null);
  const headerEnd = firstSection < 0 ? Math.min(lines.length, 8) : firstSection;
  const headerIndices = new Set<number>();
  const contactLineIndices = new Set<number>();
  const headerCandidates: Array<{ index: number; text: string }> = [];
  for (let index = 0; index < headerEnd; index += 1) {
    const cleaned = cleanLine(lines[index] ?? "");
    if (!cleaned) continue;
    if (isContactLine(cleaned)) contactLineIndices.add(index);
    const value = cleaned
      .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "")
      .replace(/(?:https?:\/\/|www\.)[^\s,|]+/gi, "")
      .replace(/\+?\d[\d\s().-]{7,}\d/g, "")
      .replace(/[·•;]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const contactName = isContactLine(cleaned)
      ? cleaned
          .split(/[|\u00b7\u2022;]/)
          .map(cleanLine)
          .find((part) => isNameLike(part))
      : undefined;
    const candidate = contactName || value;
    if (candidate && (!contactLineIndices.has(index) || contactName) && !findSection(candidate)) {
      headerCandidates.push({ index, text: candidate });
    }
  }

  const fallbackName = lines.slice(0, 8).flatMap((line, index) =>
    line
      .split(/[|\u00b7\u2022;]/)
      .map(cleanLine)
      .filter((part) => isNameLike(part) && !findSection(part))
      .map((candidateText) => ({ index, text: candidateText })),
  )[0];
  const nameCandidate = headerCandidates[0] ?? fallbackName ?? { index: -1, text: "Your Name" };
  if (nameCandidate.index >= 0) headerIndices.add(nameCandidate.index);

  const titleParts: string[] = [];
  let previousHeaderIndex = nameCandidate.index;
  for (const candidate of headerCandidates.filter((item) => item.index !== nameCandidate.index)) {
    if (
      candidate.index !== previousHeaderIndex + 1 ||
      /,/.test(candidate.text) ||
      !isTitleLike(candidate.text)
    )
      break;
    titleParts.push(candidate.text);
    headerIndices.add(candidate.index);
    previousHeaderIndex = candidate.index;
  }
  const title = titleParts.join(" ");

  const contactValues = extractContactValues(lines.slice(0, Math.max(headerEnd, 8)), headerIndices);
  const sections: Array<{ kind: ResumeSection; heading: string; lines: string[] }> = [];
  const preamble: string[] = [];
  let currentSection: (typeof sections)[number] | null = null;
  let firstHeaderIndex = Number.POSITIVE_INFINITY;
  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index] ?? "";
    const line = cleanLine(rawLine);
    const section = findSection(line);
    if (section) {
      currentSection = { kind: section, heading: line.replace(/:$/, "").trim(), lines: [] };
      sections.push(currentSection);
      firstHeaderIndex = Math.min(firstHeaderIndex, index);
      continue;
    }
    if (headerIndices.has(index) || contactLineIndices.has(index)) continue;
    if (currentSection) currentSection.lines.push(rawLine);
    else preamble.push(rawLine);
  }

  const rows: string[][] = [["Name", nameCandidate.text, title, "", ""]];
  const contactItems = [
    contactValues.email,
    contactValues.phone,
    contactValues.location,
    contactValues.linkedIn,
    contactValues.website,
    ...linkedUrls,
  ]
    .map((value) => value.trim())
    .filter((value, index, values) => value && values.indexOf(value) === index);
  if (contactItems.length) rows.push(["Contact", "", "", "", contactItems.join("|")]);

  const orderedSections = [
    ...(preamble.length
      ? [{ kind: "summary" as const, heading: "About Me", lines: preamble }]
      : []),
    ...sections,
  ];
  for (const section of orderedSections) {
    const heading = section.heading || "Additional Information";
    if (section.kind === "summary") {
      const summary = section.lines.map(cleanLine).filter(Boolean).join(" ");
      if (summary) rows.push([heading, "", "", "", summary]);
    } else if (
      section.kind === "experience" ||
      section.kind === "education" ||
      section.kind === "projects"
    ) {
      for (const entry of splitEntries(section.lines, section.kind === "projects")) {
        rows.push(entryCells(heading, entry));
      }
    } else if (section.kind === "skills") {
      const skillGroups: Array<{ label: string; lines: string[] }> = [];
      for (const rawLine of section.lines) {
        const line = cleanLine(rawLine);
        if (!line) continue;
        const colon = line.indexOf(":");
        if (colon > 0) {
          skillGroups.push({
            label: line.slice(0, colon).trim(),
            lines: [line.slice(colon + 1).trim()],
          });
        } else if (skillGroups.length) {
          skillGroups[skillGroups.length - 1]!.lines.push(line);
        } else {
          skillGroups.push({ label: "", lines: [line] });
        }
      }
      const skills = skillGroups.flatMap(({ label, lines }) => {
        const values = lines
          .join(" ")
          .split(/[,;|\u00b7]/)
          .map((skill) => skill.trim())
          .filter(Boolean);
        return label && values.length ? [`${label}:`, ...values] : values;
      });
      if (skills.length) rows.push([heading, "", "", "", skills.join("|")]);
    } else if (section.kind === "certifications") {
      for (const detail of splitDetailLines(section.lines))
        rows.push([heading, detail, "", "", ""]);
    } else {
      for (const line of section.lines) {
        const detail = cleanLine(line);
        if (detail) rows.push([heading, detail, "", "", ""]);
      }
    }
  }

  if (rows.length === 1 || firstHeaderIndex === Number.POSITIVE_INFINITY) {
    throw new ResumePdfImportError(
      "This PDF text could not be organized into resume sections. Try a text-based resume with headings such as Experience, Education, or Skills.",
    );
  }

  return toResumeCsv(rows);
}

export async function importPdfResumeWithLayout(
  file: File,
): Promise<{ csv: string; themeId: "resume-plain" | "resume-ledger" }> {
  if (file.size > MAX_PDF_SIZE) {
    throw new ResumePdfImportError("Choose a PDF smaller than 20 MB.");
  }

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  try {
    if (pdf.numPages > MAX_PDF_PAGES) {
      throw new ResumePdfImportError("Choose a PDF with 20 pages or fewer.");
    }

    const pageLines: PdfTextLine[] = [];
    const linkedUrls = new Set<string>();
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const annotations = await page.getAnnotations();
      const pageItems: PdfTextLine[] = [];
      for (const annotation of annotations) {
        const annotationBottom = Array.isArray(annotation.rect) ? Math.max(...annotation.rect) : 0;
        const inHeader = pageNumber === 1 && annotationBottom >= page.view[3]! * 0.72;
        if (
          inHeader &&
          typeof annotation.url === "string" &&
          /^https?:\/\//i.test(annotation.url)
        ) {
          linkedUrls.add(annotation.url);
        }
      }
      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        pageItems.push({
          text: item.str,
          x: item.transform[4] ?? 0,
          y: item.transform[5] ?? 0,
          width: item.width ?? 0,
        });
      }
      // PDF.js often returns text in drawing order, which differs from the
      // visual reading order in designed resumes.
      pageLines.push(...groupPdfTextItemsByPosition(pageItems));
      pageLines.push({ text: "", x: 0, y: Number.NEGATIVE_INFINITY });
    }

    const headings = pageLines.filter((line) => findSection(cleanLine(line.text)));
    const firstHeading = pageLines.findIndex((line) => findSection(cleanLine(line.text)));
    const bodyXs = pageLines
      .slice(firstHeading + 1)
      .filter((line) => line.text.trim() && !findSection(cleanLine(line.text)))
      .map((line) => line.x)
      .sort((left, right) => left - right);
    const headingXs = headings.map((line) => line.x).sort((left, right) => left - right);
    const middle = (values: number[]) =>
      values.length ? (values[Math.floor(values.length / 2)] ?? 0) : 0;
    const themeId =
      headings.length >= 2 && middle(bodyXs) - middle(headingXs) >= 56
        ? "resume-ledger"
        : "resume-plain";
    return {
      csv: pdfTextToResumeCsv(pageLines.map((line) => line.text).join("\n"), [...linkedUrls]),
      themeId,
    };
  } finally {
    await pdf.destroy();
  }
}

export async function importPdfResume(file: File): Promise<string> {
  return (await importPdfResumeWithLayout(file)).csv;
}
