import type { Metadata } from "next";
import Link from "next/link";
import { SHORTLISTED_BLUEPRINTS } from "@/lib/resume/blueprints";
import PublicMarketingLayout from "@/components/PublicMarketingLayout";

const CANONICAL = "https://www.vizify.dev/templates";
const DESCRIPTION =
  "Browse free ATS-friendly resume templates for popular roles. Choose a role to get focused section guidance, edit your resume, preview it live, and export a PDF.";

export const metadata: Metadata = {
  title: { absolute: "ATS-Friendly Resume Templates (Free) | Vizify" },
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "ATS-Friendly Resume Templates (Free) | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [{ url: "/images/vizify-logo-mark.png", width: 517, height: 517, alt: "Vizify logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ATS-Friendly Resume Templates (Free) | Vizify",
    description: DESCRIPTION,
    images: ["/images/vizify-logo-mark.png"],
  },
};

export default function TemplatesPage() {
  return (
    <PublicMarketingLayout>
      <article className="bg-[#F7F8FC] px-5 py-14 text-[#0B1220] sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-[1114px]">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
          Free role-based starting points
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-normal tracking-tight sm:text-6xl" style={{ fontFamily: '"Fraunces", Georgia, serif' }}>
          ATS-friendly resume templates
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-[#526077] sm:text-lg sm:leading-8">
          Choose a role to see practical section and skills guidance, then personalize your resume
          in Vizify&apos;s browser-based editor. Replace every example with details from your experience.
        </p>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SHORTLISTED_BLUEPRINTS.map((blueprint) => {
            const slug = blueprint.id.replace(/^role-/, "");
            return (
              <li key={blueprint.id}>
                <Link
                  href={`/templates/${slug}`}
                  className="block h-full rounded-2xl border border-[#0B1220]/10 bg-white p-5 shadow-[0_16px_32px_-28px_rgba(11,18,32,0.35)] transition hover:-translate-y-0.5 hover:border-[#276EF1]/40"
                >
                  <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#276EF1]">
                    {blueprint.level}
                  </span>
                  <h2 className="mt-2 text-lg font-bold text-[#0B1220]">{blueprint.title}</h2>
                  <p className="mt-2 text-sm leading-6 text-[#526077]">{blueprint.roleTrack}</p>
                </Link>
              </li>
            );
          })}
        </ul>
        </div>
      </article>
    </PublicMarketingLayout>
  );
}
