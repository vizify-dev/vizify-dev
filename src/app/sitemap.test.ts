import { describe, expect, it } from "vitest";
import { SHORTLISTED_BLUEPRINTS } from "@/lib/resume/blueprints";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("includes canonical public pages and shortlisted role pages only", () => {
    const urls = sitemap().map((entry) => entry.url);

    const roleUrls = SHORTLISTED_BLUEPRINTS.map(
      (blueprint) => `https://www.vizify.dev/templates/${blueprint.id.replace(/^role-/, "")}`,
    );

    expect(urls).toContain("https://www.vizify.dev/");
    expect(urls).toContain("https://www.vizify.dev/privacy");
    expect(urls).toContain("https://www.vizify.dev/terms");
    expect(urls).toContain("https://www.vizify.dev/help");
    expect(urls).toContain("https://www.vizify.dev/resume-builder");
    expect(urls).toContain("https://www.vizify.dev/ats-resume-check");
    expect(urls).toContain("https://www.vizify.dev/ats-resume-tailoring");
    expect(urls).toContain("https://www.vizify.dev/job-board");
    expect(urls).not.toContain("https://www.vizify.dev/editor");
    expect(urls).not.toContain("https://www.vizify.dev/dashboard");
    expect(urls).not.toContain("https://www.vizify.dev/sign-in");
    expect(urls).not.toContain("https://www.vizify.dev/ai-resume-tailor");
    expect(urls).not.toContain("https://www.vizify.dev/job-application-tracker");
    expect(urls).toContain("https://www.vizify.dev/templates");
    expect(urls).toEqual(expect.arrayContaining(roleUrls));
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((url) => url.startsWith("https://www.vizify.dev/"))).toBe(true);
    expect(sitemap().every((entry) => entry.lastModified === undefined)).toBe(true);
  });
});
