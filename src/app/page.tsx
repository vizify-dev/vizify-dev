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
  title: { absolute: "Free Resume Builder | Vizify" },
  description:
    "Build a resume in Vizify with guided editing, profession-specific starting points, customizable styles, live preview, and PDF or HTML export in one browser-first workspace.",
  alternates: { canonical: HOMEPAGE_CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Free Resume Builder | Vizify",
    description:
      "Build a resume in Vizify with guided editing, profession-specific starting points, customizable styles, live preview, and PDF or HTML export in one browser-first workspace.",
    url: HOMEPAGE_CANONICAL,
    images: [
      {
        url: "/homepage-social-preview.jpg",
        width: 1882,
        height: 871,
        type: "image/jpeg",
        alt: "Vizify resume builder homepage with resume tailoring and job application tracking",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Resume Builder | Vizify",
    description:
      "Build a resume in Vizify with guided editing, profession-specific starting points, customizable styles, live preview, and PDF or HTML export in one browser-first workspace.",
    images: ["/homepage-social-preview.jpg"],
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
