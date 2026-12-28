import { parseResume } from "@/lib/resume/form";
import { parseCsv } from "@/lib/csv-parser";

export type MatchedRequirement = {
  skill: string;
  status: "matched" | "learning" | "missing";
  evidence: string;
};

const normalize = (value: string) =>
  value
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}+#./-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
const hasTerm = (text: string, skill: string) =>
  ` ${normalize(text)} `.includes(` ${normalize(skill)} `);
const LEARNING =
  /\b(learning|beginner|studying|coursework|familiar with|currently taking|basic knowledge)\b/i;

export function matchRequirements(requiredSkills: string[], csv: string): MatchedRequirement[] {
  if (!csv.trim() || !parseCsv(csv).some((row) => row.some((cell) => cell.trim()))) {
    return requiredSkills.map((skill) => ({ skill, status: "missing", evidence: "" }));
  }
  const resume = parseResume(csv);
  const content = [
    resume.profile.title,
    resume.profile.summary,
    ...resume.skills,
    ...resume.jobs.flatMap((job) => [job.role, job.company, ...job.achievements]),
    ...resume.projects.flatMap((project) => [project.name, project.description]),
    ...resume.education.flatMap((item) => [item.degree, item.details]),
  ].filter(Boolean);

  return requiredSkills.map((skill) => {
    const matches = content.filter((item) => hasTerm(item, skill));
    if (!matches.length) return { skill, status: "missing", evidence: "" };
    const directEvidence = matches.some((item) => !LEARNING.test(item));
    const learning = !directEvidence;
    const evidence = matches[0] ?? "";
    return { skill, status: learning ? "learning" : "matched", evidence };
  });
}

export function calculateMatchScore(items: MatchedRequirement[]) {
  if (!items.length) return 0;
  const score = items.reduce(
    (total, item) =>
      total + (item.status === "matched" ? 1 : item.status === "learning" ? 0.25 : 0),
    0,
  );
  return Math.round((score / items.length) * 100);
}

export function estimateResumeLines(csv: string) {
  const resume = parseResume(csv);
  const wrapLines = (value: string, width: number) =>
    value
      .split(/\r?\n/)
      .reduce((count, line) => count + Math.max(1, Math.ceil(line.length / width)), 0);
  return [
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
    ...resume.education.flatMap((item) => [
      item.degree,
      item.institution,
      item.dates,
      item.details,
    ]),
  ]
    .filter(Boolean)
    .reduce((count, value) => count + wrapLines(value, 88), 0);
}

export function isSingleColumnLayout(css: string) {
  const declarations = [...css.matchAll(/(?:grid-template-columns|column-count)\s*:\s*([^;{}]+)/gi)]
    .map((match) => match[1]?.trim() ?? "")
    .filter(Boolean);
  return declarations.every((value) => {
    if (/^1\s*(?:!important)?$/i.test(value)) return true;
    if (/^minmax\(0,\s*1fr\)$/i.test(value)) return true;
    if (/^repeat\(1\s*,/i.test(value)) return true;
    return (
      !/(?:\d+(?:\.\d+)?fr|\d+px|\d+%|\d+rem|\d+em)\s+(?:minmax|\d+(?:\.\d+)?fr|\d+px|\d+%|\d+rem|\d+em)/i.test(
        value,
      ) && !/^repeat\([2-9]/i.test(value)
    );
  });
}

export type WordDiffPart = { text: string; type: "same" | "added" | "removed" };

export function wordDiff(before: string, after: string): WordDiffPart[] {
  const left = before.split(/(\s+)/).filter(Boolean);
  const right = after.split(/(\s+)/).filter(Boolean);
  const rows = Array.from({ length: left.length + 1 }, () => new Uint16Array(right.length + 1));
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      rows[i]![j] =
        left[i] === right[j]
          ? rows[i + 1]![j + 1]! + 1
          : Math.max(rows[i + 1]![j]!, rows[i]![j + 1]!);
    }
  }
  const out: WordDiffPart[] = [];
  const add = (text: string, type: WordDiffPart["type"]) => {
    const last = out[out.length - 1];
    if (last?.type === type) last.text += text;
    else out.push({ text, type });
  };
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    if (i === left.length) add(right[j++]!, "added");
    else if (j === right.length) add(left[i++]!, "removed");
    else if (left[i] === right[j]) {
      add(left[i]!, "same");
      i += 1;
      j += 1;
    } else if (rows[i + 1]![j]! >= rows[i]![j + 1]!) add(left[i++]!, "removed");
    else add(right[j++]!, "added");
  }
  return out;
}
