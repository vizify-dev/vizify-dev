import { toCsv as serializeRows } from "../../csv-serialize";
import { EDUCATION, JOB, PROJECT, writeEntries } from "./entries";
import { writeProfile } from "./profile";
import { writeSkills } from "./skills";
import type { ResumeData } from "./types";

/** Rows of jobs, projects and education that were deleted in the editor. */
function removedRows(data: ResumeData): Set<number> {
  const removed = new Set([...data.jobRows, ...data.projectRows, ...data.educationRows]);
  for (const { sourceIndex } of [...data.jobs, ...data.projects, ...data.education]) {
    if (sourceIndex !== null) removed.delete(sourceIndex);
  }
  return removed;
}

/** Writes the edited resume back over its source rows, preserving everything else. */
export function toCsv(data: ResumeData): string {
  const rows = data.sourceRows.map((row) => [...row]);

  // The order here decides the order of newly appended rows.
  writeProfile(rows, data);
  writeEntries(rows, data.columns, JOB, data.jobs);
  writeSkills(rows, data);
  writeEntries(rows, data.columns, PROJECT, data.projects);
  writeEntries(rows, data.columns, EDUCATION, data.education);

  const removed = removedRows(data);
  return `${serializeRows(rows.filter((_, index) => !removed.has(index)))}\n`;
}
