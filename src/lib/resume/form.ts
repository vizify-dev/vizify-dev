import { parseCsv } from "../csv-parser";
import {
  isResumeFontName,
  LEGACY_RESUME_TYPOGRAPHIES,
  RESUME_TYPOGRAPHY_PRESETS,
  resumeFontStack,
  type ResumeFontName,
  type ResumeTypography,
} from "./typography";

const REQUIRED_COLUMNS = ["section", "title", "subtitle", "date", "details"] as const;
type Column = (typeof REQUIRED_COLUMNS)[number];
type ProfileField = "email" | "phone" | "location" | "website" | "linkedin" | "summary";
const SAMPLE_FIELDS_COLUMN = "__vizify_sample_fields__";
type SampleEntryField = boolean | string[];
type SampleFields = Record<string, SampleEntryField>;
export type ResumeOtherSampleRow = {
  sourceIndex: number;
  section: string;
  sampleFields: Record<string, true>;
};
const LINKEDIN_URL_PATTERN = /^(?:https?:\/\/)?(?:www\.)?linkedin\.com(?:[/:?#]|$)/i;
const WEBSITE_URL_PATTERN = /^(https?:\/\/|www\.|[\w-]+(?:\.[\w-]+)+(?:[/:?#]|$))/i;

export type ResumeEditorMode = "simple" | "advanced";
export const RESUME_SECTION_IDS = [
  "about",
  "experience",
  "skills",
  "projects",
  "education",
  "awards",
  "languages",
  "references",
  "other",
] as const;
export type ResumeSectionId = (typeof RESUME_SECTION_IDS)[number];
type ResumeLayoutSettings = {
  paperSize: "A4" | "Letter";
  orientation: "portrait" | "landscape";
  columns: "single" | "two";
  pageMargin: number;
  sectionSpacing: number;
  lineHeight: number;
  keepSectionsTogether: boolean;
  paperStock: "cotton" | "rag" | "linen" | "vellum";
  fontWeight: "regular" | "medium" | "bold";
  sectionOrder: ResumeSectionId[];
  hiddenSections: ResumeSectionId[];
  customCss: string;
};
export type ResumeStyleSettings = {
  accent: string;
  typography: ResumeTypography;
  headingFont?: ResumeFontName;
  bodyFont?: ResumeFontName;
  textSize: number;
  textSizeUnit?: "pt";
} & Partial<ResumeLayoutSettings>;
export type NormalizedResumeStyleSettings = ResumeStyleSettings & ResumeLayoutSettings;
export type ResumeJob = {
  id: string;
  sourceIndex: number | null;
  section: string;
  role: string;
  company: string;
  dates: string;
  achievements: string[];
  sampleFields?: SampleFields;
};
export type ResumeProject = {
  id: string;
  sourceIndex: number | null;
  section: string;
  name: string;
  subtitle: string;
  description: string;
  meta: string;
  sampleFields?: SampleFields;
};
export type ResumeEducation = {
  id: string;
  sourceIndex: number | null;
  section: string;
  degree: string;
  institution: string;
  dates: string;
  details: string;
  sampleFields?: SampleFields;
};
export type ResumeCertification = {
  id: string;
  sourceIndex: number | null;
  section: string;
  title: string;
  issuer: string;
  date: string;
  details: string;
  sampleFields?: SampleFields;
};
export type ResumeProfile = {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  summary: string;
  sampleFields?: Partial<Record<"name" | "title" | ProfileField, true>>;
};
export type ResumeData = {
  profile: ResumeProfile;
  jobs: ResumeJob[];
  skills: string[];
  projects: ResumeProject[];
  education: ResumeEducation[];
  certifications: ResumeCertification[];
  sourceRows: string[][];
  columns: Record<Column, number>;
  profileRows: Partial<Record<"name" | ProfileField, number>>;
  jobRows: number[];
  skillRows: number[];
  projectRows: number[];
  educationRows: number[];
  certificationRows: number[];
  sampleSkills?: boolean;
  otherSampleRows: ResumeOtherSampleRow[];
};

function readSampleFields(value: string | undefined): SampleFields {
  if (!value) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([, field]) =>
          field === true ||
          (Array.isArray(field) && field.every((item) => typeof item === "string")),
      ),
    ) as SampleFields;
  } catch {
    return {};
  }
}

export function replaceResumeText(
  data: ResumeData,
  search: string,
  replacement: string,
): { data: ResumeData; count: number } {
  if (!search) return { data, count: 0 };

  const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  let count = 0;
  const replace = (value: string) =>
    value.replace(pattern, () => {
      count += 1;
      return replacement;
    });

  return {
    data: {
      ...data,
      profile: {
        name: replace(data.profile.name),
        title: replace(data.profile.title),
        email: replace(data.profile.email),
        phone: replace(data.profile.phone),
        location: replace(data.profile.location),
        website: replace(data.profile.website),
        linkedin: replace(data.profile.linkedin),
        summary: replace(data.profile.summary),
      },
      jobs: data.jobs.map((job) => ({
        ...job,
        role: replace(job.role),
        company: replace(job.company),
        dates: replace(job.dates),
        achievements: job.achievements.map(replace),
      })),
      skills: data.skills.map(replace),
      projects: data.projects.map((project) => ({
        ...project,
        name: replace(project.name),
        subtitle: replace(project.subtitle),
        description: replace(project.description),
        meta: replace(project.meta),
      })),
      education: data.education.map((item) => ({
        ...item,
        degree: replace(item.degree),
        institution: replace(item.institution),
        dates: replace(item.dates),
        details: replace(item.details),
      })),
      certifications: data.certifications.map((item) => ({
        ...item,
        title: replace(item.title),
        issuer: replace(item.issuer),
        date: replace(item.date),
        details: replace(item.details),
      })),
    },
    count,
  };
}

export class ResumeCsvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ResumeCsvError";
  }
}

const normalize = (value: string) => value.trim().toLowerCase();
const PHONE_PATTERN = /^[+\d(][\d\s().+-]*$/;
export const isPhoneLike = (value: string) => PHONE_PATTERN.test(value);
const splitItems = (value: string, preserveWhitespace = false) =>
  value
    .split("|")
    .map((item) => (preserveWhitespace ? item : item.trim()))
    .filter((item) => (preserveWhitespace ? item.length > 0 : Boolean(item)));

function readProjectFields(title: string, subtitle: string, meta: string, details: string) {
  const legacyParts = details.split(" · ");
  if (!subtitle && !meta && legacyParts.length >= 3) {
    const descriptionEnd = legacyParts.findIndex(
      (part, index) => index > 0 && /[.!?]$/.test(part.trim()),
    );
    if (descriptionEnd > 0 && descriptionEnd < legacyParts.length - 1) {
      return {
        name: title,
        subtitle: legacyParts[0],
        description: legacyParts.slice(1, descriptionEnd + 1).join(" · "),
        meta: legacyParts.slice(descriptionEnd + 1).join(" · "),
      };
    }
  }
  return { name: title, subtitle, description: details, meta };
}

export function parseResume(
  csv: string,
  { preserveWhitespace = false }: { preserveWhitespace?: boolean } = {},
): ResumeData {
  let sourceRows = parseCsv(csv);
  if (!sourceRows.length) throw new ResumeCsvError("The CSV is empty.");

  const header = sourceRows[0].map(normalize);
  if (!header.includes("section")) {
    throw new ResumeCsvError(
      `The CSV needs a "section" column. Expected header: ${REQUIRED_COLUMNS.join(", ")}.`,
    );
  }
  if (sourceRows.slice(1).some((row) => row.length > header.length)) {
    throw new ResumeCsvError("A CSV row has more values than the header.");
  }

  const missing = REQUIRED_COLUMNS.filter((column) => !header.includes(column));
  if (missing.length) {
    const width = header.length;
    sourceRows = sourceRows.map((row, index) => {
      while (row.length < width) row.push("");
      return [...row, ...(index === 0 ? missing : missing.map(() => ""))];
    });
    header.push(...missing);
  }

  const columns = Object.fromEntries(
    REQUIRED_COLUMNS.map((column) => [column, header.indexOf(column)]),
  ) as Record<Column, number>;
  const sampleFieldsColumn = header.indexOf(SAMPLE_FIELDS_COLUMN);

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
  const jobs: ResumeJob[] = [];
  const skills: string[] = [];
  const projects: ResumeProject[] = [];
  const education: ResumeEducation[] = [];
  const certifications: ResumeCertification[] = [];
  const jobRows: number[] = [];
  const skillRows: number[] = [];
  const projectRows: number[] = [];
  const educationRows: number[] = [];
  const certificationRows: number[] = [];
  const otherSampleRows: ResumeOtherSampleRow[] = [];
  let sampleSkills = false;
  const sampleFieldsForRow = (row: string[]) =>
    readSampleFields(sampleFieldsColumn === -1 ? undefined : row[sampleFieldsColumn]);

  sourceRows.slice(1).forEach((row, offset) => {
    const sourceIndex = offset + 1;
    const value = (column: Column) => {
      const cell = row[columns[column]] ?? "";
      return preserveWhitespace && column !== "section" ? cell : cell.trim();
    };
    const section = normalize(value("section"));
    const sampleFields = sampleFieldsForRow(row);
    if (section === "name" && profileRows.name === undefined) {
      profile.name = value("title");
      profile.title = value("subtitle");
      profileRows.name = sourceIndex;
      const profileFields: Partial<Record<"name" | "title", true>> = {};
      if (sampleFields.name === true) profileFields.name = true;
      if (sampleFields.title === true) profileFields.title = true;
      if (Object.keys(profileFields).length) profile.sampleFields = profileFields;
    } else if (
      section === "contact" ||
      section === "email" ||
      section === "website" ||
      section === "portfolio" ||
      section === "github" ||
      section === "linkedin"
    ) {
      const contact = value("details");
      const normalizedContact = contact.trim();
      if (!normalizedContact && section === "contact") return;
      const field: ProfileField | null =
        section === "email"
          ? "email"
          : section === "linkedin"
            ? "linkedin"
            : section === "website" || section === "portfolio" || section === "github"
              ? "website"
              : normalizedContact.includes("@")
                ? "email"
                : isPhoneLike(normalizedContact)
                  ? "phone"
                  : LINKEDIN_URL_PATTERN.test(normalizedContact)
                    ? "linkedin"
                    : WEBSITE_URL_PATTERN.test(normalizedContact)
                      ? "website"
                      : "location";
      if (field && profileRows[field] === undefined) {
        profile[field] = contact;
        profileRows[field] = sourceIndex;
        if (sampleFields[field] === true) {
          profile.sampleFields = { ...profile.sampleFields, [field]: true };
        }
      }
    } else if (
      /about|summary|profile|objective/i.test(section) &&
      profileRows.summary === undefined
    ) {
      profile.summary = value("details");
      profileRows.summary = sourceIndex;
      if (sampleFields.summary === true) {
        profile.sampleFields = { ...profile.sampleFields, summary: true };
      }
    } else if (/experience|employment|work/i.test(section)) {
      jobRows.push(sourceIndex);
      jobs.push({
        id: `job:${sourceIndex}`,
        sourceIndex,
        section: value("section"),
        role: value("title"),
        company: value("subtitle"),
        dates: value("date"),
        achievements: splitItems(value("details"), preserveWhitespace),
        ...(Object.keys(sampleFields).length ? { sampleFields } : {}),
      });
    } else if (/skill/i.test(section)) {
      sampleSkills ||= sampleFields.skills === true;
      skills.push(
        ...splitItems(value("details"), preserveWhitespace).filter(
          (skill) => !skill.trim().endsWith(":"),
        ),
      );
      skillRows.push(sourceIndex);
    } else if (/project/i.test(section)) {
      projectRows.push(sourceIndex);
      projects.push({
        id: `project:${sourceIndex}`,
        sourceIndex,
        section: value("section"),
        ...readProjectFields(value("title"), value("subtitle"), value("date"), value("details")),
        ...(Object.keys(sampleFields).length ? { sampleFields } : {}),
      });
    } else if (/award|certif|honou?r/i.test(section)) {
      certificationRows.push(sourceIndex);
      certifications.push({
        id: `certification:${sourceIndex}`,
        sourceIndex,
        section: value("section"),
        title: value("title"),
        issuer: value("subtitle"),
        date: value("date"),
        details: value("details"),
        ...(Object.keys(sampleFields).length ? { sampleFields } : {}),
      });
    } else if (/education|academic/i.test(section)) {
      educationRows.push(sourceIndex);
      education.push({
        id: `education:${sourceIndex}`,
        sourceIndex,
        section: value("section"),
        degree: value("title"),
        institution: value("subtitle"),
        dates: value("date"),
        details: value("details"),
        ...(Object.keys(sampleFields).length ? { sampleFields } : {}),
      });
    } else if (Object.keys(sampleFields).length) {
      otherSampleRows.push({
        sourceIndex,
        section: value("section"),
        sampleFields: Object.fromEntries(
          Object.entries(sampleFields).filter(
            (entry): entry is [string, true] => entry[1] === true,
          ),
        ),
      });
    }
  });

  return {
    profile,
    jobs,
    skills,
    projects,
    education,
    certifications,
    sourceRows,
    columns,
    profileRows,
    jobRows,
    skillRows,
    projectRows,
    educationRows,
    certificationRows,
    otherSampleRows,
    ...(sampleSkills ? { sampleSkills: true } : {}),
  };
}

function quoteCsv(value: string) {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function toCsv(data: ResumeData): string {
  const rows = data.sourceRows.map((row) => [...row]);
  const initialHeader = rows[0] ?? [];
  let sampleFieldsColumn = initialHeader.indexOf(SAMPLE_FIELDS_COLUMN);
  const hasSampleFields = Boolean(
    data.sampleSkills ||
    Object.keys(data.profile.sampleFields ?? {}).length ||
    [...data.jobs, ...data.projects, ...data.education, ...data.certifications].some(
      (entry) => Object.keys(entry.sampleFields ?? {}).length,
    ) ||
    data.otherSampleRows.some((entry) => Object.keys(entry.sampleFields).length),
  );
  if (hasSampleFields && sampleFieldsColumn === -1) {
    sampleFieldsColumn = initialHeader.length;
    rows[0]!.push(SAMPLE_FIELDS_COLUMN);
    for (const row of rows.slice(1)) row.push("");
  }
  const writeSampleFields = (sourceIndex: number | undefined, fields: SampleFields) => {
    if (sampleFieldsColumn === -1 || sourceIndex === undefined || !rows[sourceIndex]) return;
    rows[sourceIndex]![sampleFieldsColumn] =
      Object.keys(fields).length > 0 ? JSON.stringify(fields) : "";
  };
  if (sampleFieldsColumn !== -1) {
    for (const row of rows.slice(1)) row[sampleFieldsColumn] = "";
    const profileRows = data.profileRows;
    writeSampleFields(profileRows.name, {
      ...(data.profile.sampleFields?.name ? { name: true } : {}),
      ...(data.profile.sampleFields?.title ? { title: true } : {}),
    });
    for (const field of ["email", "phone", "location", "website", "linkedin", "summary"] as const) {
      writeSampleFields(
        profileRows[field],
        data.profile.sampleFields?.[field] ? { [field]: true } : {},
      );
    }
    data.jobs.forEach((entry) =>
      writeSampleFields(entry.sourceIndex ?? undefined, entry.sampleFields ?? {}),
    );
    data.projects.forEach((entry) =>
      writeSampleFields(entry.sourceIndex ?? undefined, entry.sampleFields ?? {}),
    );
    data.education.forEach((entry) =>
      writeSampleFields(entry.sourceIndex ?? undefined, entry.sampleFields ?? {}),
    );
    data.certifications.forEach((entry) =>
      writeSampleFields(entry.sourceIndex ?? undefined, entry.sampleFields ?? {}),
    );
    if (data.sampleSkills) writeSampleFields(data.skillRows[0], { skills: true });
    data.otherSampleRows.forEach((entry) =>
      writeSampleFields(entry.sourceIndex, entry.sampleFields),
    );
  }
  const removed = new Set([
    ...data.jobRows,
    ...data.skillRows,
    ...data.projectRows,
    ...data.educationRows,
    ...data.certificationRows,
  ]);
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

  for (const field of ["email", "phone", "location", "website", "linkedin"] as const) {
    const sourceIndex = data.profileRows[field];
    if (sourceIndex === undefined) {
      if (data.profile[field]) {
        append({
          section: field === "email" && !data.profile.email.includes("@") ? "Email" : "Contact",
          details: data.profile[field],
        });
      }
    } else {
      if (field === "email") {
        set(rows[sourceIndex], "section", data.profile.email.includes("@") ? "Contact" : "Email");
      } else if (field === "website" || field === "linkedin") {
        set(rows[sourceIndex], "section", "Contact");
      }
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

  if (data.skillRows.length) {
    data.skillRows.forEach((sourceIndex, index) => {
      const row = [...rows[sourceIndex]];
      set(row, "details", index === 0 ? data.skills.filter(Boolean).join("|") : "");
      rows[sourceIndex] = row;
      removed.delete(sourceIndex);
    });
  } else if (data.skills.length) {
    append({ section: "Technical Skills", details: data.skills.filter(Boolean).join("|") });
  }

  for (const project of data.projects) {
    const row =
      project.sourceIndex === null
        ? Array.from({ length: data.sourceRows[0].length }, () => "")
        : [...(rows[project.sourceIndex] ?? [])];
    set(row, "section", project.section || "Projects");
    set(row, "title", project.name);
    set(row, "subtitle", project.subtitle);
    set(row, "date", project.meta);
    set(row, "details", project.description);
    if (project.sourceIndex === null) rows.push(row);
    else {
      rows[project.sourceIndex] = row;
      removed.delete(project.sourceIndex);
    }
  }

  for (const education of data.education) {
    const row =
      education.sourceIndex === null
        ? Array.from({ length: data.sourceRows[0].length }, () => "")
        : [...(rows[education.sourceIndex] ?? [])];
    set(row, "section", education.section || "Education");
    set(row, "title", education.degree);
    set(row, "subtitle", education.institution);
    set(row, "date", education.dates);
    set(row, "details", education.details);
    if (education.sourceIndex === null) rows.push(row);
    else {
      rows[education.sourceIndex] = row;
      removed.delete(education.sourceIndex);
    }
  }

  for (const certification of data.certifications) {
    const row =
      certification.sourceIndex === null
        ? Array.from({ length: data.sourceRows[0].length }, () => "")
        : [...(rows[certification.sourceIndex] ?? [])];
    set(row, "section", certification.section || "Certifications");
    set(row, "title", certification.title);
    set(row, "subtitle", certification.issuer);
    set(row, "date", certification.date);
    set(row, "details", certification.details);
    if (certification.sourceIndex === null) rows.push(row);
    else {
      rows[certification.sourceIndex] = row;
      removed.delete(certification.sourceIndex);
    }
  }

  const retainedRows = rows.filter((_, index) => index === 0 || !removed.has(index));
  if (!hasSampleFields && sampleFieldsColumn !== -1) {
    retainedRows.forEach((row) => row.splice(sampleFieldsColumn, 1));
  }
  return retainedRows.map((row) => row.map(quoteCsv).join(",")).join("\n") + "\n";
}

export function markResumeSample(data: ResumeData): ResumeData {
  const profileSampleFields = Object.fromEntries(
    Object.entries(data.profile)
      .filter(([key, value]) => key !== "sampleFields" && typeof value === "string" && value)
      .map(([key]) => [key, true]),
  ) as ResumeProfile["sampleFields"];
  return {
    ...data,
    profile: { ...data.profile, sampleFields: profileSampleFields },
    jobs: data.jobs.map((job) => ({
      ...job,
      sampleFields: {
        ...(job.role ? { role: true } : {}),
        ...(job.company ? { company: true } : {}),
        ...(job.dates ? { dates: true } : {}),
        ...(job.achievements.length ? { achievements: [...job.achievements] } : {}),
      },
    })),
    sampleSkills: data.skills.length > 0,
    projects: data.projects.map((project) => ({
      ...project,
      sampleFields: {
        ...(project.name ? { name: true } : {}),
        ...(project.subtitle ? { subtitle: true } : {}),
        ...(project.description ? { description: true } : {}),
        ...(project.meta ? { meta: true } : {}),
      },
    })),
    education: data.education.map((item) => ({
      ...item,
      sampleFields: {
        ...(item.degree ? { degree: true } : {}),
        ...(item.institution ? { institution: true } : {}),
        ...(item.dates ? { dates: true } : {}),
        ...(item.details ? { details: true } : {}),
      },
    })),
    certifications: data.certifications.map((item) => ({
      ...item,
      sampleFields: {
        ...(item.title ? { title: true } : {}),
        ...(item.issuer ? { issuer: true } : {}),
        ...(item.date ? { date: true } : {}),
        ...(item.details ? { details: true } : {}),
      },
    })),
    otherSampleRows: data.sourceRows.slice(1).flatMap((row, offset) => {
      const section = row[data.columns.section] ?? "";
      if (
        /^(name|contact|email|website|portfolio|github|linkedin)$/i.test(section) ||
        /about|summary|profile|objective|experience|employment|work|skill|project|award|certif|honou?r|education|academic/i.test(
          section,
        )
      ) {
        return [];
      }
      const sampleFields = Object.fromEntries(
        row.flatMap((value, column) =>
          value && column !== data.sourceRows[0].indexOf(SAMPLE_FIELDS_COLUMN)
            ? [[String(column), true]]
            : [],
        ),
      ) as Record<string, true>;
      return Object.keys(sampleFields).length
        ? [{ sourceIndex: offset + 1, section, sampleFields }]
        : [];
    }),
  };
}

export function markResumeSampleCsv(csv: string): string {
  return toCsv(markResumeSample(parseResume(csv)));
}

export function hasResumeSampleMarker(csv: string): boolean {
  return parseCsv(csv).some((row) => row.some((cell) => cell.trim() === SAMPLE_FIELDS_COLUMN));
}

export function clearChangedResumeSampleFields(previous: ResumeData, next: ResumeData): ResumeData {
  const profileSampleFields = { ...next.profile.sampleFields };
  for (const field of Object.keys(previous.profile.sampleFields ?? {}) as Array<
    keyof NonNullable<ResumeProfile["sampleFields"]>
  >) {
    if (previous.profile[field] !== next.profile[field]) delete profileSampleFields[field];
  }
  const clearEntries = <T extends { id: string; sampleFields?: SampleFields }>(
    before: T[],
    after: T[],
    arrayFields: string[] = [],
  ) =>
    after.map((entry) => {
      const old = before.find((item) => item.id === entry.id);
      if (!old?.sampleFields) return entry;
      const sampleFields = { ...entry.sampleFields };
      for (const field of Object.keys(old.sampleFields)) {
        if (!(field in sampleFields)) continue;
        if (arrayFields.includes(field)) {
          const sampleValues = Array.isArray(old.sampleFields[field])
            ? old.sampleFields[field]
            : [];
          const currentValue = (entry as Record<string, unknown>)[field];
          const currentValues = Array.isArray(currentValue) ? currentValue : [];
          const remaining = sampleValues.filter((value) => currentValues.includes(value));
          if (remaining.length) sampleFields[field] = remaining;
          else delete sampleFields[field];
        } else if (
          (old as Record<string, unknown>)[field] !== (entry as Record<string, unknown>)[field]
        ) {
          delete sampleFields[field];
        }
      }
      return { ...entry, sampleFields };
    });
  const otherSampleRows = next.otherSampleRows.flatMap((entry) => {
    const oldEntry = previous.otherSampleRows.find(
      (candidate) => candidate.sourceIndex === entry.sourceIndex,
    );
    if (!oldEntry) return [entry];
    const sampleFields = { ...entry.sampleFields };
    const oldRow = previous.sourceRows[entry.sourceIndex];
    const newRow = next.sourceRows[entry.sourceIndex];
    for (const field of Object.keys(oldEntry.sampleFields)) {
      if (!(field in sampleFields)) continue;
      const column = Number(field);
      if (!oldRow || !newRow || oldRow[column] !== newRow[column]) delete sampleFields[field];
    }
    return Object.keys(sampleFields).length ? [{ ...entry, sampleFields }] : [];
  });
  return {
    ...next,
    profile: { ...next.profile, sampleFields: profileSampleFields },
    sampleSkills: previous.sampleSkills
      ? previous.skills.length === next.skills.length &&
        previous.skills.every((skill, index) => skill === next.skills[index])
        ? true
        : undefined
      : next.sampleSkills,
    jobs: clearEntries(previous.jobs, next.jobs, ["achievements"]),
    projects: clearEntries(previous.projects, next.projects),
    education: clearEntries(previous.education, next.education),
    certifications: clearEntries(previous.certifications, next.certifications),
    otherSampleRows,
  };
}

export function resumeSampleSections(data: ResumeData): string[] {
  return [
    ...(Object.keys(data.profile.sampleFields ?? {}).length ? ["about"] : []),
    ...(data.jobs.some((entry) => Object.keys(entry.sampleFields ?? {}).length)
      ? ["experience"]
      : []),
    ...(data.sampleSkills ? ["skills"] : []),
    ...(data.projects.some((entry) => Object.keys(entry.sampleFields ?? {}).length)
      ? ["projects"]
      : []),
    ...(data.education.some((entry) => Object.keys(entry.sampleFields ?? {}).length)
      ? ["education"]
      : []),
    ...(data.certifications.some((entry) => Object.keys(entry.sampleFields ?? {}).length)
      ? ["certifications"]
      : []),
    ...new Set(
      data.otherSampleRows
        .filter((entry) => Object.keys(entry.sampleFields).length)
        .map((entry) => entry.section),
    ),
  ];
}

export function clearResumeSampleSection(data: ResumeData, section: string): ResumeData {
  const matchingOtherRows = data.otherSampleRows.filter((entry) => entry.section === section);
  if (matchingOtherRows.length) {
    const sourceRows = data.sourceRows.map((row) => [...row]);
    for (const entry of matchingOtherRows) {
      for (const field of Object.keys(entry.sampleFields)) {
        const column = Number(field);
        sourceRows[entry.sourceIndex][column] = "";
      }
    }
    return {
      ...data,
      sourceRows,
      otherSampleRows: data.otherSampleRows.filter((entry) => entry.section !== section),
    };
  }
  if (section === "about") {
    const profile = { ...data.profile };
    for (const field of Object.keys(profile.sampleFields ?? {}) as Array<
      keyof NonNullable<ResumeProfile["sampleFields"]>
    >) {
      profile[field] = "";
    }
    return { ...data, profile: { ...profile, sampleFields: {} } };
  }
  if (section === "skills") {
    return data.sampleSkills ? { ...data, skills: [], sampleSkills: false } : data;
  }
  const clearEntries = <T extends { sampleFields?: SampleFields }>(
    entries: T[],
    fields: string[],
  ): T[] =>
    entries.map((entry) => {
      const sampleFields = { ...entry.sampleFields };
      const next: Record<string, unknown> = { ...entry };
      for (const field of fields) {
        const marked = sampleFields[field];
        if (Array.isArray(marked)) {
          const current = next[field];
          if (Array.isArray(current)) {
            next[field] = current.filter((value) => !marked.includes(value));
          }
        } else if (marked) {
          next[field] = Array.isArray(next[field]) ? [] : "";
        }
        delete sampleFields[field];
      }
      return { ...entry, ...next, sampleFields };
    });
  if (section === "experience") {
    return {
      ...data,
      jobs: clearEntries(data.jobs, ["role", "company", "dates", "achievements"]),
    };
  }
  if (section === "projects") {
    return {
      ...data,
      projects: clearEntries(data.projects, ["name", "subtitle", "description", "meta"]),
    };
  }
  if (section === "education") {
    return {
      ...data,
      education: clearEntries(data.education, ["degree", "institution", "dates", "details"]),
    };
  }
  if (section === "certifications") {
    return {
      ...data,
      certifications: clearEntries(data.certifications, ["title", "issuer", "date", "details"]),
    };
  }
  return data;
}

export const DEFAULT_RESUME_STYLE: NormalizedResumeStyleSettings = {
  accent: "#000000",
  typography: "modern-sans",
  headingFont: "Plus Jakarta Sans",
  bodyFont: "Plus Jakarta Sans",
  textSize: 12,
  textSizeUnit: "pt",
  paperSize: "A4",
  orientation: "portrait",
  columns: "single",
  pageMargin: 20,
  sectionSpacing: 18,
  lineHeight: 1.45,
  keepSectionsTogether: true,
  paperStock: "cotton",
  fontWeight: "medium",
  sectionOrder: [...RESUME_SECTION_IDS],
  hiddenSections: [],
  customCss: "",
};

const RESUME_STYLE_LAYOUTS: Partial<Record<ResumeTypography, string>> = {
  minimal: `
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head {
  display: block;
  padding-top: 32px !important;
  padding-bottom: 14px !important;
  padding-left: 32px !important;
  padding-right: 32px !important;
  border: 0 !important;
  border-bottom: 1px solid #dce1e7 !important;
  text-align: left;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-id {
  text-align: left;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head h1 {
  font-size: 30px !important;
  font-weight: 600 !important;
  letter-spacing: 0;
  text-transform: none !important;
  color: #1f2933 !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-title {
  color: #1f2933 !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-role {
  margin-top: 5px !important;
  font-size: 11px !important;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--accent) !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head .r-contact {
  display: grid !important;
  grid-template-columns: repeat(2, max-content) !important;
  justify-content: flex-start !important;
  gap: 4px 6px !important;
  margin: 10px 0 0 !important;
  font-size: 11px !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-contact li {
  gap: 0;
  white-space: nowrap;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-contact li + li::before {
  margin: 0 6px;
  color: #8b95a1;
  content: "·";
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-contact li:nth-child(3)::before {
  content: none;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-contact svg {
  display: none !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head::after {
  display: none !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-body {
  padding-top: 8px !important;
  padding-left: 32px !important;
  padding-right: 32px !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec {
  display: block !important;
  grid-template-columns: minmax(0, 1fr) !important;
  column-gap: 0 !important;
  margin-top: 20px !important;
  padding-top: 0 !important;
  border-top: 0 !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec > :not(h2) {
  grid-column: auto !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec h2 {
  margin-bottom: 8px;
  padding: 0;
  border: 0;
  color: var(--accent) !important;
  font-size: 11px !important;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-skills {
  display: flex !important;
  flex-wrap: wrap;
  column-gap: 0;
  columns: unset !important;
  padding: 0;
  list-style: none;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-skills li {
  display: inline !important;
  margin: 0 !important;
  padding: 0 !important;
  list-style: none !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-skills li + li::before {
  color: #8b95a1;
  content: " / ";
  white-space: pre;
}
`,
  "editorial-pair": `
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head {
  display: block;
  padding-top: 36px !important;
  padding-bottom: 0 !important;
  padding-left: 32px !important;
  padding-right: 32px !important;
  border: 0 !important;
  text-align: center !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-id {
  text-align: center;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head h1 {
  font-size: 32px !important;
  font-weight: 500 !important;
  letter-spacing: -0.02em;
  text-transform: none !important;
  color: #1f2933 !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-title {
  color: #1f2933 !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-role {
  margin-top: 6px !important;
  font-size: 11px !important;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head .r-contact {
  justify-content: center !important;
  gap: 6px 16px !important;
  margin: 14px 0 0 !important;
  font-size: 11px !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head::after {
  display: block !important;
  height: 1px;
  margin-top: 18px;
  background: #dce1e7;
  content: "";
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-body {
  padding-top: 8px !important;
  padding-left: 32px !important;
  padding-right: 32px !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec {
  display: block !important;
  grid-template-columns: minmax(0, 1fr) !important;
  column-gap: 0 !important;
  margin-top: 20px !important;
  padding-top: 14px !important;
  border-top: 1px solid #e3e7ec !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec > :not(h2) {
  grid-column: auto !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec h2 {
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid #dce1e7;
  font-size: 11px !important;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
`,
  "modern-sans": `
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr);
  column-gap: 20px;
  align-items: start;
  padding-top: 30px !important;
  padding-bottom: 14px !important;
  padding-left: 32px !important;
  padding-right: 32px !important;
  border: 0 !important;
  border-bottom: 1px solid var(--accent) !important;
  text-align: left;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-id {
  grid-column: 1;
  grid-row: 1;
  text-align: left;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head h1 {
  font-size: 28px !important;
  font-weight: 700 !important;
  letter-spacing: -0.03em;
  text-transform: none !important;
  color: #1f2933 !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-title {
  color: #1f2933 !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-role {
  margin-top: 4px !important;
  font-size: 11px !important;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head .r-contact {
  grid-column: 2;
  grid-row: 1;
  justify-content: flex-end !important;
  gap: 6px 12px !important;
  margin: 0 !important;
  font-size: 11px !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head::after {
  display: none !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-body {
  padding-top: 4px !important;
  padding-left: 32px !important;
  padding-right: 32px !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec {
  display: block !important;
  grid-template-columns: minmax(0, 1fr) !important;
  column-gap: 0 !important;
  margin-top: 15px !important;
  padding-top: 10px !important;
  border-top: 1px solid #dbe3eb !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec > :not(h2) {
  grid-column: auto !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec h2 {
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid #dbe3eb;
  font-size: 11px !important;
  font-weight: 700 !important;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}
`,
};

const ACCENT_PATTERN = /^#[\da-f]{6}$/i;
const LEGACY_ACCENT_COLORS: Record<string, string> = {
  "#284c3e": "#1d2733",
  "#1e2935": "#1d2733",
  "#2c6a57": "#2f6652",
  "#2d5ea8": "#2b5b9e",
  "#995033": "#945134",
  "#85476d": "#884b6e",
  "#0f766e": "#2f6652",
  "#be123c": "#884b6e",
  "#7c3aed": "#2b5b9e",
  "#d97706": "#945134",
};

export function normalizeResumeStyle(value: unknown): NormalizedResumeStyleSettings {
  if (!value || typeof value !== "object") return DEFAULT_RESUME_STYLE;
  const style = value as Partial<ResumeStyleSettings>;
  const preset = RESUME_TYPOGRAPHY_PRESETS.find(({ id }) => id === style.typography);
  const legacy = LEGACY_RESUME_TYPOGRAPHIES.find(({ id }) => id === style.typography);
  const customFonts =
    isResumeFontName(style.headingFont ?? "") && isResumeFontName(style.bodyFont ?? "");
  const typography: ResumeTypography = preset
    ? preset.id
    : legacy
      ? legacy.id
      : style.typography === "custom" || customFonts
        ? "custom"
        : DEFAULT_RESUME_STYLE.typography;
  const fallbackFonts = preset ?? legacy ?? RESUME_TYPOGRAPHY_PRESETS[0];
  const migrateModernSans =
    preset?.id === "modern-sans" && style.headingFont === "Inter" && style.bodyFont === "Inter";
  const accent = typeof style.accent === "string" ? style.accent.toLowerCase() : "";
  const textSize =
    typeof style.textSize === "number" && Number.isFinite(style.textSize)
      ? style.textSizeUnit === "pt"
        ? Math.round(style.textSize)
        : Math.round(style.textSize * 0.75)
      : DEFAULT_RESUME_STYLE.textSize;
  const sectionOrder = Array.isArray(style.sectionOrder)
    ? [
        ...new Set(
          style.sectionOrder.filter((id): id is ResumeSectionId =>
            RESUME_SECTION_IDS.includes(id as ResumeSectionId),
          ),
        ),
        ...RESUME_SECTION_IDS.filter((id) => !style.sectionOrder?.includes(id)),
      ]
    : [...DEFAULT_RESUME_STYLE.sectionOrder];
  const hiddenSections = Array.isArray(style.hiddenSections)
    ? [
        ...new Set(
          style.hiddenSections.filter((id): id is ResumeSectionId =>
            RESUME_SECTION_IDS.includes(id as ResumeSectionId),
          ),
        ),
      ]
    : [];
  const bounded = (value: unknown, fallback: number, min: number, max: number) =>
    typeof value === "number" && Number.isFinite(value)
      ? Math.min(max, Math.max(min, value))
      : fallback;
  return {
    accent: ACCENT_PATTERN.test(accent)
      ? (LEGACY_ACCENT_COLORS[accent] ?? accent)
      : DEFAULT_RESUME_STYLE.accent,
    typography,
    headingFont: migrateModernSans
      ? "Plus Jakarta Sans"
      : isResumeFontName(style.headingFont ?? "")
        ? style.headingFont
        : fallbackFonts.headingFont,
    bodyFont: migrateModernSans
      ? "Plus Jakarta Sans"
      : isResumeFontName(style.bodyFont ?? "")
        ? style.bodyFont
        : fallbackFonts.bodyFont,
    textSize: Math.min(14, Math.max(10, textSize)),
    textSizeUnit: "pt",
    paperSize: style.paperSize === "Letter" ? "Letter" : "A4",
    orientation: style.orientation === "landscape" ? "landscape" : "portrait",
    columns: style.columns === "two" ? "two" : "single",
    pageMargin: bounded(style.pageMargin, DEFAULT_RESUME_STYLE.pageMargin, 10, 32),
    sectionSpacing: bounded(style.sectionSpacing, DEFAULT_RESUME_STYLE.sectionSpacing, 8, 32),
    lineHeight: bounded(style.lineHeight, DEFAULT_RESUME_STYLE.lineHeight, 1.2, 1.8),
    keepSectionsTogether:
      typeof style.keepSectionsTogether === "boolean"
        ? style.keepSectionsTogether
        : DEFAULT_RESUME_STYLE.keepSectionsTogether,
    paperStock:
      style.paperStock === "rag" || style.paperStock === "linen" || style.paperStock === "vellum"
        ? style.paperStock
        : "cotton",
    fontWeight:
      style.fontWeight === "regular" || style.fontWeight === "bold" ? style.fontWeight : "medium",
    sectionOrder,
    hiddenSections,
    customCss: typeof style.customCss === "string" ? style.customCss.slice(0, 20_000) : "",
  };
}

export function applyResumeStyle(css: string, value: ResumeStyleSettings): string {
  const style = normalizeResumeStyle(value);
  const bodyFont = resumeFontStack(style.bodyFont ?? "Inter");
  const headingFont = resumeFontStack(style.headingFont ?? "Inter");
  const headingWeight =
    style.fontWeight === "regular" ? 400 : style.fontWeight === "bold" ? 700 : 500;
  const paperDimensions =
    style.paperSize === "A4"
      ? style.orientation === "portrait"
        ? ["210mm", "297mm"]
        : ["297mm", "210mm"]
      : style.orientation === "portrait"
        ? ["215.9mm", "279.4mm"]
        : ["279.4mm", "215.9mm"];
  const paperColors = {
    cotton: "#fffefb",
    rag: "#fbf7ef",
    linen: "#f8f6ef",
    vellum: "#f4f7fb",
  } as const;
  const paperTextures = {
    cotton: "none",
    rag: "radial-gradient(#e8dfd0 0.55px, transparent 0.7px)",
    linen: "repeating-linear-gradient(0deg, #e8e5dc 0 1px, transparent 1px 4px)",
    vellum:
      "linear-gradient(#dce5ef 1px, transparent 1px), linear-gradient(90deg, #dce5ef 1px, transparent 1px)",
  } as const;
  const paperTextureSizes = {
    cotton: "auto",
    rag: "8px 8px",
    linen: "auto",
    vellum: "20px 20px",
  } as const;
  const sectionOrderCss = style.sectionOrder
    .map((id, index) => `.resume .r-sec[data-s="${id}"] { order: ${index + 1} !important; }`)
    .join("\n");
  const hiddenSectionCss = style.hiddenSections
    .map((id) => `.resume .r-sec[data-s="${id}"] { display: none !important; }`)
    .join("\n");
  const columnCss =
    style.columns === "two"
      ? ".resume .r-body { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 24px; }"
      : ".resume .r-body { display: flex !important; flex-direction: column !important; }";

  return `${css}
@page {
  size: ${style.paperSize} ${style.orientation};
  margin: 0;
}
:root {
  --accent: ${style.accent};
  --body-font: ${bodyFont};
  --heading-font: ${headingFont};
  --resume-text-size: ${style.textSize}pt;
  --resume-page-margin: ${style.pageMargin}mm;
  --resume-section-spacing: ${style.sectionSpacing}px;
  --resume-line-height: ${style.lineHeight};
}
.resume {
  width: ${paperDimensions[0]} !important;
  max-width: ${paperDimensions[0]} !important;
  min-height: ${paperDimensions[1]} !important;
  background-color: ${paperColors[style.paperStock]} !important;
  background-image: ${paperTextures[style.paperStock]} !important;
  background-size: ${paperTextureSizes[style.paperStock]} !important;
  font-family: var(--body-font) !important;
  font-size: var(--resume-text-size) !important;
  line-height: var(--resume-line-height) !important;
}
.resume .r-head,
.resume .r-body {
  padding-left: var(--resume-page-margin) !important;
  padding-right: var(--resume-page-margin) !important;
}
.resume .r-sec:not([data-s="contact"]) {
  margin-top: var(--resume-section-spacing) !important;
}
.resume .r-head h1,
.resume .r-sec h2 {
  font-weight: ${headingWeight} !important;
}
.resume .r-head h1,
.resume .r-role,
.resume .r-sec h2 {
  font-family: var(--heading-font) !important;
}
.resume .r-text,
.resume .r-sub,
.resume .r-bullets li,
.resume .r-list li,
.resume .r-skills li {
  font-size: var(--resume-text-size) !important;
}
.resume .r-title {
  font-size: calc(var(--resume-text-size) * 1.04) !important;
}
.resume .r-date {
  font-size: calc(var(--resume-text-size) * 0.9) !important;
}
.resume .r-head {
  border-color: var(--accent) !important;
}
.resume .r-sec h2 {
  color: var(--accent) !important;
}
.resume .r-head h1,
.resume .r-id h1,
.resume .r-title,
.resume a,
.resume a:visited {
  color: var(--accent) !important;
}
.resume .r-role {
  color: var(--accent) !important;
}
.resume--uiux .r-role {
  background-color: var(--accent) !important;
  color: #fff !important;
}
.resume .r-head .r-contact,
.resume .r-sec h2 {
  border-color: var(--accent) !important;
}
${columnCss}
${sectionOrderCss}
${hiddenSectionCss}
${RESUME_STYLE_LAYOUTS[style.typography] ?? ""}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head h1,
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-id h1,
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-title,
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec h2,
html body .resume--ats > header h1,
html body .resume--ats .r-sec h2 {
  color: var(--accent) !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head h1,
html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec h2 {
  font-weight: ${headingWeight} !important;
}
.resume .r-sec,
.resume .r-entry {
  break-inside: ${style.keepSectionsTogether ? "avoid-page" : "auto"};
}
.resume .r-head::after {
  background-color: var(--accent) !important;
}
.resume a:focus-visible {
  outline-color: var(--accent) !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux):not(.resume--executive) .r-text,
html body .resume:not(.resume--graphic):not(.resume--uiux):not(.resume--executive) .r-sub,
html body .resume:not(.resume--graphic):not(.resume--uiux):not(.resume--executive) .r-bullets li,
html body .resume:not(.resume--graphic):not(.resume--uiux):not(.resume--executive) .r-list li,
html body .resume:not(.resume--graphic):not(.resume--uiux):not(.resume--executive) .r-skills li {
  font-size: var(--resume-text-size) !important;
  line-height: var(--resume-line-height) !important;
}
html body .resume--executive .r-text,
html body .resume--executive .r-sub,
html body .resume--executive .r-bullets li,
html body .resume--executive .r-list li,
html body .resume--executive .r-skills li {
  line-height: var(--resume-line-height) !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux):not(.resume--executive) .r-title {
  font-size: calc(var(--resume-text-size) * 1.04) !important;
}
html body .resume:not(.resume--graphic):not(.resume--uiux):not(.resume--executive) .r-date {
  font-size: calc(var(--resume-text-size) * 0.9) !important;
}
${style.customCss}
`;
}
