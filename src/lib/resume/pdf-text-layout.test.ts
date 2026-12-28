import { describe, expect, it } from "vitest";
import { inferTextAlignment } from "./pdf-text-layout";

describe("inferTextAlignment", () => {
  it("keeps full-width wrapped paragraphs left-aligned", () => {
    expect(
      inferTextAlignment(
        [
          { bounds: { x: 28, y: 10, width: 540, height: 12 } },
          { bounds: { x: 28, y: 22, width: 140, height: 12 } },
        ],
        { x: 28, y: 10, width: 540, height: 24 },
        595,
      ),
    ).toBe("left");
  });

  it("recognizes centered lines with a shared center", () => {
    expect(
      inferTextAlignment(
        [
          { bounds: { x: 235, y: 10, width: 124, height: 12 } },
          { bounds: { x: 153, y: 22, width: 288, height: 12 } },
        ],
        { x: 153, y: 10, width: 288, height: 24 },
        595,
      ),
    ).toBe("center");
  });

  it("recognizes a short line positioned at the right edge", () => {
    expect(
      inferTextAlignment(
        [{ bounds: { x: 500, y: 10, width: 70, height: 12 } }],
        { x: 500, y: 10, width: 70, height: 12 },
        595,
      ),
    ).toBe("right");
  });
});
