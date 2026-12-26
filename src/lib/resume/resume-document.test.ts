import { describe, expect, it } from "vitest";
import { resumeDocumentSchema } from "./resume-document";

describe("resumeDocumentSchema", () => {
  it("accepts positioned text, images, shapes, links, and resources", () => {
    const parsed = resumeDocumentSchema.safeParse({
      version: 1,
      sourceFormat: "pdf",
      pages: [
        {
          pageNumber: 1,
          width: 612,
          height: 792,
          elements: [
            {
              type: "text",
              id: "p1-b1",
              bounds: { x: 72, y: 72, width: 180, height: 16 },
              text: "Summary",
              fontFamily: "Arial",
              fontSize: 12,
              fontWeight: 700,
              color: "#172554",
              alignment: "left",
              lineSpacing: 14,
              runs: [
                {
                  text: "Summary",
                  bounds: { x: 72, y: 72, width: 180, height: 16 },
                  fontFamily: "Arial",
                  fontSize: 12,
                  fontWeight: 700,
                  italic: false,
                  color: "#172554",
                },
              ],
            },
            {
              type: "image",
              id: "p1-b2",
              bounds: { x: 10, y: 10, width: 24, height: 24 },
              resourceId: "portrait",
              alt: "",
            },
            {
              type: "shape",
              id: "p1-s1",
              bounds: { x: 10, y: 40, width: 100, height: 1 },
              path: [
                {
                  command: "line",
                  points: [
                    { x: 10, y: 40 },
                    { x: 110, y: 40 },
                  ],
                },
              ],
              fill: null,
              stroke: "#000000",
              strokeWidth: 1,
            },
            {
              type: "link",
              id: "p1-l1",
              bounds: { x: 72, y: 100, width: 80, height: 12 },
              target: "https://example.com",
            },
          ],
        },
      ],
      resources: { portrait: "data:image/png;base64,AA==" },
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects unsupported schema versions and malformed positioned elements", () => {
    expect(
      resumeDocumentSchema.safeParse({
        version: 2,
        sourceFormat: "pdf",
        pages: [],
        resources: {},
      }).success,
    ).toBe(false);
    expect(
      resumeDocumentSchema.safeParse({
        version: 1,
        sourceFormat: "pdf",
        pages: [
          {
            pageNumber: 1,
            width: 612,
            height: 792,
            elements: [
              {
                type: "image",
                id: "image",
                bounds: { x: 10, y: 10, width: -1, height: 12 },
                resourceId: "image",
                alt: "",
              },
            ],
          },
        ],
        resources: {},
      }).success,
    ).toBe(false);
  });
});
