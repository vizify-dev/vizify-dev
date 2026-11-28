import { parseCsv } from "../csv-parser";

const REQUIRED_COLUMNS = ["section", "title", "subtitle", "date", "details"] as const;
type Column = (typeof REQUIRED_COLUMNS)[number];
type ProfileField = "email" | "phone" | "location" | "summary";
export type ResumeEditorMode = "simple" | "advanced";
export type ResumeJob = {
  id: string;
  sourceIndex: number | null;
  section: string;
  role: string;
  company: string;
  dates: string;
  achievements: string[];
};

export type ResumeProfile = {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
};

export type ResumeData = {
  profile: ResumeProfile;
  jobs: ResumeJob[];
  sourceRows: string[][];
  columns: Record<Column, number>;
  profileRows: Partial<Record<"name" | ProfileField, number>>;
  jobRows: number[];
};

export class ResumeCsvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResumeCsvError";
  }
}

const normalize = (value: string) => value.trim().toLowerCase();
const splitItems = (value: string) => value.split("|").map((item) => item.trim()).filter(Boolean);

export function parseResume(csv: string): ResumeData {
  const sourceRows = parseCsv(csv);
  if (!sourceRows.length) throw new ResumeCsvError("The CSV is empty.");

  const header = sourceRows[0].map(normalize);
  const columns = Object.fromEntries(
    REQUIRED_COLUMNS.map((column) => [column, header.indexOf(column)]),
  ) as Record<Column, number>;
  if (REQUIRED_COLUMNS.some((column) => columns[column] < 0)) {
    throw new ResumeCsvError(
      `The CSV must include these columns: ${REQUIRED_COLUMNS.join(", ")}.`,
    );
  }
  if (sourceRows.slice(1).some((row) => row.length > header.length)) {
    throw new ResumeCsvError("A CSV row has more values than the header.");
  }

  const profile: ResumeProfile = {
    name: "",
    title: "",
    email: "",
    phone: "",
    location: "",
    summary: "",
  };
  const profileRows: ResumeData["profileRows"] = {};
  const jobs: ResumeJob[] = [];
  const jobRows: number[] = [];

  sourceRows.slice(1).forEach((row, offset) => {
    const sourceIndex = offset + 1;
    const value = (column: Column) => row[columns[column]]?.trim() ?? "";
    const section = normalize(value("section"));
    if (section === "name" && profileRows.name === undefined) {
      profile.name = value("title");
      profile.title = value("subtitle");
      profileRows.name = sourceIndex;
    } else if (section === "contact") {
      const contact = value("details");
      const field: ProfileField | null = contact.includes("@")
        ? "email"
        : /^[+\d(][\d\s().+-]{5,}$/.test(contact)
          ? "phone"
          : /^(https?:\/\/|www\.)/i.test(contact)
            ? null
            : "location";
      if (field && profileRows[field] === undefined) {
        profile[field] = contact;
        profileRows[field] = sourceIndex;
      }
    } else if (/about|summary|profile|objective/i.test(section) && profileRows.summary === undefined) {
      profile.summary = value("details");
      profileRows.summary = sourceIndex;
    } else if (/experience|employment|work/i.test(section)) {
      jobRows.push(sourceIndex);
      jobs.push({
        id: `job:${sourceIndex}`,
        sourceIndex,
        section: value("section"),
        role: value("title"),
        company: value("subtitle"),
        dates: value("date"),
        achievements: splitItems(value("details")),
      });
    }
  });

  return { profile, jobs, sourceRows, columns, profileRows, jobRows };
}

function quoteCsv(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(data: ResumeData): string {
  const rows = data.sourceRows.map((row) => [...row]);
  const removed = new Set(data.jobRows);
  const set = (row: string[], column: Column, value: string) => {
    row[data.columns[column]] = value;
  };
  const append = (values: Partial<Record<Column, string>>) => {
    const row = Array.from({ length: data.sourceRows[0].length }, () => "");
    for (const column of REQUIRED_COLUMNS) {
      if (values[column] !== undefined) set(row, column, values[column]);
    }
    rows.push(row);
  };

  if (data.profileRows.name === undefined) {
    if (data.profile.name || data.profile.title) {
      append({ section: "Name", title: data.profile.name, subtitle: data.profile.title });
    }
  } else {
    const row = rows[data.profileRows.name];
    set(row, "title", data.profile.name);
    set(row, "subtitle", data.profile.title);
  }

  for (const field of ["email", "phone", "location"] as const) {
    const sourceIndex = data.profileRows[field];
    if (sourceIndex === undefined) {
      if (data.profile[field]) append({ section: "Contact", details: data.profile[field] });
    } else {
      set(rows[sourceIndex], "details", data.profile[field]);
    }
  }

  if (data.profileRows.summary === undefined) {
    if (data.profile.summary) append({ section: "About Me", details: data.profile.summary });
  } else {
    set(rows[data.profileRows.summary], "details", data.profile.summary);
  }

  for (const job of data.jobs) {
    const row =
      job.sourceIndex === null
        ? Array.from({ length: data.sourceRows[0].length }, () => "")
        : [...(rows[job.sourceIndex] ?? [])];
    set(row, "section", job.section || "Work Experience");
    set(row, "title", job.role);
    set(row, "subtitle", job.company);
    set(row, "date", job.dates);
    set(row, "details", job.achievements.filter(Boolean).join("|"));
    if (job.sourceIndex === null) rows.push(row);
    else {
      rows[job.sourceIndex] = row;
      removed.delete(job.sourceIndex);
    }
  }

  return rows
    .filter((_, index) => index === 0 || !removed.has(index))
    .map((row) => row.map(quoteCsv).join(","))
    .join("\n") + "\n";
}
