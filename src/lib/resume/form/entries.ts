/** Repeatable items (one CSV row each): how each kind maps to and from cells. */
import {
  joinList,
  splitList,
  writeCells,
  type Cells,
  type Columns,
  type SourceRecord,
} from "./table";
import type { ResumeEducation, ResumeJob, ResumeProject } from "./types";

type Entry = ResumeJob | ResumeProject | ResumeEducation;
type EntryFields<T extends Entry> = Omit<T, "id" | "sourceIndex" | "section">;

type EntryKind<T extends Entry> = {
  idPrefix: string;
  /** Section name given to entries added in the editor. */
  defaultSection: string;
  fromCells: (cells: SourceRecord["cells"]) => EntryFields<T>;
  toCells: (entry: T) => Cells;
};

export const JOB: EntryKind<ResumeJob> = {
  idPrefix: "job",
  defaultSection: "Work Experience",
  fromCells: ({ title, subtitle, date, details }) => ({
    role: title,
    company: subtitle,
    dates: date,
    achievements: splitList(details),
  }),
  toCells: ({ role, company, dates, achievements }) => ({
    title: role,
    subtitle: company,
    date: dates,
    details: joinList(achievements),
  }),
};

export const PROJECT: EntryKind<ResumeProject> = {
  idPrefix: "project",
  defaultSection: "Projects",
  fromCells: ({ title, subtitle, date, details }) => ({
    name: title,
    subtitle,
    description: details,
    meta: date,
  }),
  toCells: ({ name, subtitle, description, meta }) => ({
    title: name,
    subtitle,
    date: meta,
    details: description,
  }),
};

export const EDUCATION: EntryKind<ResumeEducation> = {
  idPrefix: "education",
  defaultSection: "Education",
  fromCells: ({ title, subtitle, date, details }) => ({
    degree: title,
    institution: subtitle,
    dates: date,
    details,
  }),
  toCells: ({ degree, institution, dates, details }) => ({
    title: degree,
    subtitle: institution,
    date: dates,
    details,
  }),
};

export function readEntries<T extends Entry>(kind: EntryKind<T>, records: SourceRecord[]): T[] {
  return records.map(
    ({ sourceIndex, cells }) =>
      ({
        id: `${kind.idPrefix}:${sourceIndex}`,
        sourceIndex,
        section: cells.section,
        ...kind.fromCells(cells),
      }) as T,
  );
}

/** Updates existing rows in place and appends rows for new entries. */
export function writeEntries<T extends Entry>(
  rows: string[][],
  columns: Columns,
  kind: EntryKind<T>,
  entries: T[],
): void {
  for (const entry of entries) {
    const row =
      entry.sourceIndex === null
        ? Array<string>(rows[0].length).fill("")
        : [...(rows[entry.sourceIndex] ?? [])];
    writeCells(row, columns, {
      section: entry.section || kind.defaultSection,
      ...kind.toCells(entry),
    });
    if (entry.sourceIndex === null) rows.push(row);
    else rows[entry.sourceIndex] = row;
  }
}
