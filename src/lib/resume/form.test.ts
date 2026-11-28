import { describe, expect, it } from "vitest";
import { parseResume, toCsv } from "./form";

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

  it("rejects CSV without the resume renderer columns", () => {
    expect(() => parseResume("section,title,details\nName,Ada,Engineer")).toThrow(
      /must include/i,
    );
  });
});
