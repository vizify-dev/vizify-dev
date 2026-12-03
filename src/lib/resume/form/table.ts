/** Cell-level access to the resume CSV: columns, rows and list values. */
import type { ResumeColumn, ResumeData } from "./types";
import { withResumeHeader } from "../normalize";

const REQUIRED_COLUMNS: ResumeColumn[] = ["section", "title", "subtitle", "date", "details"];
const LIST_SEPARATOR = "|";

export type Columns = ResumeData["columns"];
export type Cells = Partial<Record<ResumeColumn, string>>;
export type SourceRecord = { sourceIndex: number; cells: Record<ResumeColumn, string> };

export class ResumeCsvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResumeCsvError";
  }
}

export function readColumns(rows: string[][]): Columns {
  if (!rows.length) throw new ResumeCsvError("The CSV is empty.");

  // Add a missing header row or alias "type"/"category" to "section" (edits rows in place).
  const fixed = withResumeHeader(rows);
  if (fixed !== rows) rows.splice(0, rows.length, ...fixed);

  const header = rows[0].map((name) => name.trim().toLowerCase());
  if (!header.includes("section")) {
    throw new ResumeCsvError(
      `The CSV needs a "section" column. Expected header: ${REQUIRED_COLUMNS.join(", ")}.`,
    );
  }
  if (rows.some((row) => row.length > header.length)) {
    throw new ResumeCsvError("A CSV row has more values than the header.");
  }

  // Add any missing optional columns (title, subtitle, date, details) as blanks.
  const missing = REQUIRED_COLUMNS.filter((column) => !header.includes(column));
  if (missing.length) {
    const width = header.length;
    rows.forEach((row, i) => {
      while (row.length < width) row.push("");
      row.push(...(i === 0 ? missing : missing.map(() => "")));
    });
    header.push(...missing);
  }

  return Object.fromEntries(
    REQUIRED_COLUMNS.map((column) => [column, header.indexOf(column)]),
  ) as Columns;
}

export function readRecords(rows: string[][], columns: Columns): SourceRecord[] {
  return rows.slice(1).map((row, offset) => ({
    sourceIndex: offset + 1,
    cells: Object.fromEntries(
      REQUIRED_COLUMNS.map((column) => [column, row[columns[column]]?.trim() ?? ""]),
    ) as SourceRecord["cells"],
  }));
}

export function writeCells(row: string[], columns: Columns, cells: Cells): void {
  for (const column of REQUIRED_COLUMNS) {
    const value = cells[column];
    if (value !== undefined) row[columns[column]] = value;
  }
}

export function appendRow(rows: string[][], columns: Columns, cells: Cells): void {
  const row = Array<string>(rows[0].length).fill("");
  writeCells(row, columns, cells);
  rows.push(row);
}

export const splitList = (value: string) =>
  value
    .split(LIST_SEPARATOR)
    .map((item) => item.trim())
    .filter(Boolean);

export const joinList = (items: string[]) => items.filter(Boolean).join(LIST_SEPARATOR);
