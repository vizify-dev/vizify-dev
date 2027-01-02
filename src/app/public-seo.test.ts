import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/fonts", () => ({
  fraunces: { variable: "fraunces" },
  jetbrains: { variable: "jetbrains" },
  plusJakarta: { variable: "plus-jakarta" },
}));

import { metadata as rootMetadata } from "./layout";
import { HOMEPAGE_CANONICAL } from "./page";
import { metadata as privacyMetadata } from "./privacy/page";
import { metadata as termsMetadata } from "./terms/page";

function expectDescriptionLength(metadata: { description?: string | null }) {
  const description = String(metadata.description);

  expect(description.length).toBeGreaterThanOrEqual(110);
  expect(description.length).toBeLessThan(155);
}

describe("public SEO metadata", () => {
  it("sets an explicit indexable root policy", () => {
    expect(rootMetadata.robots).toEqual({ index: true, follow: true });
    expect(rootMetadata.title).toEqual({
      default: "Vizify: build, tailor and track your resume",
      template: "%s | Vizify",
    });
    expect(String(rootMetadata.description).length).toBeLessThan(155);
  });

  it("keeps the homepage canonical and description indexable", () => {
    expect(HOMEPAGE_CANONICAL).toBe("https://www.vizify.dev/");
    expect(rootMetadata.openGraph?.title).toBe("Vizify: build, tailor and track your resume");
    expect(rootMetadata.twitter).toBeDefined();
  });

  it.each([
    ["privacy", privacyMetadata, "https://www.vizify.dev/privacy"],
    ["terms", termsMetadata, "https://www.vizify.dev/terms"],
  ])("keeps the %s page canonical and indexable", (_name, metadata, canonical) => {
    expect(metadata.alternates?.canonical).toBe(canonical);
    expect(metadata.openGraph?.url).toBe(canonical);
    expect(metadata.openGraph?.title).toContain("Vizify");
    expect(metadata.twitter?.title).toContain("Vizify");
    expectDescriptionLength(metadata);
    expect(metadata.robots).toBeUndefined();
  });
});
