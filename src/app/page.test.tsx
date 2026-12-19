import { describe, expect, it } from "vitest";
import { metadata } from "./page";

describe("homepage metadata", () => {
  it("preserves the trailing slash on the canonical URL", () => {
    expect(metadata.alternates?.canonical).toBe("https://www.vizify.dev/");
  });
});
