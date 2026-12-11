/** The single-valued fields: name, headline, contact details and summary. */
import { appendRow, writeCells, type SourceRecord } from "./table";
import type { ResumeData, ResumeProfile } from "./types";

const CONTACT_FIELDS = ["email", "phone", "location", "website", "linkedin"] as const;
const PHONE_PATTERN = /^[+\d(][\d\s().+-]{5,}$/;
const URL_PATTERN = /^(https?:\/\/|www\.|[\w-]+(?:\.[\w-]+)+(?:[/:?#]|$))/i;
const LINKEDIN_URL_PATTERN = /^(?:https?:\/\/)?(?:www\.)?linkedin\.com(?:[/:?#]|$)/i;

function contactField(value: string): (typeof CONTACT_FIELDS)[number] | null {
  if (value.includes("@")) return "email";
  if (PHONE_PATTERN.test(value)) return "phone";
  if (LINKEDIN_URL_PATTERN.test(value)) return "linkedin";
  if (URL_PATTERN.test(value)) return "website";
  return "location";
}

export function readProfile(records: {
  name?: SourceRecord;
  contacts: SourceRecord[];
  summary?: SourceRecord;
}): Pick<ResumeData, "profile" | "profileRows"> {
  const profile: ResumeProfile = {
    name: "",
    title: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    linkedin: "",
    summary: "",
  };
  const profileRows: ResumeData["profileRows"] = {};

  if (records.name) {
    profile.name = records.name.cells.title;
    profile.title = records.name.cells.subtitle;
    profileRows.name = records.name.sourceIndex;
  }
  for (const { sourceIndex, cells } of records.contacts) {
    const field = contactField(cells.details);
    if (field && profileRows[field] === undefined) {
      profile[field] = cells.details;
      profileRows[field] = sourceIndex;
    }
  }
  if (records.summary) {
    profile.summary = records.summary.cells.details;
    profileRows.summary = records.summary.sourceIndex;
  }

  return { profile, profileRows };
}

export function writeProfile(rows: string[][], data: ResumeData): void {
  const { profile, profileRows, columns } = data;

  const name = { title: profile.name, subtitle: profile.title };
  if (profileRows.name !== undefined) {
    writeCells(rows[profileRows.name], columns, name);
  } else if (profile.name || profile.title) {
    appendRow(rows, columns, { section: "Name", ...name });
  }

  const detailFields = [
    ...CONTACT_FIELDS.map((field) => ({ field, section: "Contact" })),
    { field: "summary" as const, section: "About Me" },
  ];
  for (const { field, section } of detailFields) {
    const sourceIndex = profileRows[field];
    if (sourceIndex !== undefined) {
      writeCells(rows[sourceIndex], columns, { details: profile[field] });
    } else if (profile[field]) {
      appendRow(rows, columns, { section, details: profile[field] });
    }
  }
}
