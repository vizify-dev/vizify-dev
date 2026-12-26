import { describe, expect, it } from "vitest";
import {
  applyResumeStyle,
  DEFAULT_RESUME_STYLE,
  normalizeResumeStyle,
  parseResume,
  replaceResumeText,
  ResumeCsvError,
  toCsv,
} from "./form";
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
      website: "",
      linkedin: "",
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

  it("preserves spaces in editable fields when requested", () => {
    const csv = `section,title,subtitle,date,details
Name,"Jordan ","Product Designer ",,
Contact,,,,"Portland, OR "
About Me,,,,"Summary "
Work Experience,"Manager ","Acme ","2020 ","Improved results | More "
Technical Skills,,,,"Data analysis |Writing "
Projects,"Project ",,,"Built it "
Education,"BSc ","University ","2022 ","Honors "`;
    const editable = parseResume(csv, { preserveWhitespace: true });

    expect(editable.profile).toMatchObject({
      name: "Jordan ",
      title: "Product Designer ",
      location: "Portland, OR ",
      summary: "Summary ",
    });
    expect(editable.jobs[0]).toMatchObject({
      role: "Manager ",
      company: "Acme ",
      dates: "2020 ",
      achievements: ["Improved results ", " More "],
    });
    expect(editable.skills).toEqual(["Data analysis ", "Writing "]);
    expect(editable.projects[0]).toMatchObject({
      name: "Project ",
      subtitle: "",
      description: "Built it ",
      meta: "",
    });
    expect(editable.education[0]).toMatchObject({
      degree: "BSc ",
      institution: "University ",
      dates: "2022 ",
      details: "Honors ",
    });
    expect(parseResume(csv).profile.name).toBe("Jordan");
  });

  it("does not mistake an empty contact row for a location", () => {
    const resume = parseResume(`section,title,subtitle,date,details
Contact,,,,
Contact,,,,"Portland, OR"`);

    expect(resume.profile.location).toBe("Portland, OR");
  });

  it("round-trips project fields and certifications without education entries", () => {
    const resume = parseResume(`section,title,subtitle,date,details
Projects,Portfolio,Case study,React and TypeScript,Built an accessible case study site.
Certifications,AWS Developer,Amazon,2024,Associate`);
    const project = resume.projects[0];

    expect(project).toMatchObject({
      name: "Portfolio",
      subtitle: "Case study",
      meta: "React and TypeScript",
      description: "Built an accessible case study site.",
    });

    const roundTrip = parseResume(
      toCsv({
        ...resume,
        projects: [
          {
            ...project,
            name: "Portfolio refresh",
            subtitle: "A new case study",
            description: "Built a more accessible site.",
            meta: "React, TypeScript",
          },
        ],
        certifications: resume.certifications.map((certification) => ({
          ...certification,
          title: "AWS Certified Developer",
        })),
      }),
    );

    expect(roundTrip.projects[0]).toMatchObject({
      name: "Portfolio refresh",
      subtitle: "A new case study",
      meta: "React, TypeScript",
      description: "Built a more accessible site.",
    });
    expect(roundTrip.certifications[0]?.title).toBe("AWS Certified Developer");
  });

  it("reads legacy starter projects that packed subtitle, description, and metadata together", () => {
    const resume = parseResume(`section,title,subtitle,date,details
Projects,Devflow,,,"open-source developer workspace · Built a collaborative dashboard with real-time updates and keyboard-first navigation. · 1,200+ GitHub stars · React, Node.js, WebSockets"`);

    expect(resume.projects[0]).toMatchObject({
      name: "Devflow",
      subtitle: "open-source developer workspace",
      description:
        "Built a collaborative dashboard with real-time updates and keyboard-first navigation.",
      meta: "1,200+ GitHub stars · React, Node.js, WebSockets",
    });
  });

  it("maps and round-trips portfolio and LinkedIn contact URLs", () => {
    const resume = parseResume(`section,title,subtitle,date,details
Contact,,,,github.com/jordan
Contact,,,,https://www.linkedin.com/in/jordan`);

    expect(resume.profile.website).toBe("github.com/jordan");
    expect(resume.profile.linkedin).toBe("https://www.linkedin.com/in/jordan");

    const updated = parseResume(
      toCsv({
        ...resume,
        profile: {
          ...resume.profile,
          website: "github.com/new",
          linkedin: "linkedin.com/in/new",
        },
      }),
    );

    expect(updated.profile.website).toBe("github.com/new");
    expect(updated.profile.linkedin).toBe("linkedin.com/in/new");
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

  it("round-trips editable certifications and removes deleted entries", () => {
    const data = parseResume(
      `${CSV}Certifications,AWS Certified Developer,Amazon,2024,Associate\n`,
    );
    const originalCertification = data.certifications.find(
      ({ title }) => title === "AWS Certified Developer",
    );
    expect(originalCertification).toBeDefined();
    const output = toCsv({
      ...data,
      certifications: [
        { ...originalCertification!, title: "AWS Certified Cloud Practitioner" },
        {
          id: "certification:new",
          sourceIndex: null,
          section: "Certifications",
          title: "Azure Fundamentals",
          issuer: "Microsoft",
          date: "2025",
          details: "",
        },
      ],
    });

    expect(
      parseResume(output).certifications.map(({ title, issuer, date }) => [title, issuer, date]),
    ).toEqual([
      ["AWS Certified Cloud Practitioner", "Amazon", "2024"],
      ["Azure Fundamentals", "Microsoft", "2025"],
    ]);
    expect(parseResume(toCsv({ ...data, certifications: [] })).certifications).toEqual([]);
  });

  it("finds and replaces text across editable resume fields without changing metadata", () => {
    const resume = parseResume(CSV);
    const { data: replaced, count } = replaceResumeText(resume, "designer", "strategist");

    expect(count).toBe(2);
    expect(replaced.profile.title).toBe("Product strategist");
    expect(replaced.jobs[0].role).toBe("Senior strategist");
    expect(replaced.jobs[0].id).toBe(resume.jobs[0].id);
    expect(replaced.sourceRows).toEqual(resume.sourceRows);
    expect(replaceResumeText(resume, "", "anything")).toEqual({ data: resume, count: 0 });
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

  it("normalizes legacy style sizes without rewriting custom accent colors", () => {
    const style = normalizeResumeStyle({
      accent: "#2563eb",
      typography: "classic",
      textSize: 16,
    });

    expect(style).toMatchObject({ accent: "#2563eb", typography: "classic", textSize: 12 });
    expect(applyResumeStyle(".resume { color: black; }", style)).toContain(
      "--resume-text-size: 12pt",
    );
  });

  it("uses black as the default resume accent", () => {
    expect(DEFAULT_RESUME_STYLE.accent).toBe("#000000");
    expect(applyResumeStyle(".resume {}", DEFAULT_RESUME_STYLE)).toContain("--accent: #000000;");
  });

  it("migrates saved Design Studio accents to the reference palette", () => {
    expect(normalizeResumeStyle({ accent: "#2c6a57" }).accent).toBe("#2f6652");
    expect(normalizeResumeStyle({ accent: "#284c3e" }).accent).toBe("#1d2733");
  });

  it("upgrades the default modern-sans pairing to Plus Jakarta Sans", () => {
    expect(
      normalizeResumeStyle({
        typography: "modern-sans",
        headingFont: "Inter",
        bodyFont: "Inter",
      }),
    ).toMatchObject({
      typography: "modern-sans",
      headingFont: "Plus Jakarta Sans",
      bodyFont: "Plus Jakarta Sans",
    });
  });

  it("applies validated page layout, section ordering, visibility, and custom CSS", () => {
    const style = normalizeResumeStyle({
      paperSize: "Letter",
      orientation: "landscape",
      columns: "two",
      pageMargin: 100,
      lineHeight: 0.5,
      sectionOrder: ["skills", "invalid"],
      hiddenSections: ["experience", "invalid"],
      customCss: ".resume h2 { color: red; }",
    });
    const css = applyResumeStyle(".resume {}", style);

    expect(style).toMatchObject({
      paperSize: "Letter",
      orientation: "landscape",
      columns: "two",
      pageMargin: 32,
      lineHeight: 1.2,
      hiddenSections: ["experience"],
    });
    expect(style.sectionOrder).toContain("skills");
    expect(style.sectionOrder).not.toContain("invalid");
    expect(css).toContain("@page {\n  size: Letter landscape;");
    expect(css).toContain("max-width: 279.4mm !important;");
    expect(css).toContain(
      ".resume .r-body { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr));",
    );
    expect(css).toContain('.resume .r-sec[data-s="skills"] { order: 1 !important; }');
    expect(css).toContain('.resume .r-sec[data-s="experience"] { display: none !important; }');
    expect(css).toContain("line-height: var(--resume-line-height) !important;");
    expect(css).toContain(".resume h2 { color: red; }");
    expect(css).toContain("background-color: #fffefb !important;");
  });

  it("uses a flex container for single-column section ordering", () => {
    const css = applyResumeStyle(".resume {}", DEFAULT_RESUME_STYLE);

    expect(css).toContain(
      ".resume .r-body { display: flex !important; flex-direction: column !important; }",
    );
  });

  it("uses a slightly larger default body size in the live preview", () => {
    const css = applyResumeStyle(".resume {}", DEFAULT_RESUME_STYLE);

    expect(DEFAULT_RESUME_STYLE.textSize).toBe(12);
    expect(css).toContain("--resume-text-size: 12pt;");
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

  it("applies the selected accent to headings, links, and emphasized text", () => {
    const css = applyResumeStyle(".resume {}", {
      accent: "#123456",
      typography: "editorial",
      textSize: 11,
      textSizeUnit: "pt",
    });

    expect(css).toContain("--accent: #123456;");
    expect(css).toContain(".resume .r-sec h2");
    expect(css).toContain(".resume .r-title");
    expect(css).toContain(".resume a:visited");
    expect(css).toContain("border-color: var(--accent) !important;");
  });

  it("keeps the name and section headings on the selected accent after preset styles", () => {
    const css = applyResumeStyle(".resume {}", {
      ...DEFAULT_RESUME_STYLE,
      accent: "#123456",
      typography: "minimal",
    });
    const accentHeadingRule = [
      "html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head h1,",
      "html body .resume:not(.resume--graphic):not(.resume--uiux) .r-id h1,",
      "html body .resume:not(.resume--graphic):not(.resume--uiux) .r-title,",
      "html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec h2,",
      "html body .resume--ats > header h1,",
      "html body .resume--ats .r-sec h2 {",
      "  color: var(--accent) !important;",
      "}",
    ].join("\n");

    expect(css).toContain("--accent: #123456;");
    expect(css.lastIndexOf(accentHeadingRule)).toBeGreaterThan(
      css.indexOf("color: #1f2933 !important;"),
    );
  });

  it("applies selected heading and body fonts while preserving legacy styles", () => {
    const academic = normalizeResumeStyle({ typography: "academic" });
    const academicCss = applyResumeStyle(".resume {}", academic);
    const legacy = normalizeResumeStyle({ typography: "editorial" });
    const legacyCss = applyResumeStyle(".resume {}", legacy);

    expect(academicCss).toContain('--heading-font: "Source Serif 4", serif;');
    expect(academicCss).toContain('--body-font: "Source Sans 3", sans-serif;');
    expect(legacyCss).toContain('--heading-font: "Georgia", "Times New Roman", serif;');
    expect(legacyCss).toContain('--body-font: "Helvetica Neue", Arial, sans-serif;');
  });

  it("applies the distinct Minimal, Editorial, and Modern resume layouts", () => {
    const minimalCss = applyResumeStyle(".resume {}", {
      ...DEFAULT_RESUME_STYLE,
      typography: "minimal",
    });
    const editorialCss = applyResumeStyle(".resume {}", {
      ...DEFAULT_RESUME_STYLE,
      typography: "editorial-pair",
    });
    const modernCss = applyResumeStyle(".resume {}", {
      ...DEFAULT_RESUME_STYLE,
      typography: "modern-sans",
    });

    expect(minimalCss).toContain(
      "html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head {\n  display: block;",
    );
    expect(minimalCss).toContain("text-align: left");
    expect(minimalCss).toContain("display: block !important");
    expect(minimalCss).toContain("padding-left: 32px !important");
    expect(minimalCss).toContain("grid-template-columns: repeat(2, max-content) !important;");
    expect(minimalCss).toContain("justify-content: flex-start !important");
    expect(minimalCss).toContain('content: " / ";');
    expect(minimalCss).toContain("color: var(--accent) !important;");
    expect(editorialCss).toContain("text-align: center !important");
    expect(editorialCss).toContain("justify-content: center !important");
    expect(modernCss).toContain("border-bottom: 1px solid var(--accent) !important");
    expect(modernCss).toContain("border-top: 1px solid #dbe3eb");
    expect(modernCss).toContain("border-bottom: 1px solid #dbe3eb");
  });

  it("applies the selected font weight after Minimal, Editorial, and Modern preset rules", () => {
    const typographyPresets = ["minimal", "editorial-pair", "modern-sans"] as const;
    const fontWeights = [
      { fontWeight: "regular", value: 400 },
      { fontWeight: "medium", value: 500 },
      { fontWeight: "bold", value: 700 },
    ] as const;
    const headingWeightRule =
      "html body .resume:not(.resume--graphic):not(.resume--uiux) .r-head h1,\n" +
      "html body .resume:not(.resume--graphic):not(.resume--uiux) .r-sec h2";

    for (const typography of typographyPresets) {
      for (const { fontWeight, value } of fontWeights) {
        const css = applyResumeStyle(".resume {}", {
          ...DEFAULT_RESUME_STYLE,
          typography,
          fontWeight,
        });
        const overrideIndex = css.lastIndexOf(
          `${headingWeightRule} {\n  font-weight: ${value} !important;\n}`,
        );

        expect(overrideIndex).toBeGreaterThan(css.indexOf("font-weight: 700 !important;"));
      }
    }
  });

  it("uses the Draft Vellum swatch color and graph-paper texture in the resume preview", () => {
    const css = applyResumeStyle(".resume {}", {
      ...DEFAULT_RESUME_STYLE,
      paperStock: "vellum",
    });

    expect(css).toContain("background-color: #f4f7fb !important;");
    expect(css).toContain(
      "background-image: linear-gradient(#dce5ef 1px, transparent 1px), linear-gradient(90deg, #dce5ef 1px, transparent 1px) !important;",
    );
    expect(css).toContain("background-size: 20px 20px !important;");
  });

  it("provides complete editable starters for each profession", () => {
    expect(PROFESSION_PRESETS).toHaveLength(5);
    for (const preset of PROFESSION_PRESETS) {
      const resume = parseResume(preset.csv);
      expect(resume.profile.title.toLowerCase()).toBe(preset.title.toLowerCase());
      expect(resume.jobs.length).toBeGreaterThan(0);
      expect(resume.skills.length).toBeGreaterThan(0);
      expect(preset.accentColor).toMatch(/^#[\da-f]{6}$/i);
      expect(preset.recommendedOrder).toContain("profile");
    }
  });

  it("offers the requested profession choices", () => {
    expect(PROFESSION_PRESETS.map(({ label }) => label)).toEqual([
      "Software Engineer",
      "Data Analyst",
      "Product Manager",
      "Growth Marketer",
      "Campus & Early Career",
    ]);
  });

  it("keeps the supplied starter profile details in the editor CSV", () => {
    const engineer = PROFESSION_PRESETS.find((preset) => preset.id === "engineer");
    expect(engineer).toBeDefined();
    if (!engineer) throw new Error("Software Engineer starter is missing.");
    const resume = parseResume(engineer.csv);

    expect(resume.profile.name).toBe("Alex Morgan");
    expect(resume.jobs).toHaveLength(2);
    expect(resume.projects[0]).toMatchObject({
      subtitle: "open-source developer workspace",
      description:
        "Built a collaborative dashboard with real-time updates and keyboard-first navigation.",
      meta: "1,200+ GitHub stars · React, Node.js, WebSockets",
    });
    expect(engineer.csv).toContain("github.com/alexmorgan");
    expect(engineer.csv).toContain("AWS Certified Developer");
  });
});
