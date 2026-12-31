import { describe, expect, it, vi } from "vitest";
import { parseCsv } from "../csv-parser";
import {
  DEFAULT_RESUME_CSV,
  isResumeSample,
  LEGACY_DEFAULT_RESUME_CSV,
  RESUME_THEME_DEFS,
} from "./resume";
import { applyResumeStyle, DEFAULT_RESUME_STYLE } from "./form";
import { SAMPLE_PHOTO_SRC, SAMPLE_SIDEBAR, SAMPLE_UIUX } from "./resume-samples";
import { loadResumeThemes } from "./themes/load";
import { readWideResumeRows } from "./wide-format";

vi.mock("./templates.html", () => ({
  default: `
    <template data-template="name"><!-- VALUE --></template>
    <template data-template="role"><!-- VALUE --></template>
    <template data-template="header"><header<!-- BLOCK_ATTRS -->><!-- PHOTO --><!-- IDENTITY --><!-- CONTACTS --><!-- DECORATIONS --></header></template>
    <template data-template="photo"><img class="r-photo" src="<!-- SRC -->" alt=""></template>
    <template data-template="identity"><!-- NAME --><!-- ROLE --></template>
    <template data-template="article-default"><article class="resume"><!-- HEADER --><div class="r-body"><!-- CONTACT_SECTION --><!-- BODY --></div></article></template>
    <template data-template="article-executive"><article class="resume resume--executive"><!-- HEADER --><div class="r-body"><!-- BODY --></div></article></template>
    <template data-template="contact-list"><ul class="r-contact"<!-- BLOCK_ATTRS -->><!-- ITEMS --></ul></template>
    <template data-template="contact-item"><!-- ICON --><!-- VALUE --></template>
    <template data-template="contact-section"><section<!-- BLOCK_ATTRS -->><!-- NAME --><!-- ITEMS --></section></template>
    <template data-template="entry"><div class="r-entry"<!-- BLOCK_ATTRS -->><!-- TITLE --><!-- DATE --><!-- SUBTITLE --><!-- BULLETS --></div></template>
    <template data-template="title"><strong><!-- VALUE --></strong></template>
    <template data-template="date"><span><!-- VALUE --></span></template>
    <template data-template="subtitle"><div><!-- VALUE --></div></template>
    <template data-template="bullets"><ul class="r-bullets"><!-- ITEMS --></ul></template>
    <template data-template="bullet"><li><!-- VALUE --></li></template>
    <template data-template="skills"><ul class="r-skills"<!-- BLOCK_ATTRS -->><!-- ITEMS --></ul></template>
    <template data-template="skill"><li><!-- VALUE --></li></template>
    <template data-template="graphic-skill"><li><!-- NAME --><!-- SCORE --></li></template>
    <template data-template="languages"><ul class="r-langs"<!-- BLOCK_ATTRS -->><!-- ITEMS --></ul></template>
    <template data-template="language"><li><!-- NAME --><!-- SCORE --><!-- LABEL --></li></template>
    <template data-template="list"><ul class="r-list"<!-- BLOCK_ATTRS -->><!-- ITEMS --></ul></template>
    <template data-template="rich"><strong><!-- LABEL --></strong><!-- VALUE --></template>
    <template data-template="icon-mail">mail:</template>
    <template data-template="icon-phone">phone:</template>
    <template data-template="icon-pin">pin:</template>
    <template data-template="icon-web">web:</template>
    <template data-template="document"><!doctype html><html><head><style id="resume-styles"><!-- RESUME_CSS --></style></head><body data-layout="<!-- LAYOUT -->"><div id="resume-content"><!-- RESUME --></div><!-- PREVIEW_SCRIPT --></body></html></template>
    <template data-template="section"><section<!-- SECTION_ATTRS -->><h2<!-- HEADING_ATTRS -->><!-- NAME --></h2><!-- BODY --></section></template>
    <template data-template="paragraph"><p class="r-text"<!-- BLOCK_ATTRS -->><!-- VALUE --></p></template>
  `,
}));

import {
  buildResumeDocument,
  buildResumePreviewDocument,
  buildResumeThumbnailDocument,
  resumeToHtml,
} from "./index";

describe("resume themes", () => {
  it("embeds the selected theme, layout, and photo for CSV and guided documents", () => {
    const csv = `section,title,subtitle,date,details\nName,Ada Lovelace,Engineer,,\nSkills,,,,TypeScript|Python`;
    const photo = "https://example.com/resume-photo.jpg";
    const guidedSkillsCss = `\n.resume .r-skills { display: flex !important; flex-wrap: wrap !important; }`;

    for (const theme of loadResumeThemes()) {
      const layout = theme.ats ? "ats" : theme.id === "resume-boardroom" ? "executive" : undefined;
      const formCss = applyResumeStyle(theme.css, DEFAULT_RESUME_STYLE);
      const documents = [
        buildResumeDocument(csv, theme.css, photo, layout),
        buildResumeDocument(csv, `${formCss}${guidedSkillsCss}`, photo, layout),
      ];

      for (const html of documents) {
        expect(html).toContain(`data-layout="${layout ?? ""}"`);
        expect(html).toContain(theme.ats ? 'class="resume resume--ats"' : 'class="resume');
        expect(html).toContain(theme.ats ? theme.css.slice(0, 80) : ".resume");
        if (!theme.ats) expect(html).toContain(`src="${photo}"`);
      }

      expect(documents[1]).toContain(guidedSkillsCss.trim());
    }
  });

  it("starts with the Software Engineer profession template", () => {
    const rows = parseCsv(DEFAULT_RESUME_CSV);

    expect(rows.find(([section]) => section === "Name")?.slice(0, 5)).toEqual([
      "Name",
      "Alex Morgan",
      "SOFTWARE ENGINEER",
      "",
      "",
    ]);
    expect(rows[0]).toContain("__vizify_sample_fields__");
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

    expect(document).not.toContain('href="https://fonts.googleapis.com/');
    expect(document).toContain('fontLink.href = "https://fonts.googleapis.com/');
    expect(document).toContain('id="resume-content"');
    expect(document).toContain('id="resume-styles"');
    expect(document).toContain('data-layout="uiux"');
    expect(document).toContain('window.addEventListener("message"');
    expect(document).toContain('event.data.type !== "vizify:resume-preview"');
    expect(document).toContain('type: "vizify:resume-preview-ready"');
    expect(document).toContain('typeof event.data.css === "string"');
    expect(document).toContain("#resume-content .resume .r-bullets");
    expect(document).toContain("overflow-wrap: anywhere !important");
    expect(document).toContain("event.data.fitToWidth === true");
    expect(document).toContain("fitResumeToWidth(pageFit)");
    expect(document).toContain("(settings.pageWidth * 0.985) / contentWidth");
    expect(document).toContain("settings.fitToPage === true");
    expect(document).toContain("(settings.pageHeight * 0.985) / contentHeight");
    expect(document).toContain("prefers-reduced-motion: no-preference");
    expect(document).toContain('type: "vizify:resume-preview-height"');
    expect(document).not.toContain("vizify-inline-editor");
    expect(document).toContain("vizify:resume-inline-edit");
    expect(document).toContain('content.addEventListener("click"');
    expect(document).toContain('content.addEventListener("dblclick"');
    expect(document).toContain("beginInlineEdit(lastClickedField, event)");
    expect(document).toContain("caretRangeAtPoint");
    expect(document).toContain("event.shiftKey");
    expect(document).toContain("data-vizify-selection");
    expect(document).toContain('editTarget.contentEditable = "true"');
    expect(document).toContain('editTarget.style.display = "block"');
    expect(document).toContain("original.target.style.display = original.display");
    expect(document).toContain("vizify-block-editing");
    expect(document).toContain(".vizify-block-editing{background:#fff}");
    expect(document).toContain("replacementValuesForFields");
    expect(document).not.toContain("without replacing its structure");
    expect(document).toContain("updates: updates");
    expect(document).toContain('document.addEventListener("pointerdown"');
    expect(document).toContain('requestBlockCommand("copy")');
    expect(document).toContain('requestBlockCommand("paste")');
    expect(document).toContain('requestBlockCommand("duplicate")');
    expect(document).toContain('requestBlockCommand("delete")');
    expect(document).toContain('requestBlockCommand(event.shiftKey ? "redo" : "undo")');
    expect(document).toContain('type: "vizify:resume-block-command"');
    expect(document).toContain("selectedBlockIds = allBlockIds()");
    expect(document).toContain('if (command && key === "l")');
    expect(document).toContain('lockBadge.textContent = "🔒"');
    expect(document).toContain("ResizeObserver(reportHeight)");
    expect(document).toContain("page ? Math.ceil(page.scrollHeight) : 0");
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

  it("renders a full resume document with height reporting for scaled thumbnails", () => {
    const document = buildResumeThumbnailDocument(
      "section,title,subtitle,date,details\nName,Avery Patel,Research Student,,\n",
      ".resume {\r\n  color: red;\r\n}",
      "ats",
    );

    expect(document).toContain("Avery Patel");
    expect(document).toContain("Research Student");
    expect(document).toContain('type: "vizify:resume-thumbnail-height"');
    expect(document).toContain('data-layout="ats"');
    expect(document).not.toContain("\r");
  });

  it("loads styles for every resume theme", () => {
    expect(loadResumeThemes()).toHaveLength(RESUME_THEME_DEFS.length);
    expect(RESUME_THEME_DEFS.filter((theme) => theme.ats)).toHaveLength(17);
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
  it("renders a blank resume page for a header-only blank canvas", () => {
    const html = resumeToHtml("section,title,subtitle,date,details\n");

    expect(html).toContain('<article class="resume">');
  });

  it("shows editable name and role placeholders on a blank resume canvas", () => {
    const blankCsv = "section,title,subtitle,date,details\nName,,,,";
    const standardHtml = resumeToHtml(blankCsv, "", undefined, "", true);
    const atsHtml = resumeToHtml(blankCsv, "", "ats", "", true);

    for (const html of [standardHtml, atsHtml]) {
      expect(html).toContain("YOUR NAME");
      expect(html).toContain("ROLE TITLE");
      expect(html).toContain('data-vizify-edit="title"');
      expect(html).toContain('data-vizify-edit="subtitle"');
      expect(html).not.toContain("Software Engineer");
    }
  });

  describe("ATS resume layout", () => {
    it("renders escaped, single-column semantic content without the photo or unsupported sections", () => {
      const csv = `section,title,subtitle,date,details
  Name,Ada Lovelace,Software Engineer,,
  Photo,,,,https://example.com/photo.jpg
  Contact,,,,ada@example.com | +1 415 555 0134
  Summary,,,,"Builds safe systems <without markup>."
  Experience,Engineer,Analytical Engines,Mar 2024 – Present,"Improved throughput by 20%.|Reduced review time by 3 hours."
  Education,B.S. Mathematics,London College,2024,
  Skills,,,,TypeScript|Python
  References,Grace Hopper,Engineering,,`;
      const html = resumeToHtml(csv, "https://example.com/override.jpg", "ats");

      expect(html).toContain("<header><h1>Ada Lovelace</h1>");
      expect(html).toContain('<p class="ats-contact">ada@example.com · +1 415 555 0134</p>');
      expect(html).toContain("<h2>Summary</h2><p>Builds safe systems &lt;without markup&gt;.</p>");
      expect(html).toContain(
        "<h3>Engineer — Analytical Engines<time>Mar 2024 – Present</time></h3>",
      );
      expect(html).toContain("<h2>Experience</h2>");
      expect(html).toContain("<h2>Education</h2>");
      expect(html).not.toContain("example.com/photo.jpg");
      expect(html).not.toContain("References");
      expect(html).not.toContain("<img");
      expect(html).not.toContain("<svg");
      expect(html).not.toContain("<table");
    });

    it("uses print-safe styles without external fonts", () => {
      const html = buildResumeDocument(
        "section,title,subtitle,date,details\nName,Ada Lovelace,Engineer,,",
        "@page { size: A4 portrait; margin: 12mm; }",
        "https://example.com/photo.jpg",
        "ats",
      );

      expect(html).toContain("@page { size: A4 portrait; margin: 12mm; }");
      expect(html).toContain('data-layout="ats"');
      expect(html).not.toContain("fonts.googleapis.com");
      expect(html).not.toContain("<img");
    });

    it("applies section visibility styles to ATS sections", () => {
      const csv = `section,title,subtitle,date,details
Name,Ada Lovelace,Engineer,,
Summary,,,,Builds reliable systems.
Experience,Engineer,Analytical Engines,2024,Shipped improvements.
Skills,,,,TypeScript|Python`;
      const style: typeof DEFAULT_RESUME_STYLE = {
        ...DEFAULT_RESUME_STYLE,
        hiddenSections: ["experience"],
      };
      const css = applyResumeStyle("", style);
      const html = buildResumeDocument(csv, css, "", "ats");

      expect(html).toContain('.resume .r-sec[data-s="experience"] { display: none !important; }');
      expect(html).toContain(
        '<section class="r-sec" data-s="experience" data-ats-section="Experience">',
      );
      expect(html).toContain('<main class="r-body">');
    });

    it("omits hidden sections from live HTML in standard and ATS layouts", () => {
      const csv = `section,title,subtitle,date,details
Name,Ada Lovelace,Engineer,,
Summary,,,,Builds reliable systems.
Experience,Engineer,Analytical Engines,2024,Shipped improvements.
Skills,,,,TypeScript|Python`;
      const hiddenSections = ["experience"];
      const standardHtml = resumeToHtml(csv, "", undefined, "", true, hiddenSections);
      const atsHtml = resumeToHtml(csv, "", "ats", "", true, hiddenSections);

      expect(standardHtml).not.toContain("Analytical Engines");
      expect(standardHtml).toContain("TypeScript");
      expect(atsHtml).not.toContain("Analytical Engines");
      expect(atsHtml).toContain("TypeScript");
    });
  });

  it("renders a CSV with the standard header", () => {
    const html = resumeToHtml("section,title,subtitle,date,details\nName,Ada Lovelace,Engineer,,");

    expect(html).toContain("Ada Lovelace");
  });

  it("groups resume content into logical blocks only in editor previews", () => {
    const csv = `section,title,subtitle,date,details
Name,Ada Lovelace,Engineer,,
Contact,,,,ada@example.com|London
Summary,,,,Builds safe systems
Summary,,,,Solves difficult problems
Skills,,,,TypeScript|React
Work Experience,Acme,Engineer,2024-Present,Shipped a feature|Improved reliability`;

    const preview = resumeToHtml(csv, "", undefined, "", true);
    const staticHtml = resumeToHtml(csv);

    expect(preview).toContain('data-vizify-block-id="header" data-vizify-block-type="header"');
    expect(preview).toContain('data-vizify-block-id="section-0-heading"');
    expect(preview).toContain('data-vizify-block-id="section-0-body"');
    expect(preview).toContain('data-vizify-block-type="summary-body"');
    expect(preview).toContain('data-vizify-edit-container="section-0-body"');
    expect(preview.match(/data-vizify-block-id="section-0-body"/g)).toHaveLength(2);
    expect(preview).toContain('data-vizify-block-type="skills-body"');
    expect(preview).toContain('data-vizify-block-id="section-2-entry-6"');
    expect(preview).toContain('data-vizify-block-type="experience-entry"');
    expect(preview).toContain(
      'data-vizify-edit="details" data-vizify-row="6" data-vizify-item="0"',
    );
    expect(staticHtml).not.toContain("data-vizify-edit");
    expect(preview).not.toContain("vizify-inline-editor");
    expect(staticHtml).not.toContain("data-vizify-block-id");
    const entry = preview.match(
      /<div class="r-entry" data-vizify-block-id="section-2-entry-6"[^>]*>[\s\S]*?<ul class="r-bullets">[\s\S]*?<\/ul><\/div>/,
    )?.[0];
    expect(entry).toContain("Shipped a feature");
    expect(entry).toContain("Improved reliability");

    const atsPreview = resumeToHtml(csv, "", "ats", "", true);
    expect(atsPreview).toContain(
      '<article class="ats-entry" data-vizify-block-id="section-2-entry-6"',
    );
    expect(atsPreview).toContain(">Shipped a feature</span></li>");
    expect(atsPreview).toContain(">Improved reliability</span></li>");
  });

  it("renders contact details once in the default layout", () => {
    const html = resumeToHtml(`section,title,subtitle,date,details
Name,Ada Lovelace,Engineer,,
Contact,,,,ada@example.com`);

    expect(html.match(/ada@example\.com/g)).toHaveLength(1);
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
