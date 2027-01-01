import type { Metadata } from "next";
import Link from "next/link";

const CANONICAL = "https://www.vizify.dev/job-application-tracker";
const DESCRIPTION =
  "Keep job applications organized in Vizify with pipeline stages, role details, interview notes, follow-up dates, and links to tailored resumes.";

export const metadata: Metadata = {
  title: "Job Application Tracker: Organize Your Search",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Job Application Tracker: Organize Your Search | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Vizify" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Job Application Tracker: Organize Your Search | Vizify",
    description: DESCRIPTION,
    images: ["/og-image.jpg"],
  },
};

const stages = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

export default function JobApplicationTrackerPage() {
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
          <span>Job application tracker</span>
        </nav>
      </header>
      <article className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <section className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-800">
            Job Application Tracker
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight sm:text-6xl">
            Keep your job search moving, one application at a time.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#526077]">
            Save roles, record application details, move opportunities through a pipeline, and keep
            interview and follow-up notes close to the work.
          </p>
          <Link
            href="/tracker"
            className="mt-8 inline-flex min-h-12 items-center rounded-lg bg-[#17231e] px-6 font-semibold text-white hover:bg-[#263a31]"
          >
            Open Job Tracker
          </Link>
          <p className="mt-4 text-sm leading-6 text-[#526077]">
            The tracker requires an account. Free accounts can track up to 5 jobs.
          </p>
        </section>

        <section className="mt-20 border-t border-[#17231e]/10 pt-10">
          <h2 className="text-2xl font-semibold tracking-tight">A clear application pipeline</h2>
          <p className="mt-3 max-w-2xl leading-7 text-[#526077]">
            Move a role through the stages that reflect its current status.
          </p>
          <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {stages.map((stage, index) => (
              <li key={stage} className="rounded-xl border border-[#dce5df] bg-white p-5">
                <span className="text-xs font-semibold text-emerald-800">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-2 font-semibold">{stage}</h3>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-16 grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-[#dce5df] bg-white p-6">
            <h2 className="text-lg font-semibold">Keep role details together</h2>
            <p className="mt-3 leading-7 text-[#526077]">
              Store the role, company, location, job link, notes, and next step with an application.
            </p>
          </div>
          <div className="rounded-xl border border-[#dce5df] bg-white p-6">
            <h2 className="text-lg font-semibold">Track interviews and follow-ups</h2>
            <p className="mt-3 leading-7 text-[#526077]">
              Record interview rounds and dates, and keep follow-up timing and drafts organized.
            </p>
          </div>
          <div className="rounded-xl border border-[#dce5df] bg-white p-6">
            <h2 className="text-lg font-semibold">Connect a resume to a role</h2>
            <p className="mt-3 leading-7 text-[#526077]">
              Link a resume version to an application and continue to the tailoring workflow when
              available.
            </p>
          </div>
        </section>

        <nav
          aria-label="Related career tools"
          className="mt-12 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold"
        >
          <Link href="/" className="underline underline-offset-4">
            Build a resume
          </Link>
          <Link href="/ai-resume-tailor" className="underline underline-offset-4">
            Learn about AI resume tailoring
          </Link>
        </nav>
      </article>
    </main>
  );
}
