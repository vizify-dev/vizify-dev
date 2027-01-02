import type { MetadataRoute } from "next";
import { SHORTLISTED_BLUEPRINTS } from "@/lib/resume/blueprints";

const BASE_URL = "https://www.vizify.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
    },
    {
      url: `${BASE_URL}/privacy`,
    },
    {
      url: `${BASE_URL}/terms`,
    },
    {
      url: `${BASE_URL}/help`,
    },
    {
      url: `${BASE_URL}/resume-builder`,
    },
    {
      url: `${BASE_URL}/ats-resume-check`,
    },
    {
      url: `${BASE_URL}/templates`,
    },
    {
      url: `${BASE_URL}/ats-resume-tailoring`,
    },
    {
      url: `${BASE_URL}/job-board`,
    },
  ];

  const rolePages: MetadataRoute.Sitemap = [
    ...new Set(
      SHORTLISTED_BLUEPRINTS.map((blueprint) => blueprint.id.replace(/^role-/, "")).filter(Boolean),
    ),
  ].map((slug) => ({
    url: `${BASE_URL}/templates/${slug}`,
  }));

  return [...staticPages, ...rolePages];
}
