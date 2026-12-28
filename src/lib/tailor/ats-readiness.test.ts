import { describe, expect, it } from "vitest";
import {
  checkAtsReadiness,
  estimateA4PageCount,
  formatA4PageEstimate,
  identifyMustHaveSkills,
  summarizeAtsReadiness,
} from "./ats-readiness";

const csv = `section,title,subtitle,date,details
Name,Jordan Lee,Frontend Engineer,,
Contact,,,,jordan@example.com
Contact,,,,+1 555 010 2040
Summary,,,,"Frontend engineer focused on accessible React applications and reliable delivery."
Experience,Frontend Engineer,Northstar,2022 - Present,"Built React features for customer workflows."
Skills,,,,"React|TypeScript"
Education,B.S. Computer Science,State University,2018 - 2022,`;

describe("ATS readiness checks", () => {
  it("returns checks with explicit statuses and marks unverified PDF checks pending", () => {
    const report = checkAtsReadiness({
      csv,
      css: "body { grid-template-columns: 1fr; }",
      documentHtml: "<main><h1>Jordan Lee</h1></main>",
      requiredSkills: ["React"],
      mustHaveSkills: ["React"],
    });

    expect(report.checks).toHaveLength(10);
    expect(report.checks.find((check) => check.id === "must-have-keywords")?.status).toBe("pass");
    expect(report.passed).toBe(report.checks.filter((check) => check.status === "pass").length);
    expect(report.checked).toBe(
      report.checks.filter((check) => ["pass", "fail"].includes(check.status)).length,
    );
    expect(
      report.checks
        .filter(
          (check) =>
            check.id === "selectable-text" ||
            check.id === "reading-order" ||
            check.id === "contact-details" ||
            check.id === "page-count",
        )
        .every((check) => check.status === "pending"),
    ).toBe(true);
    expect(report.checks.find((check) => check.id === "page-count")?.category).toBe("pdf");
  });

  it("checks extracted text and the actual page count when exported PDF metrics are supplied", () => {
    const report = checkAtsReadiness({
      csv,
      css: "",
      documentHtml: "<main><h1>Jordan Lee</h1></main>",
      requiredSkills: ["React"],
      mustHaveSkills: ["React"],
      exportedPdf: {
        pageCount: 2,
        text: "Jordan Lee jordan@example.com +1 555 010 2040 Frontend engineer resume content".repeat(
          2,
        ),
        singleColumnReadingOrder: true,
      },
    });

    expect(report.checks.find((check) => check.id === "selectable-text")?.status).toBe("pass");
    expect(report.checks.find((check) => check.id === "contact-details")?.status).toBe("pass");
    expect(report.checks.find((check) => check.id === "page-count")?.detail).toContain("2 pages");
    expect(report.checks.find((check) => check.id === "page-count")?.status).toBe("pass");
    expect(report.checks.find((check) => check.id === "page-count")?.advisory).toBe(true);
  });

  it("re-extracts must-have requirements when the explicit extraction is empty", () => {
    const report = checkAtsReadiness({
      csv,
      css: "",
      documentHtml: "",
      requiredSkills: ["React", "GraphQL"],
      mustHaveSkills: [],
      jobText: "Required skills:\nReact\nPreferred skills:\nGraphQL",
    });

    expect(report.checks.find((check) => check.id === "must-have-keywords")?.status).toBe("pass");
    expect(report.checks.find((check) => check.id === "must-have-keywords")?.detail).toContain(
      "1 of 1",
    );
  });

  it("recognizes only explicitly labeled must-have requirements", () => {
    expect(
      identifyMustHaveSkills(["React", "GraphQL"], "Required skills:\nReact\nGraphQL preferred"),
    ).toEqual(["React"]);
  });

  it("summarizes content and PDF statuses without calling pending checks ready", () => {
    const report = checkAtsReadiness({
      csv,
      css: "",
      documentHtml: "<main />",
      requiredSkills: ["React"],
      mustHaveSkills: [],
    });
    const summary = summarizeAtsReadiness(report.checks);
    expect(report.checks.find((check) => check.id === "must-have-keywords")?.status).toBe(
      "not_applicable",
    );
    expect(summary.label).toContain("content checks passed");
    expect(summary.label).toContain("PDF not verified yet");
    expect(summary.ready).toBe(false);

    const failed = checkAtsReadiness({
      csv,
      css: ".hidden { display: none; }",
      documentHtml: "<main />",
      requiredSkills: [],
      mustHaveSkills: [],
    });
    const failedSummary = summarizeAtsReadiness(failed.checks);
    expect(failedSummary.label).toContain("check needs attention");
    expect(failedSummary.ready).toBe(false);

    const verified = checkAtsReadiness({
      csv,
      css: "",
      documentHtml: "<main />",
      requiredSkills: ["React"],
      mustHaveSkills: [],
      exportedPdf: {
        pageCount: 1,
        text: "Jordan Lee jordan@example.com +1 555 010 2040 Frontend engineer resume content".repeat(
          2,
        ),
        singleColumnReadingOrder: true,
      },
    });
    expect(summarizeAtsReadiness(verified.checks).ready).toBe(true);
  });

  it("reports rendered A4 page estimates and a trim suggestion without making length an ATS failure", () => {
    expect(estimateA4PageCount(700, 1000, 100)).toBe(1);
    expect(estimateA4PageCount(1900, 1000, 100)).toBe(3);
    expect(formatA4PageEstimate(null)).toContain("Measuring");
    expect(formatA4PageEstimate(1)).toBe("Fits on 1 page");
    expect(formatA4PageEstimate(2)).toContain("consider trimming");

    const report = checkAtsReadiness({
      csv,
      css: "",
      documentHtml: "<main />",
      requiredSkills: [],
      mustHaveSkills: [],
      exportedPdf: {
        pageCount: 3,
        text: "Jordan Lee jordan@example.com +1 555 010 2040 Frontend engineer resume content".repeat(
          2,
        ),
        singleColumnReadingOrder: true,
      },
    });
    const lengthCheck = report.checks.find((check) => check.id === "page-count");
    expect(lengthCheck?.status).toBe("pass");
    expect(lengthCheck?.advisory).toBe(true);
  });
});
