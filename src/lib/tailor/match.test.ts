import { describe, expect, it } from "vitest";
import { calculateMatchScore, matchRequirements } from "./match";

const baseResume = `section,title,subtitle,date,details
Name,Ada Lovelace,Frontend Engineer,,
Summary,,, ,Accessible web applications
Experience,Frontend Engineer,Northstar,2022 - Present,"Built product features for customers."
Skills,,,,React`;

describe("resume requirement matching", () => {
  it("scores only terms supported by resume content", () => {
    const requirements = matchRequirements(["React", "Node.js", "CI/CD"], baseResume);

    expect(requirements.map(({ status }) => status)).toEqual(["matched", "missing", "missing"]);
    expect(calculateMatchScore(requirements)).toBe(33);
  });

  it("raises the score when accepted resume content adds JD requirements", () => {
    const tailoredResume = baseResume.replace(
      "Built product features for customers.",
      "Built Node.js services and CI/CD pipelines for customer products.",
    );

    expect(
      calculateMatchScore(matchRequirements(["React", "Node.js", "CI/CD"], tailoredResume)),
    ).toBe(100);
  });

  it("does not raise the score for accepted content unrelated to the JD", () => {
    const tailoredResume = baseResume.replace(
      "Built product features for customers.",
      "Improved collaboration and delivery across product teams.",
    );

    expect(
      calculateMatchScore(matchRequirements(["React", "Node.js", "CI/CD"], tailoredResume)),
    ).toBe(33);
  });

  it("calculates weighted must-have and nice-to-have requirements", () => {
    const requirements = matchRequirements(["React", "Node.js", "CI/CD"], baseResume);
    const weighted = requirements.map((item, index) => ({
      ...item,
      type: index === 0 ? ("must-have" as const) : ("nice-to-have" as const),
      weight: index === 0 ? 3 : 1,
    }));
    expect(calculateMatchScore(weighted)).toBe(60);
  });

  it("matches whole-term aliases once and keeps score based on resume evidence", () => {
    const requirements = matchRequirements(
      [{ term: "JavaScript", aliases: ["JS"], type: "must-have", weight: 3 }],
      baseResume.replace("React", "JS and React"),
    );
    expect(requirements[0]?.status).toBe("matched");
    expect(calculateMatchScore(requirements)).toBe(100);
  });

  it("matches Postgres in the resume to PostgreSQL in the JD", () => {
    const resume = baseResume.replace("React", "Postgres");
    const requirements = matchRequirements(["PostgreSQL"], resume);

    expect(requirements[0]?.status).toBe("matched");
    expect(requirements[0]?.evidence).toContain("Postgres");
  });

  it("merges PostgreSQL and Postgres requirements and keeps the higher weight", () => {
    const requirements = matchRequirements(
      [
        { term: "PostgreSQL", type: "nice-to-have", weight: 1 },
        { term: "Postgres", type: "must-have", weight: 3 },
      ],
      baseResume.replace("React", "Postgres"),
    );

    expect(requirements).toHaveLength(1);
    expect(requirements[0]?.weight).toBe(3);
    expect(requirements[0]?.status).toBe("matched");
    expect(calculateMatchScore(requirements)).toBe(100);
  });

  it.each([
    ["JavaScript", "JS"],
    ["Kubernetes", "K8s"],
    ["Node.js", "NodeJS"],
  ])("matches %s in the JD to %s in the resume", (jobTerm, resumeTerm) => {
    const requirements = matchRequirements([jobTerm], baseResume.replace("React", resumeTerm));

    expect(requirements[0]?.status).toBe("matched");
  });

  it("does not match JavaScript to Java", () => {
    const requirements = matchRequirements(["Java"], baseResume.replace("React", "JavaScript"));

    expect(requirements[0]?.status).toBe("missing");
    expect(calculateMatchScore(requirements)).toBe(0);
  });

  it("does not increase the score when a requirement is repeated", () => {
    const resume = baseResume.replace("React", "React");
    const once = matchRequirements(["React", "Node.js"], resume);
    const repeated = matchRequirements(["React", "react", "Node.js"], resume);

    expect(repeated).toHaveLength(2);
    expect(calculateMatchScore(repeated)).toBe(calculateMatchScore(once));
  });

  it("returns zero for zero requirements", () => {
    expect(calculateMatchScore([])).toBe(0);
  });

  it("restores the previous score when an accepted change is undone", () => {
    const originalScore = calculateMatchScore(matchRequirements(["React", "Node.js"], baseResume));
    const changedResume = baseResume.replace(
      "Built product features for customers.",
      "Built Node.js services for customer products.",
    );
    const changedScore = calculateMatchScore(
      matchRequirements(["React", "Node.js"], changedResume),
    );
    const scoreAfterUndo = calculateMatchScore(matchRequirements(["React", "Node.js"], baseResume));

    expect(changedScore).toBeGreaterThan(originalScore);
    expect(scoreAfterUndo).toBe(originalScore);
  });

  it("gives learning-only mentions partial credit", () => {
    const resume = baseResume.replace(
      "Accessible web applications",
      "Currently taking coursework in Go",
    );
    const requirements = matchRequirements(["Go"], resume);

    expect(requirements[0]?.status).toBe("learning");
    expect(calculateMatchScore(requirements)).toBe(0);
  });
});
