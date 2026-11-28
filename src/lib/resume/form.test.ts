import { describe, expect, it } from "vitest";
import { applyResumeStyle, parseResume, toCsv } from "./form";
import { PROFESSION_PRESETS } from "./presets";

const CSV = `section,title,subtitle,date,details
Name,Ada Lovelace,Engineer,,
Contact,,,,ada@example.com
About Me,,,,"Builds thoughtful software."
Work Experience,Engineer,Analytical Engines,1843,Keep this row.
`;

describe("resume profile CSV adapter", () => {
  it("edits profile fields while preserving unrelated rows", () => {
    const data = parseResume(CSV);
    const output = toCsv({
      ...data,
      profile: { ...data.profile, name: "Ada Byron" },
    });

    expect(parseResume(output).profile.name).toBe("Ada Byron");
    expect(output).toContain("Work Experience,Engineer,Analytical Engines,1843,Keep this row.");
  });

  it("quotes commas, quotes, and newlines in edited fields", () => {
    const data = parseResume(CSV);
    const output = toCsv({
      ...data,
      profile: { ...data.profile, summary: 'First line,\nthen "quoted" text.' },
    });

    expect(parseResume(output).profile.summary).toBe('First line,\nthen "quoted" text.');
  });

  it("adds, edits, and removes experience rows without changing other sections", () => {
    const data = parseResume(CSV);
    const edited = {
      ...data,
      jobs: [
        { ...data.jobs[0], role: "Senior Engineer", achievements: ["Built a new engine."] },
        {
          id: "job:new",
          sourceIndex: null,
          section: "Work Experience",
          role: "Inventor",
          company: "Difference Engine",
          dates: "1842",
          achievements: ["Designed a prototype."],
        },
      ],
    };
    const output = toCsv(edited);

    expect(parseResume(output).jobs.map((job) => job.role)).toEqual([
      "Senior Engineer",
      "Inventor",
    ]);
    expect(output).toContain("About Me,,,,Builds thoughtful software.");
    expect(parseResume(toCsv({ ...edited, jobs: [] })).jobs).toEqual([]);
  });

  it("round-trips skills, projects, and education edits", () => {
    const data = parseResume(
      `${CSV}Technical Skills,,,,TypeScript|React
Project,Resume builder,,,Built a resume tool.
Education,Computer Science,University,2020,Graduated
`,
    );
    const edited = {
      ...data,
      skills: [...data.skills, "Accessibility"],
      projects: [{ ...data.projects[0], description: "Built and shipped a resume tool." }],
      education: [{ ...data.education[0], institution: "Example University" }],
    };

    const output = toCsv(edited);
    const restored = parseResume(output);

    expect(restored.skills).toEqual(["TypeScript", "React", "Accessibility"]);
    expect(restored.projects[0].description).toBe("Built and shipped a resume tool.");
    expect(restored.education[0].institution).toBe("Example University");
  });

  it("rejects CSV without the resume renderer columns", () => {
    expect(() => parseResume("section,title,details\nName,Ada,Engineer")).toThrow(
      /must include/i,
    );
  });

  it("adds simple typography and accent overrides without replacing custom CSS", () => {
    const customCss = ".resume { color: rebeccapurple; }";
    const result = applyResumeStyle(customCss, {
      accent: "#0f766e",
      typography: "classic",
      textSize: 16,
    });

    expect(result).toContain(customCss);
    expect(result).toContain("--accent: #0f766e");
    expect(result).toContain("--resume-text-size: 16px");
  });

  it("provides complete editable starter resumes for each profession", () => {
    expect(PROFESSION_PRESETS.map((preset) => preset.label)).toEqual([
      "Engineer",
      "Analyst",
      "Product",
      "Marketer",
      "Fresher",
    ]);
    for (const preset of PROFESSION_PRESETS) {
      const resume = parseResume(preset.csv);
      expect(resume.profile.title).toBe(preset.title);
      expect(resume.jobs).toHaveLength(1);
      expect(resume.skills.length).toBeGreaterThan(0);
    }
  });
});
