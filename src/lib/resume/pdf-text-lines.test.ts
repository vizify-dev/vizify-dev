import { describe, expect, it } from "vitest";
import type { ResumeDocument } from "./resume-document";
import { splitResumeTextElementsIntoLines } from "./pdf-text-lines";

describe("splitResumeTextElementsIntoLines", () => {
  it("makes each visual line editable and keeps its own alignment", () => {
    const document: ResumeDocument = {
      version: 1,
      sourceFormat: "pdf",
      resources: {},
      pages: [
        {
          pageNumber: 1,
          width: 600,
          height: 800,
          elements: [
            {
              type: "text",
              id: "p1-b1",
              bounds: { x: 80, y: 10, width: 450, height: 55 },
              text: "SUMMARY\nCentered line\nRight aligned",
              fontFamily: "Arial",
              fontSize: 10,
              fontWeight: 400,
              color: "#000000",
              alignment: "left",
              lineSpacing: 20,
              runs: [
                {
                  text: "SUMMARY",
                  bounds: { x: 80, y: 10, width: 450, height: 10 },
                  fontFamily: "Arial",
                  fontSize: 10,
                  fontWeight: 700,
                  italic: false,
                  color: "#111111",
                },
                {
                  text: "Centered ",
                  bounds: { x: 250, y: 30, width: 55, height: 10 },
                  fontFamily: "Arial",
                  fontSize: 10,
                  fontWeight: 400,
                  italic: false,
                  color: "#000000",
                },
                {
                  text: "line",
                  bounds: { x: 305, y: 30, width: 45, height: 10 },
                  fontFamily: "Arial",
                  fontSize: 10,
                  fontWeight: 400,
                  italic: false,
                  color: "#000000",
                },
                {
                  text: "Right aligned",
                  bounds: { x: 470, y: 50, width: 90, height: 10 },
                  fontFamily: "Arial",
                  fontSize: 10,
                  fontWeight: 400,
                  italic: false,
                  color: "#000000",
                },
              ],
            },
          ],
        },
      ],
    };

    const split = splitResumeTextElementsIntoLines(document)!;
    const lines = split.pages[0]!.elements;

    expect(lines.map((line) => (line.type === "text" ? line.text : ""))).toEqual([
      "SUMMARY",
      "Centered line",
      "Right aligned",
    ]);
    expect(lines.map((line) => (line.type === "text" ? line.alignment : ""))).toEqual([
      "left",
      "center",
      "right",
    ]);
    expect(splitResumeTextElementsIntoLines(split)).toEqual(split);
  });
});
