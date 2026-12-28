import { describe, expect, it } from "vitest";
import { checkAtsReadiness, identifyMustHaveSkills } from "./ats-readiness";

const csv = `section,title,subtitle,date,details
Name,Jordan Lee,Frontend Engineer,,
Contact,,,,jordan@example.com
Contact,,,,+1 555 010 2040
Summary,,,,"Frontend engineer focused on accessible React applications and reliable delivery."
Experience,Frontend Engineer,Northstar,2022 - Present,"Built React features for customer workflows."
Skills,,,,"React|TypeScript"
Education,B.S. Computer Science,State University,2018 - 2022,`;

describe("ATS readiness checks", () => {
  it("returns nine separate code-based checks and counts only passes", () => {
    const report = checkAtsReadiness({
      csv,
      css: "body { grid-template-columns: 1fr; }",
      documentHtml: "<main><h1>Jordan Lee</h1></main>",
      requiredSkills: ["React"],
      mustHaveSkills: ["React"],
    });

    expect(report.checks).toHaveLength(9);
    expect(report.checks.find((check) => check.id === "must-have-keywords")?.status).toBe("pass");
    expect(report.passed).toBe(report.checks.filter((check) => check.status === "pass").length);
    expect(report.checked).toBe(
      report.checks.filter((check) => check.status !== "not-checked").length,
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
        .every((check) => check.status === "not-checked"),
    ).toBe(true);
    expect(report.warnings).toBe(
      report.checks.filter((check) => check.status === "warning").length,
    );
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
    expect(report.checks.find((check) => check.id === "page-count")?.status).toBe("warning");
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
});
