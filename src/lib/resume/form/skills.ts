/** Skills are one flat list, though a CSV may spread them over several rows. */
import { appendRow, joinList, splitList, writeCells, type SourceRecord } from "./table";
import type { ResumeData } from "./types";

export const readSkills = (records: SourceRecord[]) =>
  records.flatMap(({ cells }) => splitList(cells.details));

/** The first skill row receives the whole list; any other skill rows are emptied. */
export function writeSkills(rows: string[][], data: ResumeData): void {
  const { skills, skillRows, columns } = data;
  const details = joinList(skills);

  skillRows.forEach((sourceIndex, position) => {
    writeCells(rows[sourceIndex], columns, { details: position === 0 ? details : "" });
  });
  if (!skillRows.length && skills.length) {
    appendRow(rows, columns, { section: "Technical Skills", details });
  }
}
