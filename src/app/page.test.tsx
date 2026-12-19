import { describe, expect, it } from "vitest";
import { HOMEPAGE_CANONICAL } from "./page";

describe("homepage metadata", () => {
  it("preserves the trailing slash on the canonical URL", () => {
    expect(HOMEPAGE_CANONICAL).toBe("https://www.vizify.dev/");
  });
});
