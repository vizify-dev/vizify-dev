import { parseCsv } from "../../csv-parser";
import { EDUCATION, JOB, PROJECT, readEntries } from "./entries";
import { readProfile } from "./profile";
import { readSkills } from "./skills";
import { readColumns, readRecords, type SourceRecord } from "./table";
import type { ResumeData } from "./types";

const SUMMARY_PATTERN = /about|summary|profile|objective/;

/** Sorts rows by the resume part they belong to. Unrecognised rows are left out. */
function groupBySection(records: SourceRecord[]) {
  let name: SourceRecord | undefined;
  let summary: SourceRecord | undefined;
  const contacts: SourceRecord[] = [];
  const jobs: SourceRecord[] = [];
  const skills: SourceRecord[] = [];
  const projects: SourceRecord[] = [];
  const education: SourceRecord[] = [];

  // Order matters: a section such as "Work Profile" matches more than one pattern.
  for (const record of records) {
    const section = record.cells.section.toLowerCase();
    if (section === "name") name ??= record;
    else if (section === "contact") contacts.push(record);
    else if (!summary && SUMMARY_PATTERN.test(section)) summary = record;
    else if (/experience|employment|work/.test(section)) jobs.push(record);
    else if (/skill/.test(section)) skills.push(record);
    else if (/project/.test(section)) projects.push(record);
    else if (/education|academic/.test(section)) education.push(record);
  }

  return { name, summary, contacts, jobs, skills, projects, education };
}

const sourceIndexes = (records: SourceRecord[]) => records.map((record) => record.sourceIndex);

export function parseResume(csv: string): ResumeData {
  const sourceRows = parseCsv(csv);
  const columns = readColumns(sourceRows);
  const groups = groupBySection(readRecords(sourceRows, columns));

  return {
    ...readProfile(groups),
    jobs: readEntries(JOB, groups.jobs),
    skills: readSkills(groups.skills),
    projects: readEntries(PROJECT, groups.projects),
    education: readEntries(EDUCATION, groups.education),
    sourceRows,
    columns,
    jobRows: sourceIndexes(groups.jobs),
    skillRows: sourceIndexes(groups.skills),
    projectRows: sourceIndexes(groups.projects),
    educationRows: sourceIndexes(groups.education),
  };
}
