import { describe, it, expect } from "vitest";
import { toCsv } from "./csv-serialize";
import { parseCsv } from "./csv-parser";

describe("toCsv: basics", () => {
  it("serializes simple rows", () => {
    expect(
      toCsv([
        ["Name", "City"],
        ["Vasu", "Delhi"],
      ]),
    ).toBe("Name,City\nVasu,Delhi");
  });

  it("handles empty input", () => {
    expect(toCsv([])).toBe("");
  });

  it("preserves empty cells", () => {
    expect(
      toCsv([
        ["a", "", "c"],
        ["", "b", ""],
      ]),
    ).toBe("a,,c\n,b,");
  });

  it("handles rows with different lengths", () => {
    expect(toCsv([["a", "b"], ["c"]])).toBe("a,b\nc");
  });
});

describe("toCsv: quoting", () => {
  it("quotes fields containing commas", () => {
    expect(toCsv([["hello, world"]])).toBe('"hello, world"');
  });

  it("escapes double quotes inside fields", () => {
    expect(toCsv([['say "hello"']])).toBe('"say ""hello"""');
  });

  it("quotes fields containing newlines", () => {
    expect(toCsv([["line 1\nline 2"]])).toBe('"line 1\nline 2"');
  });

  it("quotes fields containing carriage returns", () => {
    expect(toCsv([["line 1\rline 2"]])).toBe('"line 1\rline 2"');
  });

  it("quotes fields with leading or trailing spaces", () => {
    expect(toCsv([[" hello"], ["hello "], [" hello "]])).toBe('" hello"\n"hello "\n" hello "');
  });

  it("does not quote ordinary fields unnecessarily", () => {
    expect(toCsv([["hello", "world"]])).toBe("hello,world");
  });
});

describe("toCsv: round-trip", () => {
  it("preserves values when serialized and parsed", () => {
    const rows = [
      ["Name", "City"],
      ["Vasu", "Delhi"],
      ["John, Doe", "New York"],
      ['Say "Hello"', "Mumbai"],
      ["Line 1\nLine 2", "Pune"],
      [" Leading space ", "Trailing space "],
      ["", "Empty cell"],
    ];

    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });

  it("preserves CRLF inside quoted fields", () => {
    const rows = [["Line 1\r\nLine 2", "City"]];

    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });

  it("serializes empty rows", () => {
    expect(toCsv([["a"], [], ["b"]])).toBe("a\n\nb");
  });
});
