import { describe, expect, it, vi } from "vitest";
import { parseCsv } from "../csv-parser";
import {
  DEFAULT_RESUME_CSV,
  isResumeSample,
  LEGACY_DEFAULT_RESUME_CSV,
  RESUME_THEME_DEFS,
} from "./resume";
import { SAMPLE_PHOTO_SRC, SAMPLE_SIDEBAR, SAMPLE_UIUX } from "./resume-samples";
import { loadResumeThemes } from "./themes/load";
import { readWideResumeRows } from "./wide-format";

vi.mock("./templates.html", () => ({
  default: `
    <template data-template="name"><!-- VALUE --></template>
    <template data-template="role"><!-- VALUE --></template>
    <template data-template="header"><!-- PHOTO --><!-- IDENTITY --><!-- CONTACTS --><!-- DECORATIONS --></template>
    <template data-template="identity"><!-- NAME --><!-- ROLE --></template>
    <template data-template="article-default"><!-- HEADER --><!-- CONTACT_SECTION --><!-- BODY --></template>
    <template data-template="contact-list"><!-- ITEMS --></template>
    <template data-template="contact-item"><!-- ICON --><!-- VALUE --></template>
    <template data-template="contact-section"><!-- NAME --><!-- ITEMS --></template>
    <template data-template="icon-mail">mail:</template>
    <template data-template="icon-phone">phone:</template>
    <template data-template="icon-pin">pin:</template>
    <template data-template="icon-web">web:</template>
    <template data-template="document"><!doctype html><html><head><style id="resume-styles"><!-- RESUME_CSS --></style></head><body data-layout="<!-- LAYOUT -->"><div id="resume-content"><!-- RESUME --></div><!-- PREVIEW_SCRIPT --></body></html></template>
    <template data-template="section"><!-- KIND --><!-- NAME --><!-- BODY --></template>
    <template data-template="paragraph"><!-- VALUE --></template>
  `,
}));

import { buildResumeDocument, buildResumePreviewDocument, resumeToHtml } from "./index";

describe("resume themes", () => {
  it("starts with the Software Engineer profession template", () => {
    const rows = parseCsv(DEFAULT_RESUME_CSV);

    expect(rows.find(([section]) => section === "Name")).toEqual([
      "Name",
      "Alex Morgan",
      "SOFTWARE ENGINEER",
      "",
      "",
    ]);
    expect(
      rows.some(
        ([section, role, company]) =>
          section.toLowerCase().includes("experience") &&
          role === "Software Engineer" &&
          company === "Linear",
      ),
    ).toBe(true);
    expect(isResumeSample(DEFAULT_RESUME_CSV)).toBe(true);
  });

  it("recognizes the previous default sample so existing drafts can still switch themes", () => {
    expect(LEGACY_DEFAULT_RESUME_CSV).not.toBe(DEFAULT_RESUME_CSV);
    expect(isResumeSample(LEGACY_DEFAULT_RESUME_CSV)).toBe(true);
  });

  it("creates a stable preview document that accepts parent updates", () => {
    const document = buildResumePreviewDocument(".resume { color: red; }", "uiux");

    expect(document).toContain('id="resume-content"');
    expect(document).toContain('id="resume-styles"');
    expect(document).toContain('data-layout="uiux"');
    expect(document).toContain('window.addEventListener("message"');
    expect(document).toContain('event.data.type !== "vizify:resume-preview"');
    expect(document).toContain('typeof event.data.css === "string"');
    expect(document).toContain("prefers-reduced-motion: no-preference");
    expect(document).toContain('type: "vizify:resume-preview-height"');
    expect(document).toContain("ResizeObserver(reportHeight)");
    expect(document).toContain('content.querySelector(".resume")');
    expect(document).toContain(
      "var paddingTop = parseFloat(window.getComputedStyle(document.body).paddingTop) || 0;",
    );
    expect(document).toContain("bottom - paddingTop");
    expect(document).toContain("documentOverflow - paddingTop - paddingBottom");
    expect(document).toContain("document.documentElement.scrollHeight");
    expect(document).toContain("document.documentElement.clientHeight");
    expect(document).toContain(".resume { color: red; }");
  });

  it("keeps the normal resume document free of preview scripts", () => {
    const document = buildResumeDocument("section,title,subtitle,date,details\n", ".resume {}");

    expect(document).not.toContain("<script>");
  });

  it("loads styles for every resume theme", () => {
    expect(loadResumeThemes()).toHaveLength(RESUME_THEME_DEFS.length);
  });
});

describe("resume sample photos", () => {
  it("includes the bundled photo in the sidebar and legacy sample data", () => {
    for (const sample of [SAMPLE_SIDEBAR, SAMPLE_UIUX]) {
      expect(parseCsv(sample).find(([section]) => section === "Photo")).toEqual([
        "Photo",
        "",
        "",
        "",
        SAMPLE_PHOTO_SRC,
      ]);
    }
  });
});

describe("resume CSV headers", () => {
  it("renders a CSV with the standard header", () => {
    const html = resumeToHtml("section,title,subtitle,date,details\nName,Ada Lovelace,Engineer,,");

    expect(html).toContain("Ada Lovelace");
  });

  it("adds a header to a section-based CSV with no header row", () => {
    const csv = `Name,Grace Hopper,Computer Scientist,,
About Me,,,,Pioneer of computer programming`;

    const html = resumeToHtml(csv);

    expect(html).toContain("Grace Hopper");
    expect(html).toContain("Pioneer of computer programming");
  });

  it("accepts Type as an alias for the section header", () => {
    const csv = `Type,Title,Subtitle,Date,Details
Name,Ada Lovelace,Engineer,,
About,,,,Mathematician and writer`;

    const html = resumeToHtml(csv);

    expect(html).toContain("Ada Lovelace");
    expect(html).toContain("Mathematician and writer");
  });

  it("renders a partial email draft as a contact", () => {
    const html = resumeToHtml(`section,title,subtitle,date,details
Email,,,,jordan@
Contact,,,,"Portland, OR"`);

    expect(html).toContain("mail:jordan@");
    expect(html).toContain("pin:Portland, OR");
  });

  it("keeps wide-format CSVs with a Full Name header working", () => {
    const html = resumeToHtml("Full Name,Professional Title\nAnanya Das,UX Designer");

    expect(html).toContain("Ananya Das");
    expect(html).toContain("UX Designer");
  });
});

describe("wide-format resume CSV", () => {
  it("maps the resume fields shown in uploaded CSVs", () => {
    const csv = `Full Name,Email,Phone,Location,Professional Title,Summary,Skills,Education,Degree,Institution,Graduation Year,Company,Job Title,Start Date,End Date,Responsibilities,Projects,Certifications,Portfolio URL
Ananya Das,ananya@example.com,+91-9000012345,"Kolkata, India",UX / Product Designer,"Designer focused on user research and inclusive design.","Figma; FigJam; UX Research",Bachelor of Design,Communication Design,National Institute of Design,2022,R&D Studio,Product Designer,2022-06,Present,"Designed a ""quick-start"" flow; reduced onboarding time.",Portfolio Website,Accessibility Certificate,ananya.example.com`;

    const rows = readWideResumeRows(parseCsv(csv));

    expect(rows).not.toBeNull();
    expect(rows).toContainEqual({
      section: "Name",
      title: "Ananya Das",
      subtitle: "UX / Product Designer",
      date: "",
      details: "",
    });
    expect(rows).toContainEqual({
      section: "Education",
      title: "Bachelor of Design - Communication Design",
      subtitle: "National Institute of Design",
      date: "2022",
      details: "",
    });
    expect(rows).toContainEqual({
      section: "Work Experience",
      title: "Product Designer",
      subtitle: "R&D Studio",
      date: "2022-06 - Present",
      details: 'Designed a "quick-start" flow; reduced onboarding time.',
    });
    expect(rows?.find((row) => row.section === "Skills")?.details).toBe("Figma|FigJam|UX Research");
    expect(rows).toContainEqual({
      section: "Certifications",
      title: "",
      subtitle: "",
      date: "",
      details: "Accessibility Certificate",
    });
  });

  it("does not treat unrelated CSV headers as a resume", () => {
    expect(readWideResumeRows(parseCsv("Name,Email\nAnanya,ananya@example.com"))).toBeNull();
  });
});
