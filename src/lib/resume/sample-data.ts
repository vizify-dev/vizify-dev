import {
  hasResumeSampleMarker,
  markResumeSampleCsv,
  parseResume,
  resumeSampleSections,
  toCsv,
  type ResumeData,
} from "./form";
import { PROFESSION_PRESETS } from "./presets";
import { LEGACY_DEFAULT_RESUME_CSV, RESUME_THEME_DEFS } from "./resume";
import { LEGACY_SAMPLE_UIUX } from "./resume-samples";

const sectionNames: Record<string, string> = {
  about: "About you",
  experience: "Experience",
  skills: "Skills",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
};

function isUnmodeledSection(section: string): boolean {
  return !(
    /^(name|contact|email|website|portfolio|github|linkedin)$/i.test(section) ||
    /about|summary|profile|objective|experience|employment|work|skill|project|award|certif|honou?r|education|academic/i.test(
      section,
    )
  );
}

export class ResumeSampleDataBlockedError extends Error {
  constructor(
    readonly sections: string[],
    readonly action: string,
  ) {
    super(`Clear sample data in ${sections.join(", ")} before ${action}.`);
    this.name = "ResumeSampleDataBlockedError";
  }
}

function loadBundledSamples(): ResumeData[] {
  const csvSamples = [
    ...PROFESSION_PRESETS.map((preset) => preset.csv),
    ...RESUME_THEME_DEFS.flatMap((theme) => (theme.sample ? [theme.sample] : [])),
    LEGACY_DEFAULT_RESUME_CSV,
    LEGACY_SAMPLE_UIUX,
  ];
  return csvSamples.flatMap((csv) => {
    try {
      return [parseResume(csv)];
    } catch {
      return [];
    }
  });
}
const BUNDLED_SAMPLES = loadBundledSamples();

function markMatchingSampleContent(data: ResumeData): ResumeData {
  const samples = BUNDLED_SAMPLES;
  const profile = { ...data.profile, sampleFields: { ...data.profile.sampleFields } };
  for (const field of [
    "name",
    "title",
    "email",
    "phone",
    "location",
    "website",
    "linkedin",
    "summary",
  ] as const) {
    if (
      data.profile[field] &&
      samples.some((sample) => sample.profile[field] === data.profile[field])
    ) {
      profile.sampleFields[field] = true;
    }
  }

  const markEntryFields = <
    T extends { sampleFields?: Record<string, boolean | string[]> },
    K extends keyof T,
  >(
    entries: T[],
    getSamples: (sample: ResumeData) => T[],
    fields: K[],
    listFields: K[] = [],
  ) =>
    entries.map((entry) => {
      const sampleEntries = samples.flatMap(getSamples);
      const sampleFields = { ...entry.sampleFields };
      const matchingEntries = sampleEntries.filter(
        (sampleEntry) =>
          fields.filter((field) => {
            if (listFields.includes(field)) {
              const currentValues = (entry[field] as string[]) ?? [];
              const sampleValues = (sampleEntry[field] as string[]) ?? [];
              return currentValues.some((value) => sampleValues.includes(value));
            }
            return Boolean(entry[field]) && sampleEntry[field] === entry[field];
          }).length >= 2,
      );
      for (const field of fields) {
        if (listFields.includes(field)) {
          const currentValues = (entry[field] as string[]) ?? [];
          const matching = currentValues.filter((value) =>
            matchingEntries.some((sample) => ((sample[field] as string[]) ?? []).includes(value)),
          );
          if (matching.length) sampleFields[String(field)] = matching;
        } else if (
          entry[field] &&
          matchingEntries.some((sample) => sample[field] === entry[field])
        ) {
          sampleFields[String(field)] = true;
        }
      }
      return { ...entry, sampleFields };
    });

  const skillsMatch =
    data.skills.length > 0 &&
    samples.some(
      (sample) =>
        sample.skills.length === data.skills.length &&
        sample.skills.every((skill, index) => skill === data.skills[index]),
    );
  const otherSampleRows = data.sourceRows.slice(1).flatMap((row, offset) => {
    const section = row[data.columns.section] ?? "";
    if (!isUnmodeledSection(section)) return [];
    const sampleRows = samples.flatMap((sample) =>
      sample.sourceRows.filter((sampleRow) => sampleRow[data.columns.section] === section),
    );
    const matchingRows = sampleRows.filter(
      (sampleRow) =>
        row.filter((value, column) => value && sampleRow[column] === value).length >= 2,
    );
    const sampleFields = Object.fromEntries(
      row.flatMap((value, column) =>
        value && matchingRows.some((sampleRow) => sampleRow[column] === value)
          ? [[String(column), true]]
          : [],
      ),
    ) as Record<string, true>;
    return Object.keys(sampleFields).length
      ? [{ sourceIndex: offset + 1, section, sampleFields }]
      : [];
  });

  return {
    ...data,
    profile,
    sampleSkills: data.sampleSkills || skillsMatch,
    jobs: markEntryFields(
      data.jobs,
      (sample) => sample.jobs,
      ["role", "company", "dates", "achievements"],
      ["achievements"],
    ),
    projects: markEntryFields(data.projects, (sample) => sample.projects, [
      "name",
      "subtitle",
      "description",
      "meta",
    ]),
    education: markEntryFields(data.education, (sample) => sample.education, [
      "degree",
      "institution",
      "dates",
      "details",
    ]),
    certifications: markEntryFields(data.certifications, (sample) => sample.certifications, [
      "title",
      "issuer",
      "date",
      "details",
    ]),
    otherSampleRows,
  };
}

export function parseResumeWithSampleStatus(csv: string): ResumeData {
  const data = parseResume(csv);
  if (hasResumeSampleMarker(csv)) return data;
  return markMatchingSampleContent(data);
}

export function migrateLegacyResumeSampleCsv(csv: string): string {
  const data = parseResumeWithSampleStatus(csv);
  return resumeSampleSections(data).length ? toCsv(data) : csv;
}

export function sampleMarkedResumeCsv(csv: string): string {
  return markResumeSampleCsv(csv);
}

export function hasResumeSampleContent(csv: string): boolean {
  return resumeSampleSections(parseResumeWithSampleStatus(csv)).length > 0;
}

export function hasRealResumeData(csv: string): boolean {
  if (!csv.trim()) return false;
  const data = parseResumeWithSampleStatus(csv);
  const hasRealEntryData = (
    entry: { sampleFields?: Record<string, boolean | string[]> },
    fields: Array<{ name: string; value: unknown }>,
  ) =>
    fields.some(({ name, value }) => {
      const sampleValue = entry.sampleFields?.[name];
      if (Array.isArray(value)) {
        return value.some(
          (item) =>
            typeof item === "string" &&
            item.trim() &&
            (!Array.isArray(sampleValue) || !sampleValue.includes(item)),
        );
      }
      return typeof value === "string" && value.trim() && sampleValue !== true;
    });

  return Boolean(
    (Object.entries(data.profile) as [keyof typeof data.profile, unknown][]).some(
      ([field, value]) =>
        field !== "sampleFields" &&
        typeof value === "string" &&
        value.trim() &&
        data.profile.sampleFields?.[
          field as keyof NonNullable<typeof data.profile.sampleFields>
        ] !== true,
    ) ||
    (data.skills.length > 0 && !data.sampleSkills) ||
    data.jobs.some((entry) =>
      hasRealEntryData(entry, [
        { name: "role", value: entry.role },
        { name: "company", value: entry.company },
        { name: "dates", value: entry.dates },
        { name: "achievements", value: entry.achievements },
      ]),
    ) ||
    data.projects.some((entry) =>
      hasRealEntryData(entry, [
        { name: "name", value: entry.name },
        { name: "subtitle", value: entry.subtitle },
        { name: "description", value: entry.description },
        { name: "meta", value: entry.meta },
      ]),
    ) ||
    data.education.some((entry) =>
      hasRealEntryData(entry, [
        { name: "degree", value: entry.degree },
        { name: "institution", value: entry.institution },
        { name: "dates", value: entry.dates },
        { name: "details", value: entry.details },
      ]),
    ) ||
    data.certifications.some((entry) =>
      hasRealEntryData(entry, [
        { name: "title", value: entry.title },
        { name: "issuer", value: entry.issuer },
        { name: "date", value: entry.date },
        { name: "details", value: entry.details },
      ]),
    ) ||
    data.sourceRows.slice(1).some((row, offset) => {
      if (!isUnmodeledSection(row[data.columns.section] ?? "")) return false;
      const sampleRow = data.otherSampleRows.find((entry) => entry.sourceIndex === offset + 1);
      return row.some((value, column) => value.trim() && !sampleRow?.sampleFields[String(column)]);
    }),
  );
}

export function resumeCsvForTemplateSwitch(currentCsv: string, templateCsv: string): string {
  return hasRealResumeData(currentCsv) ? currentCsv : sampleMarkedResumeCsv(templateCsv);
}

export function getResumeSampleSections(csv: string): string[] {
  if (!csv.trim()) return [];
  return resumeSampleSections(parseResumeWithSampleStatus(csv)).map(
    (section) => sectionNames[section] ?? section,
  );
}

export function assertNoResumeSampleData(csv: string, action: string): void {
  const sections = getResumeSampleSections(csv);
  if (sections.length) throw new ResumeSampleDataBlockedError(sections, action);
}

export function getResumeSampleSectionDetails(csv: string): Array<{ id: string; label: string }> {
  if (!csv.trim()) return [];
  const data = parseResumeWithSampleStatus(csv);
  return resumeSampleSections(data).map((id) => {
    const otherRow = data.otherSampleRows.find((entry) => entry.section === id);
    return { id, label: sectionNames[id] ?? otherRow?.section ?? id };
  });
}
