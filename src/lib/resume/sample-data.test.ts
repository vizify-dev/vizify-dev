import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv-parser";
import { toCsv as serializeRows } from "@/lib/csv-serialize";
import {
  clearChangedResumeSampleFields,
  clearResumeSampleSection,
  parseResume,
  resumeSampleSections,
  toCsv,
} from "./form";
import { PROFESSION_PRESETS } from "./presets";
import {
  assertNoResumeSampleData,
  getResumeSampleSections,
  migrateLegacyResumeSampleCsv,
  parseResumeWithSampleStatus,
  resumeCsvForTemplateSwitch,
  sampleMarkedResumeCsv,
} from "./sample-data";
import { blueprintToCsv, getBlueprintById } from "./blueprints";

const sampleCsv = `section,title,subtitle,date,details
Name,Alex Morgan,Software Engineer,,
Contact,,,,alex.morgan@email.com
About Me,,,,"A bundled sample summary."
Work Experience,Engineer,Example Co,2022 - Present,"Shipped a sample feature.|Improved sample performance."
Technical Skills,,,,"TypeScript|React"
Projects,Sample project,Demo,React,Built a demo.
Education,B.S. Computer Science,Example University,2018 - 2022,
Certifications,AWS Developer,Amazon,2024,`;

const allSampleSections = [
  "about",
  "experience",
  "skills",
  "projects",
  "education",
  "certifications",
];

describe("resume sample-data provenance", () => {
  it("marks every section when opening a fresh browse template", () => {
    const blueprint = getBlueprintById("role-software-engineer");
    expect(blueprint).toBeDefined();
    const opened = sampleMarkedResumeCsv(blueprintToCsv(blueprint!));

    expect(resumeSampleSections(parseResume(opened))).toEqual(
      expect.arrayContaining(["about", "experience", "skills", "projects", "education"]),
    );
    expect(getResumeSampleSections(opened).length).toBeGreaterThan(0);
  });

  it("clears only the profile field that changed", () => {
    const sample = parseResume(sampleMarkedResumeCsv(sampleCsv));
    const edited = clearChangedResumeSampleFields(sample, {
      ...sample,
      profile: { ...sample.profile, name: "Jordan Lee" },
    });

    expect(edited.profile.sampleFields).not.toHaveProperty("name");
    expect(edited.profile.sampleFields).toHaveProperty("summary", true);
    expect(resumeSampleSections(edited)).toContain("about");
  });

  it("clears all provenance after every sample field is replaced", () => {
    const sample = parseResume(sampleMarkedResumeCsv(sampleCsv));
    const replacement = {
      ...sample,
      profile: {
        ...sample.profile,
        name: "Jordan Lee",
        title: "Product Designer",
        email: "jordan@example.com",
        summary: "A real summary.",
      },
      jobs: sample.jobs.map((job) => ({
        ...job,
        role: "Designer",
        company: "New Co",
        dates: "2024 - Present",
        achievements: ["Built a real feature."],
      })),
      skills: ["Research", "Design"],
      projects: sample.projects.map((project) => ({
        ...project,
        name: "Portfolio",
        subtitle: "Case study",
        meta: "Figma",
        description: "A real project.",
      })),
      education: sample.education.map((item) => ({
        ...item,
        degree: "BFA Design",
        institution: "New University",
        dates: "2020 - 2024",
      })),
      certifications: sample.certifications.map((item) => ({
        ...item,
        title: "Real certification",
        issuer: "New issuer",
        date: "2025",
      })),
    };
    const replaced = clearChangedResumeSampleFields(sample, replacement);

    expect(resumeSampleSections(replaced)).toEqual([]);
    expect(parseResume(toCsv(replaced)).sourceRows[0]).not.toContain("__vizify_sample_fields__");
  });

  it("clears a section without restoring deleted content after serialization and reload", () => {
    const sample = parseResume(sampleMarkedResumeCsv(sampleCsv));
    const cleared = clearResumeSampleSection(sample, "experience");
    const reloaded = parseResume(toCsv(cleared));

    expect(resumeSampleSections(reloaded)).not.toContain("experience");
    expect(reloaded.jobs[0]?.role).toBe("");
    expect(reloaded.skills).toEqual(sample.skills);
  });

  it("tracks and clears sample content in preserved resume rows", () => {
    const csv = sampleMarkedResumeCsv(`${sampleCsv}
Languages,,,,English|Spanish
References,Sample Contact,Example Co,,Phone: 555-0100`);
    const data = parseResume(csv);
    const cleared = clearResumeSampleSection(data, "Languages");
    const reloaded = parseResume(toCsv(cleared));

    expect(resumeSampleSections(data)).toContain("Languages");
    expect(resumeSampleSections(reloaded)).not.toContain("Languages");
    expect(reloaded.sourceRows.some((row) => row.includes("English|Spanish"))).toBe(false);
    expect(resumeSampleSections(reloaded)).toContain("References");
  });

  it("persists sample flags through CSV serialization and reload", () => {
    const persisted = toCsv(parseResume(sampleMarkedResumeCsv(sampleCsv)));
    const reloaded = parseResume(persisted);

    expect(resumeSampleSections(reloaded)).toEqual(expect.arrayContaining(allSampleSections));
  });

  it("preserves unchanged sample flags through a save-like parse and reconciliation", () => {
    const sample = parseResumeWithSampleStatus(sampleMarkedResumeCsv(sampleCsv));
    const saved = clearChangedResumeSampleFields(sample, parseResume(toCsv(sample)));

    expect(resumeSampleSections(saved)).toEqual(expect.arrayContaining(allSampleSections));
  });

  it("keeps real resume content when switching templates", () => {
    const realCsv = `section,title,subtitle,date,details
Name,Jordan Lee,Product Designer,,
Contact,,,,jordan@example.com`;
    const switched = resumeCsvForTemplateSwitch(realCsv, sampleCsv);

    expect(parseResume(switched).profile.name).toBe("Jordan Lee");
    expect(getResumeSampleSections(switched)).toEqual([]);

    const partiallyCustomized = parseResume(sampleMarkedResumeCsv(sampleCsv));
    const edited = clearChangedResumeSampleFields(partiallyCustomized, {
      ...partiallyCustomized,
      profile: { ...partiallyCustomized.profile, name: "Jordan Lee" },
    });
    const switchedWithSampleRemainder = resumeCsvForTemplateSwitch(toCsv(edited), sampleCsv);

    expect(parseResume(switchedWithSampleRemainder).profile.name).toBe("Jordan Lee");
    expect(getResumeSampleSections(switchedWithSampleRemainder)).toContain("Experience");

    const onlyRealOtherSection = `section,title,subtitle,date,details
Languages,,,,Korean`;
    expect(resumeCsvForTemplateSwitch(onlyRealOtherSection, sampleCsv)).toBe(onlyRealOtherSection);
  });

  it("blocks shared export paths while a sample section remains", () => {
    const csv = sampleMarkedResumeCsv(sampleCsv);

    expect(() => assertNoResumeSampleData(csv, "exporting")).toThrow(/About you/);
    expect(getResumeSampleSections(csv)).toEqual(
      expect.arrayContaining(["About you", "Experience"]),
    );
  });

  it("migrates an old exact bundled draft without relying on the sample name", () => {
    const rows = parseCsv(PROFESSION_PRESETS[0]!.csv);
    const markerIndex = rows[0]!.indexOf("__vizify_sample_fields__");
    const oldDraft = serializeRows(
      rows.map((row) => row.filter((_, index) => index !== markerIndex)),
    );

    expect(getResumeSampleSections(oldDraft)).toContain("About you");
    expect(getResumeSampleSections(migrateLegacyResumeSampleCsv(oldDraft))).toContain("Experience");

    const unrelated = parseResumeWithSampleStatus(`section,title,subtitle,date,details
Name,Jordan Lee,Alex Morgan,,`);
    expect(resumeSampleSections(unrelated)).toEqual([]);

    const importedOldDraft = clearChangedResumeSampleFields(
      parseResumeWithSampleStatus(`section,title,subtitle,date,details
Name,Jordan Lee,Designer,,`),
      parseResumeWithSampleStatus(oldDraft),
    );
    expect(resumeSampleSections(importedOldDraft)).toContain("about");
    expect(resumeSampleSections(importedOldDraft)).toContain("experience");
  });
});
