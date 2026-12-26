import { describe, expect, it } from "vitest";
import { replaceOriginalPdfTextInCsv } from "./original-pdf-edit";

describe("replaceOriginalPdfTextInCsv", () => {
  it("updates matching structured resume text", () => {
    const csv =
      "section,title,subtitle,date,details\nName,Alex Morgan,Software Engineer,,\nAbout Me,,,,Alex Morgan builds products.";
    expect(replaceOriginalPdfTextInCsv(csv, "Alex Morgan", "Alex Morgan", "Jordan Lee")).toContain(
      "Jordan Lee",
    );
  });

  it("uses the previous direct edit when a PDF text span is edited again", () => {
    const csv = "section,title,subtitle,date,details\nName,Jordan Lee,Software Engineer,,";
    expect(replaceOriginalPdfTextInCsv(csv, "Alex Morgan", "Jordan Lee", "Sam Rivera")).toContain(
      "Sam Rivera",
    );
  });

  it("matches a project title within a combined PDF span", () => {
    const csv = "section,title,subtitle,date,details\nProjects,Wallora,AI Wall Paint Visualizer,,";
    expect(
      replaceOriginalPdfTextInCsv(
        csv,
        "Wallora – AI Wall Paint Visualizer",
        "Wallora – AI Wall Paint Visualizer",
        "WALLORA TEST EDIT",
      ),
    ).toContain("WALLORA TEST EDIT");
  });

  it("matches a degree before an institution separator", () => {
    const csv =
      "section,title,subtitle,date,details\nEducation,B.Tech in Internet of Things (IoT),MITS Gwalior,,";
    expect(
      replaceOriginalPdfTextInCsv(
        csv,
        "B.Tech in Internet of Things (IoT) | MITS, Gwalior",
        "B.Tech in Internet of Things (IoT) | MITS, Gwalior",
        "B.TECH TEST EDIT",
      ),
    ).toContain("B.TECH TEST EDIT");
  });

  it("prefers the technical skills row for a repeated language name", () => {
    const csv =
      "section,title,subtitle,date,details\nAbout Me,,,,Uses Python and TypeScript daily.\nSkills,,,,Python|TypeScript|JavaScript|C++|SQL";
    expect(
      replaceOriginalPdfTextInCsv(
        csv,
        "Python, TypeScript, JavaScript, C++, SQL",
        "Python, TypeScript, JavaScript, C++, SQL",
        "PYTHON TEST EDIT",
      ),
    ).not.toContain("Uses PYTHON TEST EDIT");
  });

  it("replaces an exact summary paragraph without changing the section heading", () => {
    const csv =
      "section,title,subtitle,date,details\nSummary,,,,Full-Stack Software Developer with 1+ year of industry experience.";
    expect(
      replaceOriginalPdfTextInCsv(
        csv,
        "Full-Stack Software Developer with 1+ year",
        "Full-Stack Software Developer with 1+ year",
        "PROFESSIONAL SUMMARY TEST",
      ),
    ).toContain("PROFESSIONAL SUMMARY TEST");
  });

  it("returns unchanged CSV when no matching structured text exists", () => {
    const csv = "section,title,subtitle,date,details\nName,Alex Morgan,,,";
    expect(replaceOriginalPdfTextInCsv(csv, "Unavailable", "Unavailable", "Changed")).toBe(csv);
  });
});
