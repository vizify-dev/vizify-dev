
import type { Metadata } from "next";
import TemplateResumeStart from "@/components/TemplateResumeStart";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  SHORTLISTED_BLUEPRINTS,
  getBlueprintById,
} from "@/lib/resume/blueprints";

type PageProps = {
  params: Promise<{ slug: string }>;
};

const BASE_URL = "https://www.vizify.dev";
const OG_IMAGE = `${BASE_URL}/og-image.jpg`;

const SECTION_LABELS: Record<string, string> = {
  profile: "Professional profile",
  experience: "Work experience",
  skills: "Skills",
  projects: "Projects",
  education: "Education",
  certifications: "Certifications",
};

function getBlueprint(slug: string) {
  return getBlueprintById(`role-${slug}`);
}

function getProfessionSlug(blueprint: (typeof SHORTLISTED_BLUEPRINTS)[number]) {
  return blueprint.id.replace(/^role-/, "");
}

function getProfessionUrl(blueprint: (typeof SHORTLISTED_BLUEPRINTS)[number]) {
  return `${BASE_URL}/templates/${getProfessionSlug(blueprint)}`;
}

function serializeJsonLd(value: object) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function generateStaticParams() {
  return SHORTLISTED_BLUEPRINTS.map((blueprint) => ({ slug: getProfessionSlug(blueprint) }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const blueprint = getBlueprint(slug);

  if (!blueprint) {
    return {
      title: "Resume Template Not Found",
      robots: { index: false, follow: false },
    };
  }

  const title = `${blueprint.title} Resume Template`;
  const descriptionTitle =
    blueprint.title === "Finance & Accounting Analyst"
      ? "Finance & Accounting"
      : blueprint.title;
  const article =
    descriptionTitle === "ML/AI Engineer" || descriptionTitle === "Internship" ? "an" : "a";
  const description = `Build ${article} ${descriptionTitle} resume with clear, role-focused skills, section guidance, live editing and PDF export in Vizify's browser-first resume builder.`;
  const socialTitle = `${title} | Vizify`;
  const canonicalUrl = getProfessionUrl(blueprint);

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      siteName: "Vizify",
      title: socialTitle,
      description,
      url: canonicalUrl,
      images: [
        {
          url: OG_IMAGE,
          width: 1200,
          height: 630,
          alt: `${blueprint.title} resume template in Vizify`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: [OG_IMAGE],
    },
  };
}

export default async function RoleTemplatePage({ params }: PageProps) {
  const { slug } = await params;
  const blueprint = getBlueprint(slug);

  if (!blueprint) {
    notFound();
  }

  const skills = blueprint.starterData.skills.slice(0, 8);
  const recommendedSections = blueprint.recommendedOrder
    .map((section) => SECTION_LABELS[section] ?? section)
    .join(" → ");
  const faqs = [
    {
      question: `Which skills should a ${blueprint.title} resume highlight?`,
      answer: skills.length
        ? `Prioritize relevant skills such as ${skills.join(", ")} when they match your real experience. Add evidence of how you used them rather than listing tools without context.`
        : `Highlight skills that match the role and support them with specific examples from your own experience.`,
    },
    {
      question: `Which sections should I include in a ${blueprint.title} resume?`,
      answer: `A useful starting order is ${recommendedSections}. Move the most relevant experience and evidence higher, and remove sections that do not support your application.`,
    },
    {
      question: `Can I customize and export this ${blueprint.title} resume?`,
      answer:
        "Yes. The resume creation dialog opens the existing guided flow. You can edit your content and design in the Resume Studio, preview changes, and export a PDF.",
    },
  ];
  const canonicalUrl = getProfessionUrl(blueprint);
  const breadcrumbStructuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${BASE_URL}/` },
      { "@type": "ListItem", position: 2, name: blueprint.title, item: canonicalUrl },
    ],
  };
  const faqStructuredData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <main className="min-h-screen bg-[#fafafa] text-zinc-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbStructuredData) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqStructuredData) }}
      />
      <header className="flex h-16 items-center justify-between border-b border-zinc-200 bg-white px-6 sm:px-10">
        <Link
          href="/"
          aria-label="Vizify home"
          className="text-lg font-semibold tracking-tight"
        >
          Vizify
        </Link>

        <Link
          href="/"
          className="text-sm font-medium text-zinc-600 transition-colors hover:text-black"
        >
          Home
        </Link>
      </header>

      <article className="mx-auto max-w-4xl px-6 py-16 sm:px-10 sm:py-24">
        <nav
          aria-label="Breadcrumb"
          className="mb-10 text-sm text-zinc-500"
        >
          <Link href="/" className="hover:text-black">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-zinc-900">{blueprint.title}</span>
        </nav>

        <section>
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
            {blueprint.level} · ATS-friendly resume format
          </p>

          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-6xl">
            {blueprint.title} Resume Template
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-8 text-zinc-600 sm:text-lg">
            {blueprint.roleTrack}. Vizify is a free, browser-first resume builder with role-focused
            starter guidance, live editing, a preview, and PDF export. Use this {blueprint.title}{" "}
            resume structure to organize relevant skills, experience, education, and projects, then
            replace every example with accurate details from your own background.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <TemplateResumeStart
              label="Create your resume →"
              className="inline-flex min-h-12 items-center justify-center rounded-lg bg-black px-6 text-sm font-semibold text-white transition-colors hover:bg-zinc-800"
            />
          </div>
        </section>

        <section className="mt-20 border-t border-zinc-200 pt-10">
          <h2 className="text-2xl font-semibold tracking-tight">
            Why this resume format works
          </h2>

          <p className="mt-4 max-w-2xl leading-8 text-zinc-600">
            {blueprint.whyShortlisted}
          </p>

          <ul className="mt-8 space-y-4">
            {blueprint.highlights.map((highlight) => (
              <li key={highlight} className="flex gap-3 text-sm leading-7">
                <span className="font-semibold text-emerald-700">✓</span>
                <span>{highlight}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16 border-t border-zinc-200 pt-10">
          <h2 className="text-2xl font-semibold tracking-tight">
            Skills to emphasize for {blueprint.title.toLowerCase()} roles
          </h2>
          <p className="mt-3 max-w-2xl leading-7 text-zinc-600">
            Use these role-relevant examples as prompts, not claims. Keep only the skills you can
            support with your own projects, coursework, or work experience.
          </p>
          {skills.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {skills.map((skill) => (
                <li
                  key={skill}
                  className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-sm text-zinc-700"
                >
                  {skill}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-16 border-t border-zinc-200 pt-10">
          <h2 className="text-2xl font-semibold tracking-tight">
            Recommended resume sections
          </h2>

          <p className="mt-3 leading-7 text-zinc-600">
            This template organizes your information in a recommended order
            for the role.
          </p>

          <ol className="mt-6 grid gap-3 sm:grid-cols-2">
            {blueprint.recommendedOrder.map((section, index) => (
              <li
                key={section}
                className="flex items-center gap-4 rounded-lg border border-zinc-200 bg-white p-4"
              >
                <span className="text-xs font-semibold text-zinc-400">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-sm font-medium">
                  {SECTION_LABELS[section] ?? section}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 border-t border-zinc-200 pt-10">
          <h2 className="text-2xl font-semibold tracking-tight">
            {blueprint.title} resume FAQs
          </h2>
          <div className="mt-6 space-y-6">
            {faqs.map(({ question, answer }) => (
              <article key={question}>
                <h3 className="text-base font-semibold">{question}</h3>
                <p className="mt-2 max-w-3xl leading-7 text-zinc-600">{answer}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-16 rounded-xl border border-zinc-200 bg-white p-8 sm:p-10">
          <h2 className="text-2xl font-semibold tracking-tight">
            Build your {blueprint.title.toLowerCase()} resume
          </h2>

          <p className="mt-3 max-w-xl leading-7 text-zinc-600">
            Start with this role-based structure, customize your experience
            and skills, and export your finished resume.
          </p>

          <TemplateResumeStart
            label="Use this template →"
            className="mt-7 inline-flex min-h-12 items-center justify-center rounded-lg bg-black px-6 text-sm font-semibold text-white hover:bg-zinc-800"
          />
        </section>

        <nav
          aria-label="Related career tools"
          className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium"
        >
          <Link href="/ai-resume-tailor" className="underline underline-offset-4">
            Learn about AI resume tailoring
          </Link>
          <Link href="/job-application-tracker" className="underline underline-offset-4">
            Track job applications
          </Link>
        </nav>
      </article>
    </main>
  );
}
