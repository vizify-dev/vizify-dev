import { parseResume } from "@/lib/resume/form";
import { matchRequirements } from "./match";

export type AtsReadinessStatus = "pass" | "fail" | "pending" | "not_applicable";
export type AtsReadinessCategory = "content" | "pdf";

export type ExportedPdfMetrics = {
  pageCount: number;
  text: string;
  singleColumnReadingOrder: boolean;
};

export type AtsReadinessCheck = {
  id: string;
  label: string;
  status: AtsReadinessStatus;
  category: AtsReadinessCategory;
  detail: string;
  fix?: string;
  advisory?: boolean;
};

export type AtsReadinessReport = {
  checks: AtsReadinessCheck[];
  passed: number;
  checked: number;
  warnings: number;
  failed: number;
  pending: number;
  notApplicable: number;
};

export type AtsReadinessSummary = {
  label: string;
  contentPassed: number;
  contentChecks: number;
  failed: number;
  pendingPdf: number;
  ready: boolean;
};

export function summarizeAtsReadiness(checks: readonly AtsReadinessCheck[]): AtsReadinessSummary {
  const contentChecks = checks.filter(
    (check) => check.category === "content" && check.status !== "not_applicable",
  );
  const contentPassed = contentChecks.filter((check) => check.status === "pass").length;
  const failed = checks.filter((check) => check.status === "fail").length;
  const pendingPdf = checks.filter(
    (check) => check.category === "pdf" && check.status === "pending",
  ).length;
  const hasApplicableChecks = checks.some((check) => check.status !== "not_applicable");
  const ready = hasApplicableChecks && failed === 0 && pendingPdf === 0;
  const attention = failed
    ? ` · ${failed} ${failed === 1 ? "check needs" : "checks need"} attention`
    : "";
  const pdf = pendingPdf ? " · PDF not verified yet" : "";
  const label = ready
    ? `Ready · ${contentPassed} content ${contentPassed === 1 ? "check" : "checks"} passed`
    : hasApplicableChecks
      ? `${contentPassed} content ${contentPassed === 1 ? "check" : "checks"} passed${attention}${pdf}`
      : "No checks available";
  return { label, contentPassed, contentChecks: contentChecks.length, failed, pendingPdf, ready };
}

const A4_PAGE_HEIGHT_PX = (297 * 96) / 25.4;
const A4_PRINT_SAFETY_MARGIN_PX = 24;

export function estimateA4PageCount(
  renderedHeightPx: number,
  pageHeightPx = A4_PAGE_HEIGHT_PX,
  safetyMarginPx = A4_PRINT_SAFETY_MARGIN_PX,
): number | null {
  if (!Number.isFinite(renderedHeightPx) || renderedHeightPx <= 0) return null;
  const printableHeight = pageHeightPx - safetyMarginPx;
  if (printableHeight <= 0) return null;
  return Math.max(1, Math.ceil(renderedHeightPx / printableHeight));
}

export function formatA4PageEstimate(pageCount: number | null): string {
  if (pageCount === null) return "Measuring rendered A4 layout...";
  if (pageCount <= 1) return "Fits on 1 page";
  return `About ${pageCount} pages; consider trimming the longest sections.`;
}

export async function measureRenderedA4PageCount(html: string): Promise<number | null> {
  if (typeof document === "undefined") return null;
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText =
    "position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;visibility:hidden";
  const loaded = new Promise<void>((resolve, reject) => {
    frame.onload = () => resolve();
    frame.onerror = () => reject(new Error("Could not render the resume for a page estimate."));
  });
  frame.srcdoc = html;
  document.body.appendChild(frame);
  try {
    await loaded;
    const win = frame.contentWindow;
    const resume = win?.document.querySelector<HTMLElement>(".resume");
    if (!win || !resume) return null;
    win.document.documentElement.classList.add("is-printing");
    if (win.document.fonts) await win.document.fonts.ready;
    await Promise.all(
      Array.from(win.document.images).map((image) => image.decode().catch(() => undefined)),
    );
    resume.style.setProperty("box-sizing", "border-box", "important");
    resume.style.setProperty("width", "210mm", "important");
    resume.style.setProperty("max-width", "210mm", "important");
    resume.style.setProperty("height", "auto", "important");
    resume.style.setProperty("min-height", "0", "important");
    resume.style.setProperty("margin", "0", "important");
    return estimateA4PageCount(
      Math.max(resume.scrollHeight, resume.offsetHeight, resume.getBoundingClientRect().height),
    );
  } finally {
    frame.remove();
  }
}

function classifyDateFormat(value: string) {
  if (/\b(?:19|20)\d{2}\b/.test(value)) {
    if (
      /\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i.test(
        value,
      )
    ) {
      return "month-year";
    }
    if (/\b\d{1,2}[/-]\d{1,2}[/-](?:19|20)\d{2}\b/.test(value)) return "numeric-date";
    return "year";
  }
  return "unrecognized";
}

export function identifyMustHaveSkills(skills: readonly string[], jobText: string) {
  const lines = jobText
    .split(/[\r\n.!?;\u2022]+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const mustHavePattern =
    /\b(?:must(?:-have)?|required|requirement|essential|mandatory|minimum)\b/i;

  return skills.filter((skill) => {
    const skillPattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`,
      "iu",
    );
    return lines.some((line, index) => {
      if (!skillPattern.test(line)) return false;
      return mustHavePattern.test(line) || mustHavePattern.test(lines[index - 1] ?? "");
    });
  });
}

export function checkAtsReadiness({
  csv,
  css,
  documentHtml,
  requiredSkills,
  mustHaveSkills,
  jobText = "",
  exportedPdf,
  singleColumnLayout = true,
}: {
  csv: string;
  css: string;
  documentHtml: string;
  requiredSkills: readonly string[];
  mustHaveSkills: readonly string[];
  jobText?: string;
  exportedPdf?: ExportedPdfMetrics;
  singleColumnLayout?: boolean;
}): AtsReadinessReport {
  const resume = parseResume(csv);
  const sourceText = [
    resume.profile.name,
    resume.profile.title,
    resume.profile.email,
    resume.profile.phone,
    resume.profile.location,
    resume.profile.website,
    resume.profile.linkedin,
    resume.profile.summary,
    ...resume.jobs.flatMap((job) => [job.role, job.company, job.dates, ...job.achievements]),
    ...resume.skills,
    ...resume.projects.flatMap((project) => [project.name, project.subtitle, project.description]),
    ...resume.education.flatMap((education) => [
      education.degree,
      education.institution,
      education.dates,
      education.details,
    ]),
    ...resume.certifications.flatMap((certification) => [
      certification.title,
      certification.issuer,
      certification.date,
      certification.details,
    ]),
  ]
    .filter(Boolean)
    .join(" ");
  const text = exportedPdf?.text ?? "";
  const dates = [
    ...resume.jobs.map((job) => job.dates),
    ...resume.education.map((education) => education.dates),
    ...resume.certifications.map((certification) => certification.date),
  ].filter(Boolean);
  const dateFormats = new Set(dates.map(classifyDateFormat));
  const headingCount = [
    Boolean(resume.profile.summary),
    resume.jobs.length > 0 || resume.projects.length > 0,
    resume.skills.length > 0,
    resume.education.length > 0,
  ].filter(Boolean).length;
  const extractedMustHaves = mustHaveSkills.length
    ? [...mustHaveSkills]
    : identifyMustHaveSkills(requiredSkills, jobText);
  const keywordMatches = matchRequirements(extractedMustHaves, csv);
  const supportedCount = keywordMatches.filter((item) => item.status === "matched").length;
  const htmlWithoutStyles = documentHtml.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
  const hasComplexElements = /<table\b|<input\b|<textarea\b|role=["']textbox/i.test(
    htmlWithoutStyles,
  );
  const hasHiddenTextStyle =
    /(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\D|$)|font-size\s*:\s*0(?:px|pt|em|rem))/i.test(
      css,
    );
  const keywordCounts = requiredSkills.map((skill) => {
    const pattern = new RegExp(
      `(^|[^\\p{L}\\p{N}])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`,
      "giu",
    );
    return [...sourceText.matchAll(pattern)].length;
  });
  const stuffed = keywordCounts.some(
    (count) => count > 8 && count / Math.max(1, sourceText.split(/\s+/).length) > 0.04,
  );
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text);
  const hasPhone = /(?:\+?\d[\d\s().-]{7,}\d)/.test(text);

  const checks: AtsReadinessCheck[] = [
    {
      id: "selectable-text",
      label: "Selectable text",
      category: "pdf",
      status: exportedPdf ? (text.trim().length >= 80 ? "pass" : "fail") : "pending",
      detail: exportedPdf
        ? text.trim().length >= 80
          ? "Text was extracted from the exported PDF."
          : "The exported PDF contains little or no extractable text."
        : "Check the exported PDF to verify its text can be selected.",
      ...(exportedPdf && text.trim().length < 80 ? { fix: "Check PDF text extraction" } : {}),
    },
    {
      id: "reading-order",
      label: "PDF reading order",
      category: "pdf",
      status: exportedPdf ? (exportedPdf.singleColumnReadingOrder ? "pass" : "fail") : "pending",
      detail: exportedPdf
        ? exportedPdf.singleColumnReadingOrder
          ? "Extracted PDF text follows a top-to-bottom reading order."
          : "The exported PDF text order appears to jump between columns."
        : "Check the exported PDF to verify its extracted reading order.",
      ...(exportedPdf && !exportedPdf.singleColumnReadingOrder
        ? { fix: "Use single-column layout" }
        : {}),
    },
    {
      id: "contact-details",
      label: "Contact details",
      category: "pdf",
      status: exportedPdf ? (hasEmail && hasPhone ? "pass" : "fail") : "pending",
      detail: exportedPdf
        ? hasEmail && hasPhone
          ? "Email and phone were found in the exported PDF."
          : `Exported PDF ${hasEmail ? "includes email but is missing a phone number" : hasPhone ? "includes a phone number but is missing email" : "is missing email and phone"}.`
        : "Check the exported PDF to verify its contact details.",
      ...(exportedPdf && !hasPhone
        ? { fix: "Add phone" }
        : exportedPdf && !hasEmail
          ? { fix: "Add email" }
          : {}),
    },
    {
      id: "standard-headings",
      label: "Standard section headings",
      category: "content",
      status: headingCount === 4 ? "pass" : "fail",
      detail: `${headingCount} of 4 sections have content: Summary, Experience, Skills, Education.`,
      ...(headingCount < 4
        ? { fix: "Add relevant content under the missing standard sections." }
        : {}),
    },
    {
      id: "date-consistency",
      label: "Consistent dates",
      category: "content",
      status: !dates.length
        ? "not_applicable"
        : !dateFormats.has("unrecognized") && dateFormats.size === 1
          ? "pass"
          : "fail",
      detail: !dates.length
        ? "No work or education dates were found."
        : dateFormats.size === 1 && !dateFormats.has("unrecognized")
          ? "Dates use a consistent recognizable format."
          : "Some dates are missing a year or use mixed formats.",
      ...(dates.length && (dateFormats.size !== 1 || dateFormats.has("unrecognized"))
        ? { fix: "Use one date format consistently, such as Jan 2022 to Mar 2024." }
        : {}),
    },
    {
      id: "single-column-layout",
      label: "Single-column layout",
      category: "content",
      status: singleColumnLayout ? "pass" : "fail",
      detail: singleColumnLayout
        ? "Resume content uses a single column."
        : "The resume layout uses multiple columns, which may affect parsing.",
      ...(!singleColumnLayout ? { fix: "Use single-column layout" } : {}),
    },
    {
      id: "layout-elements",
      label: "No tables or text boxes",
      category: "content",
      status: hasComplexElements ? "fail" : "pass",
      detail: hasComplexElements
        ? "The rendered document includes elements some parsers may skip."
        : "The rendered resume uses ordinary text elements.",
      ...(hasComplexElements ? { fix: "Use single column" } : {}),
    },
    {
      id: "page-count",
      label: "PDF page count",
      category: "pdf",
      status: exportedPdf ? "pass" : "pending",
      detail: exportedPdf
        ? exportedPdf.pageCount > 1
          ? `The exported PDF has ${exportedPdf.pageCount} pages. This is a length warning, not an ATS failure.`
          : "The exported PDF has 1 page."
        : "Check the exported PDF to count its actual pages.",
      ...(exportedPdf && exportedPdf.pageCount > 1
        ? { advisory: true, fix: "Consider trimming the longest sections." }
        : {}),
    },
    {
      id: "must-have-keywords",
      label: "Supported must-have keywords",
      category: "content",
      status: !extractedMustHaves.length
        ? "not_applicable"
        : supportedCount === extractedMustHaves.length
          ? "pass"
          : "fail",
      detail: !extractedMustHaves.length
        ? "No explicit must-have requirements were identified after re-checking the posting."
        : `${supportedCount} of ${extractedMustHaves.length} explicit must-have terms have resume evidence.`,
      ...(extractedMustHaves.length && supportedCount < extractedMustHaves.length
        ? { fix: "Only add a missing term after confirming real experience." }
        : {}),
    },
    {
      id: "hidden-text",
      label: "No keyword stuffing or hidden text",
      category: "content",
      status: hasHiddenTextStyle || stuffed ? "fail" : "pass",
      detail: hasHiddenTextStyle
        ? "The resume styling contains a rule that can hide text."
        : stuffed
          ? "A requirement term appears unusually often."
          : "No hidden-text styling or obvious repeated-keyword stuffing was detected.",
      ...(hasHiddenTextStyle || stuffed
        ? { fix: "Remove hidden text and keep each keyword only where it fits naturally." }
        : {}),
    },
  ];

  return {
    checks,
    passed: checks.filter((check) => check.status === "pass").length,
    checked: checks.filter((check) => check.status === "pass" || check.status === "fail").length,
    warnings: checks.filter((check) => check.advisory).length,
    failed: checks.filter((check) => check.status === "fail").length,
    pending: checks.filter((check) => check.status === "pending").length,
    notApplicable: checks.filter((check) => check.status === "not_applicable").length,
  };
}
