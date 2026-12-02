/** Cell-level access to the resume CSV: columns, rows and list values. */
import type { ResumeColumn, ResumeData } from "./types";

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

  const header = rows[0].map((name) => name.trim().toLowerCase());
  if (REQUIRED_COLUMNS.some((column) => !header.includes(column))) {
    throw new ResumeCsvError(`The CSV must include these columns: ${REQUIRED_COLUMNS.join(", ")}.`);
  }
  if (rows.some((row) => row.length > header.length)) {
    throw new ResumeCsvError("A CSV row has more values than the header.");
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
