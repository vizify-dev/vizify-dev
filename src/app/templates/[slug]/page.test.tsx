import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import TemplateResumeStart from "@/components/TemplateResumeStart";
import PublicMarketingLayout from "@/components/PublicMarketingLayout";
import { SHORTLISTED_BLUEPRINTS } from "@/lib/resume/blueprints";
import RoleTemplatePage, { generateMetadata, generateStaticParams } from "./page";

function findElements(
  node: ReactNode,
  predicate: (element: ReactElement<{ [key: string]: unknown }>) => boolean,
): Array<ReactElement<{ [key: string]: unknown }>> {
  if (Array.isArray(node)) {
    return node.flatMap((child) => findElements(child, predicate));
  }
  if (!isValidElement(node)) return [];

  const element = node as ReactElement<{ [key: string]: unknown; children?: ReactNode }>;
  return [
    ...(predicate(element) ? [element] : []),
    ...findElements(element.props.children as ReactNode, predicate),
  ];
}

describe("role template pages", () => {
  it("generates static routes for every shortlisted blueprint", () => {
    expect(generateStaticParams()).toEqual(
      SHORTLISTED_BLUEPRINTS.map((blueprint) => ({
        slug: blueprint.id.replace(/^role-/, ""),
      })),
    );
  });

  it.each([
    "software-engineer",
    "data-analyst",
    "business-analyst",
    "product-manager",
    "ui-ux-designer",
  ])("%s renders its own landing page instead of redirecting", async (slug) => {
    const page = await RoleTemplatePage({ params: Promise.resolve({ slug }) });
    const ctas = findElements(page, (element) => element.type === TemplateResumeStart);

    expect(page.type).toBe(PublicMarketingLayout);
    expect(ctas).toHaveLength(2);
  });

  it("returns a 404 for an unknown profession slug", async () => {
    await expect(
      RoleTemplatePage({ params: Promise.resolve({ slug: "not-a-real-profession" }) }),
    ).rejects.toThrow();
  });

  it("provides unique canonical, Open Graph, and Twitter metadata for all professions", async () => {
    const metadata = await Promise.all(
      SHORTLISTED_BLUEPRINTS.map((blueprint) =>
        generateMetadata({
          params: Promise.resolve({ slug: blueprint.id.replace(/^role-/, "") }),
        }),
      ),
    );
    const titles = metadata.map((entry) => entry.title);
    const descriptions = metadata.map((entry) => entry.description);

    expect(new Set(titles).size).toBe(SHORTLISTED_BLUEPRINTS.length);
    expect(new Set(descriptions).size).toBe(SHORTLISTED_BLUEPRINTS.length);
    metadata.forEach((entry, index) => {
      const slug = SHORTLISTED_BLUEPRINTS[index].id.replace(/^role-/, "");
      const canonical = `https://www.vizify.dev/templates/${slug}`;
      const description = String(entry.description);

      expect(entry.alternates?.canonical).toBe(canonical);
      expect(entry.openGraph?.url).toBe(entry.alternates?.canonical);
      expect(description.length).toBeGreaterThanOrEqual(140);
      expect(description.length).toBeLessThanOrEqual(160);
      expect(entry.twitter).toMatchObject({ card: "summary_large_image" });
      expect(entry.robots).toBeUndefined();
    });
  });

  it("marks unknown profession metadata as non-indexable", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: "not-a-real-profession" }),
    });

    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("includes valid visible FAQ and breadcrumb structured data for every profession", async () => {
    const pages = await Promise.all(
      SHORTLISTED_BLUEPRINTS.map((blueprint) =>
        RoleTemplatePage({
          params: Promise.resolve({ slug: blueprint.id.replace(/^role-/, "") }),
        }),
      ),
    );

    pages.forEach((page, index) => {
      const scripts = findElements(
        page,
        (element) =>
          element.type === "script" && element.props.type === "application/ld+json",
      );
      const schemas: Array<{
        "@type": string;
        itemListElement?: Array<{ item: string }>;
        mainEntity?: unknown[];
      }> = scripts.map((script) =>
        JSON.parse(
          (script.props as { dangerouslySetInnerHTML: { __html: string } })
            .dangerouslySetInnerHTML.__html,
        ),
      );
      const slug = SHORTLISTED_BLUEPRINTS[index].id.replace(/^role-/, "");

      expect(schemas.map((schema) => schema["@type"])).toEqual([
        "BreadcrumbList",
        "FAQPage",
      ]);
      expect(schemas[0].itemListElement?.[1]?.item).toBe(
        `https://www.vizify.dev/templates/${slug}`,
      );
      expect(schemas[1].mainEntity).toHaveLength(3);
    });
  });
});
