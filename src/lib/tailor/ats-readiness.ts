import { parseResume } from "@/lib/resume/form";
import { matchRequirements } from "./match";

export type AtsReadinessStatus = "pass" | "warning" | "fail" | "not-checked";

export type ExportedPdfMetrics = {
  pageCount: number;
  text: string;
  singleColumnReadingOrder: boolean;
};

export type AtsReadinessCheck = {
  id: string;
  label: string;
  status: AtsReadinessStatus;
  detail: string;
  fix?: string;
};

export type AtsReadinessReport = {
  checks: AtsReadinessCheck[];
  passed: number;
  checked: number;
  warnings: number;
  failed: number;
};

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
}: {
  csv: string;
  css: string;
  documentHtml: string;
  requiredSkills: readonly string[];
  mustHaveSkills: readonly string[];
  jobText?: string;
  exportedPdf?: ExportedPdfMetrics;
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
      status: exportedPdf
        ? text.trim().length >= 80
          ? "pass"
          : text.trim()
            ? "warning"
            : "fail"
        : "not-checked",
      detail: exportedPdf
        ? text.trim().length >= 80
          ? "Text was extracted from the exported PDF."
          : "The exported PDF contains little or no extractable text."
        : "Check the exported PDF to verify its text can be selected.",
      ...(exportedPdf && text.trim().length < 80 ? { fix: "Shorten with Tru" } : {}),
    },
    {
      id: "reading-order",
      label: "Single-column reading order",
      status: exportedPdf
        ? exportedPdf.singleColumnReadingOrder
          ? "pass"
          : "warning"
        : "not-checked",
      detail: exportedPdf
        ? exportedPdf.singleColumnReadingOrder
          ? "Extracted PDF text follows a top-to-bottom reading order."
          : "The exported PDF text order appears to jump between columns."
        : "Check the exported PDF to verify its extracted reading order.",
      ...(exportedPdf && !exportedPdf.singleColumnReadingOrder ? { fix: "Use single column" } : {}),
    },
    {
      id: "contact-details",
      label: "Contact details",
      status: exportedPdf ? (hasEmail && hasPhone ? "pass" : "warning") : "not-checked",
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
      status: headingCount === 4 ? "pass" : headingCount >= 2 ? "warning" : "fail",
      detail: `${headingCount} of 4 sections have content: Summary, Experience, Skills, Education.`,
      ...(headingCount < 4
        ? { fix: "Add relevant content under the missing standard sections." }
        : {}),
    },
    {
      id: "date-consistency",
      label: "Consistent dates",
      status:
        dates.length && !dateFormats.has("unrecognized") && dateFormats.size === 1
          ? "pass"
          : "warning",
      detail: !dates.length
        ? "No work or education dates were found."
        : dateFormats.size === 1 && !dateFormats.has("unrecognized")
          ? "Dates use a consistent recognizable format."
          : "Some dates are missing a year or use mixed formats.",
      ...(!dates.length || dateFormats.size !== 1 || dateFormats.has("unrecognized")
        ? { fix: "Use one date format consistently, such as Jan 2022 to Mar 2024." }
        : {}),
    },
    {
      id: "layout-elements",
      label: "No tables or text boxes",
      status: hasComplexElements ? "warning" : "pass",
      detail: hasComplexElements
        ? "The rendered document includes elements some parsers may skip."
        : "The rendered resume uses ordinary text elements.",
      ...(hasComplexElements ? { fix: "Use single column" } : {}),
    },
    {
      id: "page-count",
      label: "One-page PDF",
      status: exportedPdf ? (exportedPdf.pageCount === 1 ? "pass" : "warning") : "not-checked",
      detail: exportedPdf
        ? `The exported PDF has ${exportedPdf.pageCount} page${exportedPdf.pageCount === 1 ? "" : "s"}.`
        : "Check the exported PDF to count its actual pages.",
      ...(exportedPdf && exportedPdf.pageCount > 1 ? { fix: "Shorten with Tru" } : {}),
    },
    {
      id: "must-have-keywords",
      label: "Supported must-have keywords",
      status: !extractedMustHaves.length
        ? "not-checked"
        : supportedCount === extractedMustHaves.length
          ? "pass"
          : supportedCount
            ? "warning"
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
      status: hasHiddenTextStyle || stuffed ? "warning" : "pass",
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
    checked: checks.filter((check) => check.status !== "not-checked").length,
    warnings: checks.filter((check) => check.status === "warning").length,
    failed: checks.filter((check) => check.status === "fail").length,
  };
}
