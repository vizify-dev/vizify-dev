import { describe, expect, it } from "vitest";
import {
  getAvailableTextEditorHeight,
  getAvailableTextEditorWidth,
} from "./pdf-text-editor-layout";

describe("PDF text editor layout", () => {
  it("allows a text editor to widen without crossing a same-line text block", () => {
    expect(
      getAvailableTextEditorWidth(
        { x: 10, y: 20, width: 40, height: 10 },
        [{ x: 80, y: 20, width: 30, height: 10 }],
        200,
      ),
    ).toBe(68);
  });

  it("keeps a growing text editor above the next block and within the page", () => {
    expect(
      getAvailableTextEditorHeight(
        { x: 10, y: 20, width: 40, height: 10 },
        [
          { x: 60, y: 25, width: 30, height: 10 },
          { x: 10, y: 35, width: 50, height: 10 },
        ],
        200,
        45,
      ),
    ).toBe(15);
  });

  it("stops an overlapping source text box at the next block", () => {
    expect(
      getAvailableTextEditorHeight(
        { x: 10, y: 20, width: 40, height: 35 },
        [{ x: 10, y: 45, width: 50, height: 10 }],
        200,
        45,
      ),
    ).toBe(25);
  });
});
