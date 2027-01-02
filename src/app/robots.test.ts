import { describe, expect, it } from "vitest";
import robots from "./robots";

describe("robots policy", () => {
  it("allows public crawling and blocks private and API routes", () => {
    expect(robots()).toEqual({
      rules: {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
      sitemap: "https://www.vizify.dev/sitemap.xml",
    });
  });
});
