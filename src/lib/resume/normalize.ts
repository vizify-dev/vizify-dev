const HEADER = ["section", "title", "subtitle", "date", "details"];
const SECTIONS = [
  "name",
  "contact",
  "photo",
  "about me",
  "about",
  "summary",
  "profile",
  "education",
  "professional experience",
  "experience",
  "work experience",
  "technical skills",
  "skills",
  "languages",
  "references",
  "additional information",
  "awards",
  "certifications",
];
const SECTION_ALIASES = ["type", "category", "heading"];

const clean = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/^\uFEFF/, "");

/** Fixes a missing header row or an aliased "section" header. Anything else is returned unchanged. */
export function withResumeHeader(table: string[][]): string[][] {
  if (table.length === 0) return table;
  const first = table[0].map(clean);
  if (first.includes("section")) return table;

  const looksLikeData = table
    .slice(0, 3)
    .filter((r) => SECTIONS.includes(clean(r[0] ?? ""))).length;
  if (SECTIONS.includes(first[0]) && looksLikeData >= Math.min(2, table.length)) {
    return [HEADER, ...table];
  }

  const i = first.findIndex((h) => SECTION_ALIASES.includes(h));
  if (i >= 0) {
    const header = [...table[0]];
    header[i] = "section";
    return [header, ...table.slice(1)];
  }
  return table;
}
