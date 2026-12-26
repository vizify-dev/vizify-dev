import { describe, expect, it } from "vitest";
import { analyzeResumeAts } from "./ats-observer";

describe("ATS observer analysis", () => {
  it("finds role keywords and resume signals without claiming a guaranteed parser result", () => {
    const report = analyzeResumeAts({
      resumeText:
        "Jordan Rivera Software Engineer jordan@example.com +1 415 555 0134 Summary Experience Skills Education 2023 Present Built React and TypeScript services, reduced latency by 32%.",
      jobDescription:
        "Software engineer with React, TypeScript, and PostgreSQL experience. Build accessible APIs.",
      sectionHeadings: ["Summary", "Work Experience", "Skills", "Education"],
      hasEmail: true,
      hasPhone: true,
      hasTwoColumns: false,
    });

    expect(report.matchedKeywords).toEqual(expect.arrayContaining(["react", "typescript"]));
    expect(report.missingKeywords).toEqual(expect.arrayContaining(["postgresql"]));
    expect(report.metricCount).toBeGreaterThan(0);
    expect(report.detectedSections).toEqual(["Summary", "Experience", "Skills", "Education"]);
    expect(report.score).toBeGreaterThan(0);
  });

  it("flags weak phrasing and multi-column layouts as review signals", () => {
    const report = analyzeResumeAts({
      resumeText: "Alex Morgan worked on support duties and helped with weekly reports.",
      jobDescription: "",
      sectionHeadings: [],
      hasEmail: false,
      hasPhone: false,
      hasTwoColumns: true,
    });

    expect(report.weakPhrases).toEqual(["worked on", "helped with"]);
    expect(report.subScores.parserSafety).toBe(30);
    expect(report.ready).toBe(false);
  });

  it("returns an empty, zero-signal report for an empty resume", () => {
    const report = analyzeResumeAts({
      resumeText: "",
      jobDescription: "React, Python, and SQL",
      sectionHeadings: [],
      hasEmail: false,
      hasPhone: false,
      hasTwoColumns: false,
    });

    expect(report.score).toBe(0);
    expect(report.wordCount).toBe(0);
    expect(report.metricCount).toBe(0);
    expect(report.matchedKeywords).toEqual([]);
    expect(report.missingKeywords).toEqual(expect.arrayContaining(["react", "python", "sql"]));
  });

  it("matches complete terms so Java does not match JavaScript", () => {
    const report = analyzeResumeAts({
      resumeText: "JavaScript developer",
      jobDescription: "Java required",
      sectionHeadings: [],
      hasEmail: false,
      hasPhone: false,
      hasTwoColumns: false,
    });

    expect(report.matchedKeywords).not.toContain("java");
    expect(report.missingKeywords).toContain("java");
  });
});
