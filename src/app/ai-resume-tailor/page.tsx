import type { Metadata } from "next";
import Link from "next/link";

const CANONICAL = "https://www.vizify.dev/ai-resume-tailor";
const DESCRIPTION =
  "Compare your resume with a job description, review evidence-based wording suggestions, and keep control of every change with Vizify AI Tailor.";

export const metadata: Metadata = {
  title: "AI Resume Tailor: Match Your Resume to a Job",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "AI Resume Tailor: Match Your Resume to a Job | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Vizify" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Resume Tailor: Match Your Resume to a Job | Vizify",
    description: DESCRIPTION,
    images: ["/og-image.jpg"],
  },
};

const steps = [
  {
    title: "Choose a resume and job description",
    body: "Select a resume and paste the role description so Vizify can compare their content.",
  },
  {
    title: "Review the match and suggestions",
    body: "See relevant requirements and suggested wording grounded in information already in your resume.",
  },
  {
    title: "Approve changes yourself",
    body: "Review the inline differences, then accept, reject, or edit each proposed change before saving.",
  },
];

export default function AiResumeTailorPage() {
  return (
    <main className="min-h-screen bg-[#f7f8f5] text-[#17231e]">
      <header className="border-b border-[#17231e]/10 bg-white">
        <nav
          aria-label="Breadcrumb"
          className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-4 text-sm"
        >
          <Link href="/" className="text-[#526077] hover:text-[#17231e]">
            Vizify
          </Link>
          <span aria-hidden="true">/</span>
          <span>AI resume tailoring</span>
        </nav>
      </header>
      <article className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <section className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-800">
            AI Resume Tailor
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-6xl">
            Tailor your resume to a job, with every edit in your hands.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#526077]">
            Compare a resume with a job description, review relevant skills and wording suggestions,
            and decide what belongs in your final version. Vizify keeps suggested changes reviewable
            instead of applying them automatically.
          </p>
          <Link
            href="/tailor"
            className="mt-8 inline-flex min-h-12 items-center rounded-lg bg-[#17231e] px-6 font-semibold text-white hover:bg-[#263a31]"
          >
            Open AI Tailor
          </Link>
          <p className="mt-4 text-sm leading-6 text-[#526077]">
            AI Tailor requires an account and is available only when enabled for the deployment.
            Free accounts include 3 AI tailoring uses per month.
          </p>
        </section>

        <section className="mt-20 border-t border-[#17231e]/10 pt-10">
          <h2 className="text-2xl font-semibold tracking-tight">How resume tailoring works</h2>
          <ol className="mt-7 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-xl border border-[#dce5df] bg-white p-6">
                <p className="text-sm font-semibold text-emerald-800">Step {index + 1}</p>
                <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                <p className="mt-3 leading-7 text-[#526077]">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 rounded-xl border border-[#dce5df] bg-white p-7 sm:p-9">
          <h2 className="text-2xl font-semibold tracking-tight">
            Suggestions should stay truthful
          </h2>
          <p className="mt-4 max-w-3xl leading-7 text-[#526077]">
            Vizify’s tailoring workflow uses the resume and job description to surface matches and
            propose edits. Missing skills are shown for your review; they are not added as verified
            experience automatically. A match estimate is not an employer ATS result or a promise of
            an interview.
          </p>
        </section>

        <nav
          aria-label="Related career tools"
          className="mt-12 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold"
        >
          <Link href="/" className="underline underline-offset-4">
            Build a resume
          </Link>
          <Link href="/job-application-tracker" className="underline underline-offset-4">
            Track job applications
          </Link>
        </nav>
      </article>
    </main>
  );
}
