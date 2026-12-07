import { describe, expect, it } from "vitest";
import { applyResumeStyle, normalizeResumeStyle, parseResume, ResumeCsvError, toCsv } from "./form";
import { PROFESSION_PRESETS } from "./presets";

const CSV = `section,title,subtitle,date,details
Name,Jordan Lee,Product Designer,,
Contact,,,,jordan@example.com
Contact,,,,"+1 555 010 2040"
Contact,,,,"Portland, OR"
About Me,,,,"Designs accessible products with measurable impact."
Professional Experience,Senior Designer,Acme,2021 - Present,"Improved onboarding by 20%."
Technical Skills,,,,Research|Prototyping
Projects,Portfolio,,,"Built a case study site."
Education,BFA Design,State University,2017 - 2021,Honors
Awards,Design Award,Community,,Regional finalist
`;

describe("resume form CSV model", () => {
  it("maps supported resume sections into editable profile and entry data", () => {
    const resume = parseResume(CSV);

    expect(resume.profile).toEqual({
      name: "Jordan Lee",
      title: "Product Designer",
      email: "jordan@example.com",
      phone: "+1 555 010 2040",
      location: "Portland, OR",
      summary: "Designs accessible products with measurable impact.",
    });
    expect(resume.jobs[0]).toMatchObject({
      role: "Senior Designer",
      company: "Acme",
      dates: "2021 - Present",
      achievements: ["Improved onboarding by 20%."],
    });
    expect(resume.skills).toEqual(["Research", "Prototyping"]);
    expect(resume.projects[0].name).toBe("Portfolio");
    expect(resume.education[0].institution).toBe("State University");
  });

  it("keeps a partially typed phone number in the phone field", () => {
    const resume = parseResume(`section,title,subtitle,date,details
Contact,,,,+1 55`);

    expect(resume.profile.phone).toBe("+1 55");
    expect(resume.profile.location).toBe("");
  });

  it("does not mistake an empty contact row for a location", () => {
    const resume = parseResume(`section,title,subtitle,date,details
Contact,,,,
Contact,,,,"Portland, OR"`);

    expect(resume.profile.location).toBe("Portland, OR");
  });

  it("keeps an email draft associated with email before the at sign is typed", () => {
    const resume = parseResume(CSV);
    const draft = { ...resume, profile: { ...resume.profile, email: "jordan" } };
    const output = toCsv(draft);
    const updated = parseResume(output);

    expect(updated.profile.email).toBe("jordan");
    expect(updated.profile.location).toBe("Portland, OR");
    expect(updated.sourceRows.some((row) => row[0] === "Email" && row[4] === "jordan")).toBe(true);
  });

  it("round-trips edits and new entries while preserving unrelated CSV rows", () => {
    const resume = parseResume(CSV);
    const output = toCsv({
      ...resume,
      profile: { ...resume.profile, name: "Jordan O'Lee" },
      jobs: [
        ...resume.jobs,
        {
          id: "job:new",
          sourceIndex: null,
          section: "Work Experience",
          role: "Consultant",
          company: "Independent",
          dates: "2020",
          achievements: ['Designed a "fast" prototype'],
        },
      ],
      skills: [...resume.skills, "Accessibility"],
    });
    const roundTrip = parseResume(output);

    expect(roundTrip.profile.name).toBe("Jordan O'Lee");
    expect(roundTrip.jobs).toHaveLength(2);
    expect(roundTrip.jobs[1].achievements).toEqual(['Designed a "fast" prototype']);
    expect(roundTrip.skills).toEqual(["Research", "Prototyping", "Accessibility"]);
    expect(output).toContain("Awards,Design Award,Community,,Regional finalist");
  });

  it("removes deleted entries from the serialized resume", () => {
    const resume = parseResume(CSV);
    const output = toCsv({ ...resume, jobs: [] });

    expect(parseResume(output).jobs).toEqual([]);
  });

  it("rejects CSV that does not contain a section column", () => {
    const parseInvalidCsv = () => parseResume("Skill,Level\nReact,Advanced");

    expect(parseInvalidCsv).toThrow(ResumeCsvError);
    expect(parseInvalidCsv).toThrow('needs a "section" column');
  });

  it("accepts a CSV with only some of the optional columns", () => {
    const data = parseResume("section,title\nName,Jordan Lee");

    expect(data.profile.name).toBe("Jordan Lee");
  });

  it("normalizes legacy style sizes and applies the selected type scale", () => {
    const style = normalizeResumeStyle({
      accent: "#2563eb",
      typography: "classic",
      textSize: 16,
    });

    expect(style).toMatchObject({ accent: "#6d87a8", typography: "classic", textSize: 12 });
    expect(applyResumeStyle(".resume { color: black; }", style)).toContain(
      "--resume-text-size: 12pt",
    );
  });

  it("overrides high-specificity theme font sizes with the selected text size", () => {
    const themeRule =
      "html body .resume:not(.resume--graphic):not(.resume--uiux):not(.resume--executive) .r-text";
    const css = applyResumeStyle(`${themeRule} { font-size: 14px !important; }`, {
      accent: "#284c3e",
      typography: "editorial",
      textSize: 14,
      textSizeUnit: "pt",
    });

    expect(css.lastIndexOf(themeRule)).toBeGreaterThan(css.indexOf(themeRule));
    expect(css).toContain("font-size: var(--resume-text-size) !important;");
  });

  it("provides complete editable starters for each profession", () => {
    expect(PROFESSION_PRESETS).toHaveLength(5);
    for (const preset of PROFESSION_PRESETS) {
      const resume = parseResume(preset.csv);
      expect(resume.profile.title).toBe(preset.title);
      expect(resume.jobs).toHaveLength(1);
      expect(resume.skills.length).toBeGreaterThan(0);
    }
  });

  it("offers the requested profession choices", () => {
    expect(PROFESSION_PRESETS.map(({ label }) => label)).toEqual([
      "Software Engineer",
      "Data Analyst",
      "Business Analyst",
      "Product Manager",
      "UI/UX Designer",
    ]);
  });
});
