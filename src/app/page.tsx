import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import LaunchPage from "@/components/LaunchPage";

const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.vizify.dev/#organization",
      name: "Vizify",
      url: "https://www.vizify.dev/",
      logo: {
        "@type": "ImageObject",
        url: "https://www.vizify.dev/images/vizify-logo-mark.png",
      },
      sameAs: ["https://github.com/vizify-dev/vizify-dev"],
    },
    {
      "@type": "WebSite",
      "@id": "https://www.vizify.dev/#website",
      name: "Vizify",
      url: "https://www.vizify.dev/",
      publisher: { "@id": "https://www.vizify.dev/#organization" },
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://www.vizify.dev/#software",
      name: "Vizify",
      url: "https://www.vizify.dev/",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description:
        "A free, browser-first resume builder with role templates, guided editing, customizable themes, live preview, and PDF or HTML export.",
      isAccessibleForFree: true,
      publisher: { "@id": "https://www.vizify.dev/#organization" },
    },
  ],
};

export const HOMEPAGE_CANONICAL = "https://www.vizify.dev/";

export const metadata: Metadata = {
  title: { absolute: "Vizify: build, tailor and track your resume" },
  description:
    "Build an ATS-ready resume, tailor it to a job, and track applications with Vizify. Free to start.",
  alternates: { canonical: HOMEPAGE_CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Vizify: build, tailor and track your resume",
    description:
      "Build an ATS-ready resume, tailor it to a job, and track applications with Vizify. Free to start.",
    url: HOMEPAGE_CANONICAL,
    images: [
      {
        url: "/images/vizify-logo-mark.png",
        width: 517,
        height: 517,
        type: "image/png",
        alt: "Vizify logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vizify: build, tailor and track your resume",
    description:
      "Build an ATS-ready resume, tailor it to a job, and track applications with Vizify. Free to start.",
    images: ["/images/vizify-logo-mark.png"],
  },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(siteStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense fallback={null}>
        <HomeContent />
      </Suspense>
    </>
  );
}

async function HomeContent() {
  await connection();
  return <LaunchPage />;
}
