const STOP_WORDS = new Set(
  "about above across after again against all almost alone along already also although always among and another any anyone anything are around away back because become been before being below between both build built but can could day days did different does done down during each either enough even every experience few find first for from full get give good great had has have having help her here high him his how however important including into its job just keep know large last least less like likely long made make many may might more most much must need never new next not now number off often old once one only open order other our out over part per place point possible present put quite rather really right role same see several should show since small some someone something state still such sure take team teams than that the their them then there these they thing this those though three through today together too two under until upon use used uses using very want was way well were what when where whether which while who why will with within without work worked working works would year years you your candidate required preferred qualifications responsibilities company looking strong ability skills minimum degree".split(
    " ",
  ),
);

const TECH_TERMS = [
  "typescript",
  "javascript",
  "react",
  "next.js",
  "node.js",
  "python",
  "java",
  "golang",
  "rust",
  "sql",
  "postgresql",
  "mysql",
  "mongodb",
  "redis",
  "graphql",
  "rest",
  "api",
  "docker",
  "kubernetes",
  "aws",
  "gcp",
  "azure",
  "terraform",
  "ci/cd",
  "git",
  "linux",
  "microservices",
  "kafka",
  "tailwind",
  "figma",
  "a/b testing",
  "analytics",
  "product strategy",
  "roadmapping",
  "user research",
  "agile",
  "scrum",
  "machine learning",
  "pytorch",
  "tensorflow",
  "llm",
  "observability",
  "datadog",
  "jest",
  "vitest",
  "playwright",
  "accessibility",
  "wcag",
  "security",
  "oauth",
  "jwt",
  "dbt",
  "snowflake",
  "bigquery",
  "tableau",
  "excel",
  "saas",
  "b2b",
] as const;

const ACTION_VERBS = [
  "architected",
  "automated",
  "built",
  "created",
  "cut",
  "decreased",
  "delivered",
  "designed",
  "developed",
  "directed",
  "drove",
  "eliminated",
  "engineered",
  "established",
  "executed",
  "expanded",
  "accelerated",
  "improved",
  "increased",
  "launched",
  "led",
  "managed",
  "migrated",
  "modernized",
  "optimized",
  "owned",
  "pioneered",
  "reduced",
  "redesigned",
  "refactored",
  "scaled",
  "shipped",
  "spearheaded",
  "streamlined",
] as const;

const WEAK_PHRASES = [
  "worked on",
  "helped with",
  "responsible for",
  "duties included",
  "assisted in",
  "tasked with",
] as const;

const METRIC_REGEX =
  /\b\d[\d,.]*\s?(?:%|\+|x\b|ms\b|s\b|k\b|m\b|b\b|hrs?\b|hours?\b|mins?\b|minutes?\b|days?\b|weeks?\b|months?\b|years?\b|users?\b|customers?\b|teams?\b|clients?\b|requests?\b|req\/s\b|qps\b|gb\b|mb\b)|\$\s?\d[\d,.]*/gi;

export type AtsObserverInput = {
  resumeText: string;
  impactText?: string;
  jobDescription: string;
  additionalKeywords?: readonly string[];
  sectionHeadings: readonly string[];
  hasEmail: boolean;
  hasPhone: boolean;
  hasTwoColumns: boolean;
};

export type AtsObserverReport = {
  score: number;
  grade: "A" | "A-" | "B+" | "B" | "C+" | "C";
  ready: boolean;
  wordCount: number;
  metricCount: number;
  actionVerbCount: number;
  detectedSections: string[];
  matchedKeywords: string[];
  missingKeywords: string[];
  weakPhrases: string[];
  subScores: {
    keywordMatch: number;
    structureAndContact: number;
    quantifiedImpact: number;
    actionAndClarity: number;
    parserSafety: number;
  };
};

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(text: string, term: string): boolean {
  return new RegExp(`(^|[^a-z0-9])${escapeRegex(term)}($|[^a-z0-9])`, "i").test(text);
}

function extractKeywords(
  jobDescription: string,
  additionalKeywords: readonly string[] = [],
): string[] {
  const clean = jobDescription.trim();
  if (!clean) return [];

  const lower = clean.toLowerCase();
  const keywords: string[] = [];
  const seen = new Set<string>();

  for (const term of TECH_TERMS) {
    if (keywords.length >= 18) break;
    if (containsTerm(lower, term) && !seen.has(term)) {
      seen.add(term);
      keywords.push(
        additionalKeywords.find((candidate) => candidate.toLowerCase() === term) ?? term,
      );
    }
  }

  for (const term of additionalKeywords) {
    const normalized = term.toLowerCase();
    if (keywords.length >= 18) break;
    if (term.trim() && !seen.has(normalized) && containsTerm(lower, normalized)) {
      seen.add(normalized);
      keywords.push(term);
    }
  }

  const counts = new Map<string, { display: string; count: number }>();
  for (const token of clean.replace(/[^a-zA-Z0-9+#./-]/g, " ").split(/\s+/)) {
    const display = token.replace(/^[-./]+|[-./]+$/g, "");
    const normalized = display.toLowerCase();
    if (display.length < 3 || STOP_WORDS.has(normalized) || /^\d+$/.test(normalized)) continue;

    const current = counts.get(normalized);
    counts.set(normalized, {
      display: current?.display ?? display,
      count: (current?.count ?? 0) + 1,
    });
  }

  for (const [normalized, candidate] of [...counts.entries()].sort(
    ([leftKey, left], [rightKey, right]) =>
      right.count - left.count || leftKey.localeCompare(rightKey),
  )) {
    if (keywords.length >= 18) break;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    keywords.push(candidate.display);
  }

  return keywords;
}

function detectSections(headings: readonly string[], resumeText: string): string[] {
  const headingLines = [...headings, ...resumeText.split(/\r?\n/)]
    .map((line) => line.trim().replace(/[:\s-]+$/, ""))
    .filter(Boolean);
  const definitions = [
    ["Summary", /^(?:summary|profile|about(?: me)?|objective)$/i],
    ["Experience", /^(?:experience|work experience|employment(?: history)?|work history)$/i],
    ["Projects", /^(?:projects|selected projects|key projects)$/i],
    ["Skills", /^(?:skills|technical skills|tech stack)$/i],
    ["Education", /^(?:education|academic(?: background)?|university)$/i],
  ] as const;
  return definitions
    .filter(([, pattern]) => headingLines.some((line) => pattern.test(line)))
    .map(([label]) => label);
}

export function analyzeResumeAts(input: AtsObserverInput): AtsObserverReport {
  const raw = input.resumeText.trim();
  const lower = raw.toLowerCase();
  const words = raw ? raw.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const impactText = input.impactText ?? raw;
  const metricCount = impactText.match(METRIC_REGEX)?.length ?? 0;
  const sections = detectSections(input.sectionHeadings, raw);
  const keywords = extractKeywords(input.jobDescription, input.additionalKeywords);
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const keyword of keywords) {
    (containsTerm(lower, keyword.toLowerCase()) ? matchedKeywords : missingKeywords).push(keyword);
  }

  let structureAndContact = 0;
  if (input.hasEmail) structureAndContact += 35;
  if (input.hasPhone) structureAndContact += 20;
  if (sections.includes("Experience") || sections.includes("Projects")) structureAndContact += 20;
  if (sections.includes("Skills")) structureAndContact += 15;
  if (sections.includes("Education")) structureAndContact += 10;

  const keywordMatch = keywords.length
    ? Math.round((matchedKeywords.length / keywords.length) * 100)
    : Math.min(100, 40 + TECH_TERMS.filter((term) => containsTerm(lower, term)).length * 8);
  const quantifiedImpact =
    metricCount >= 5
      ? 100
      : metricCount >= 3
        ? 85
        : metricCount === 2
          ? 70
          : metricCount === 1
            ? 48
            : wordCount
              ? 20
              : 0;

  const actionVerbs = ACTION_VERBS.filter((verb) =>
    new RegExp(`\\b${escapeRegex(verb)}\\b`, "i").test(lower),
  );
  const weakPhrases = WEAK_PHRASES.filter((phrase) => lower.includes(phrase));
  const actionAndClarity = wordCount
    ? Math.max(
        0,
        Math.min(100, 45 + Math.min(55, actionVerbs.length * 11) - weakPhrases.length * 16),
      )
    : 0;

  const hasGoodLength = wordCount >= 110 && wordCount <= 850;
  const hasDates = /\b(?:19|20)\d{2}\b|present/i.test(raw);
  let parserSafety = wordCount ? 100 : 0;
  if (input.hasTwoColumns) parserSafety -= 30;
  if (!hasGoodLength && wordCount) parserSafety -= 22;
  if (!hasDates && wordCount) parserSafety -= 18;
  parserSafety = Math.max(0, parserSafety);

  const score =
    wordCount === 0
      ? 0
      : Math.round(
          keywordMatch * 0.3 +
            structureAndContact * 0.2 +
            quantifiedImpact * 0.2 +
            actionAndClarity * 0.15 +
            parserSafety * 0.15,
        );
  const grade =
    score >= 90
      ? "A"
      : score >= 84
        ? "A-"
        : score >= 78
          ? "B+"
          : score >= 70
            ? "B"
            : score >= 60
              ? "C+"
              : "C";

  return {
    score,
    grade,
    ready: score >= 75,
    wordCount,
    metricCount,
    actionVerbCount: actionVerbs.length,
    detectedSections: sections,
    matchedKeywords,
    missingKeywords,
    weakPhrases,
    subScores: {
      keywordMatch,
      structureAndContact,
      quantifiedImpact,
      actionAndClarity,
      parserSafety,
    },
  };
}
