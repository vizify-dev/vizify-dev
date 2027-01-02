import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  CircleAlert,
  FileCheck2,
  ListChecks,
  ScanSearch,
} from "lucide-react";
import PublicMarketingLayout from "@/components/PublicMarketingLayout";
import TruMascot from "@/components/TruMascot";

const CANONICAL = "https://www.vizify.dev/ats-resume-check";
const DESCRIPTION =
  "Check resume structure and exported PDF readability in Vizify. Review selectable text, reading order, contact details, headings, dates, and layout.";

export const metadata: Metadata = {
  title: "ATS Resume Checker: Check Resume Readiness",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "ATS Resume Checker: Check Resume Readiness | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [{ url: "/images/vizify-logo-mark.png", width: 517, height: 517, alt: "Vizify logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "ATS Resume Checker: Check Resume Readiness | Vizify",
    description: DESCRIPTION,
    images: ["/images/vizify-logo-mark.png"],
  },
};

const sampleChecks = [
  {
    label: "Standard section headings",
    detail: "Summary, Experience, Skills, Education",
    status: "pass",
  },
  {
    label: "Single-column layout",
    detail: "Resume content follows one reading column",
    status: "pass",
  },
  { label: "No tables or text boxes", detail: "Ordinary text elements detected", status: "pass" },
  {
    label: "Hidden text and keyword stuffing",
    detail: "No obvious repeated or hidden text",
    status: "pass",
  },
  { label: "Consistent dates", detail: "Mixed date formats need a quick review", status: "review" },
  { label: "Exported PDF checks", detail: "Run after exporting a PDF", status: "pending" },
] as const;

const faqs = [
  {
    question: "Does an ATS check guarantee that my resume will pass?",
    answer:
      "No. Vizify can check common structure and PDF issues, but each employer configures applicant tracking software differently. A check is guidance, not a guarantee.",
  },
  {
    question: "Does Vizify check the PDF I export?",
    answer:
      "The readiness workflow includes checks for selectable text, reading order, contact details, and page count after PDF export.",
  },
  {
    question: "Are job keyword checks part of the ATS check?",
    answer:
      "Keyword comparison is available in the resume tailoring workflow when you provide a job description. It reflects text matches and does not predict an employer's decision.",
  },
];

export default function AtsResumeCheckPage() {
  return (
    <PublicMarketingLayout>
      <div className="viz-hero-mesh relative overflow-hidden pb-14 pt-12 sm:pb-20 sm:pt-16 lg:pt-20">
        <div className="relative mx-auto grid max-w-[1180px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-10">
          <section className="public-scroll-reveal max-w-[590px]">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#2563EB]/15 bg-white/75 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#245B6C] shadow-sm">
              <span className="size-2 rounded-full bg-[#22A06B]" /> Resume readiness check
            </p>
            <h1
              className="mt-6 text-[clamp(2.5rem,7vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.045em] text-[#0B1220]"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              Check your resume’s <em className="text-[#276EF1]">ATS readiness.</em>
            </h1>
            <p className="mt-5 max-w-[48ch] text-[16px] leading-7 text-[#526077] sm:text-lg sm:leading-8">
              Find common structure issues, review the reading order of your exported PDF, and see
              what to fix before you send your resume.
            </p>
            <div className="mt-8 flex flex-col items-start gap-4 min-[400px]:flex-row min-[400px]:items-center">
              <Link
                href="/editor"
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-6 text-sm font-bold text-white shadow-[0_12px_26px_-14px_rgba(11,18,32,0.55)] transition hover:-translate-y-0.5 hover:bg-[#1E293B] min-[400px]:w-auto"
              >
                Check my resume{" "}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <span className="text-xs font-medium text-[#64748B]">
                No ATS outcome is guaranteed.
              </span>
            </div>
          </section>

          <section
            aria-label="Sample ATS readiness report"
            className="public-scroll-reveal min-w-0 lg:pl-2"
          >
            <div className="relative mx-auto max-w-[590px] rounded-[26px] border border-[#0B1220]/10 bg-white/90 p-3 shadow-[0_28px_80px_-38px_rgba(30,64,112,0.4)] backdrop-blur-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#0B1220]/[0.07] px-2 pb-4 sm:px-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-[#0B1220]">Resume readiness</p>
                    <span className="rounded-full border border-[#276EF1]/20 bg-[#276EF1]/[0.06] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#276EF1]">
                      Sample
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Jordan Lee · Product Designer resume
                  </p>
                </div>
                <span className="rounded-full bg-[#E9F7EF] px-3 py-1.5 text-xs font-semibold text-[#16764B]">
                  4 of 5 content checks pass
                </span>
              </div>

              <ul
                className="mt-2 divide-y divide-[#0B1220]/[0.06]"
                aria-label="Sample check results"
              >
                {sampleChecks.map((item) => (
                  <li key={item.label} className="flex min-w-0 items-start gap-3 px-2 py-3 sm:px-3">
                    <span
                      className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg ${
                        item.status === "pass"
                          ? "bg-[#E9F7EF] text-[#16764B]"
                          : item.status === "review"
                            ? "bg-[#FFF3DB] text-[#9A5B00]"
                            : "bg-[#EFF4FA] text-[#64748B]"
                      }`}
                    >
                      {item.status === "pass" ? (
                        <Check className="size-4" />
                      ) : item.status === "review" ? (
                        <CircleAlert className="size-4" />
                      ) : (
                        <FileCheck2 className="size-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold leading-5 text-[#172737]">
                        {item.label}
                      </span>
                      <span className="mt-0.5 block text-xs leading-5 text-[#64748B]">
                        {item.detail}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 pt-1 text-[10px] font-bold uppercase tracking-[0.08em] ${
                        item.status === "pass"
                          ? "text-[#16764B]"
                          : item.status === "review"
                            ? "text-[#9A5B00]"
                            : "text-[#64748B]"
                      }`}
                    >
                      {item.status === "pass"
                        ? "Pass"
                        : item.status === "review"
                          ? "Review"
                          : "Pending"}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="px-2 pb-1 pt-3 text-[11px] leading-5 text-[#64748B] sm:px-3">
                Sample results only. PDF checks run after export; results depend on your resume.
              </p>
            </div>
          </section>
        </div>
      </div>

      <section className="public-scroll-reveal mx-auto max-w-[1180px] px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
            A simple review
          </p>
          <h2
            className="mt-3 text-3xl font-normal tracking-[-0.035em] text-[#0B1220] sm:text-4xl"
            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
          >
            How the ATS check works
          </h2>
        </div>
        <ol className="mt-7 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: ScanSearch,
              title: "Build or import",
              body: "Start with your resume in the editor or import a supported file.",
            },
            {
              icon: ListChecks,
              title: "Review the checks",
              body: "Inspect section headings, dates, layout, and text handling.",
            },
            {
              icon: CalendarCheck2,
              title: "Export and verify",
              body: "Export a PDF to check selectable text, reading order, and contact details.",
            },
          ].map(({ icon: Icon, title, body }, index) => (
            <li
              key={title}
              className="rounded-2xl border border-[#0B1220]/[0.08] bg-white p-5 shadow-[0_10px_35px_-28px_rgba(11,18,32,0.35)] sm:p-6"
            >
              <span className="inline-flex size-11 items-center justify-center rounded-xl bg-[#EAF2FF] text-[#276EF1]">
                <Icon className="size-5" />
              </span>
              <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#64748B]">
                Step 0{index + 1}
              </p>
              <h3 className="mt-1.5 text-lg font-bold tracking-tight text-[#0B1220]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#526077]">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="public-scroll-reveal border-y border-[#0B1220]/[0.06] bg-white/65">
        <div className="mx-auto grid max-w-[1180px] gap-7 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[0.72fr_1.28fr] lg:items-start lg:px-10">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
              What gets checked
            </p>
            <h2
              className="mt-3 text-3xl font-normal tracking-[-0.035em] text-[#0B1220] sm:text-4xl"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              A clear checklist, with the reason for each result.
            </h2>
            <p className="mt-4 max-w-[48ch] text-sm leading-7 text-[#526077]">
              Resume checks flag common content and layout issues. PDF checks stay pending until you
              export a PDF.
            </p>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#0B1220]/[0.08] bg-white shadow-[0_20px_54px_-38px_rgba(11,18,32,0.4)]">
            <div className="flex items-center justify-between gap-3 border-b border-[#0B1220]/[0.07] px-4 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 items-center justify-center rounded-lg bg-[#EAF2FF] text-[#276EF1]">
                  <ListChecks className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#0B1220]">Sample readiness checklist</h3>
                  <p className="text-xs text-[#64748B]">
                    Example resume · results are illustrative
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#276EF1]/20 bg-[#276EF1]/[0.06] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#276EF1]">
                Sample
              </span>
            </div>
            <ul className="divide-y divide-[#0B1220]/[0.06] px-4 sm:px-6">
              {sampleChecks.map((item) => (
                <li key={item.label} className="flex items-start gap-3 py-3.5">
                  {item.status === "pass" ? (
                    <Check className="mt-0.5 size-4 shrink-0 text-[#16764B]" />
                  ) : item.status === "review" ? (
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-[#B56B00]" />
                  ) : (
                    <FileCheck2 className="mt-0.5 size-4 shrink-0 text-[#64748B]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#172737]">{item.label}</p>
                    <p className="mt-0.5 text-xs leading-5 text-[#64748B]">{item.detail}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${item.status === "pass" ? "bg-[#E9F7EF] text-[#16764B]" : item.status === "review" ? "bg-[#FFF3DB] text-[#9A5B00]" : "bg-[#EFF4FA] text-[#64748B]"}`}
                  >
                    {item.status === "pass"
                      ? "Pass"
                      : item.status === "review"
                        ? "Review"
                        : "Pending"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="public-scroll-reveal mx-auto max-w-[1180px] px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="grid gap-7 lg:grid-cols-[0.72fr_1.28fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
              One practical fix
            </p>
            <h2
              className="mt-3 text-3xl font-normal tracking-[-0.035em] text-[#0B1220] sm:text-4xl"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              Make dates easier to scan.
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#526077]">
              Mixed date formats can be flagged by the consistency check. Use one recognizable
              format across work and education.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E9C98B] bg-[#FFFAF0] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#9A5B00]">
                <CircleAlert className="size-4" /> Before · review
              </div>
              <p className="mt-5 text-sm font-semibold text-[#172737]">Experience dates</p>
              <p className="mt-2 rounded-lg border border-[#E9C98B]/70 bg-white/75 px-3 py-3 font-mono text-xs leading-6 text-[#526077]">
                2020 - Jan 2022
                <br />
                Jan 2022 to Mar 2024
              </p>
              <p className="mt-3 text-xs leading-5 text-[#7B5B2A]">
                Two different date styles appear in the sample.
              </p>
            </div>
            <div className="rounded-2xl border border-[#9AD6B1] bg-[#F1FBF5] p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#16764B]">
                <Check className="size-4" /> After · consistent
              </div>
              <p className="mt-5 text-sm font-semibold text-[#172737]">Experience dates</p>
              <p className="mt-2 rounded-lg border border-[#B8E5C8] bg-white/80 px-3 py-3 font-mono text-xs leading-6 text-[#526077]">
                Jan 2020 to Jan 2022
                <br />
                Jan 2022 to Mar 2024
              </p>
              <p className="mt-3 text-xs leading-5 text-[#3B7553]">
                Same readable format on both entries.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="public-scroll-reveal border-t border-[#0B1220]/[0.06] bg-white/65">
        <div className="mx-auto max-w-[980px] px-5 py-12 sm:px-8 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
              Questions
            </p>
            <h2
              className="mt-3 text-3xl font-normal tracking-[-0.035em] text-[#0B1220] sm:text-4xl"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              A few things to know.
            </h2>
          </div>
          <div className="mt-6 divide-y divide-[#0B1220]/[0.08] border-y border-[#0B1220]/[0.08]">
            {faqs.map((faq) => (
              <article key={faq.question} className="py-5 sm:py-6">
                <h3 className="text-base font-bold tracking-tight text-[#0B1220]">
                  {faq.question}
                </h3>
                <p className="mt-2 max-w-3xl text-sm leading-7 text-[#526077]">{faq.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="public-scroll-reveal px-5 py-12 sm:px-8 sm:py-16">
        <div className="relative mx-auto flex max-w-[1180px] flex-col items-start gap-6 overflow-hidden rounded-[28px] bg-[#080E1A] px-6 py-8 text-white shadow-[0_24px_70px_-42px_rgba(8,14,26,0.75)] sm:px-10 sm:py-10 md:flex-row md:items-center md:justify-between md:gap-10">
          <div className="relative z-10 max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7DD3FC]">
              Build with confidence
            </p>
            <h2
              className="mt-3 text-3xl font-normal leading-tight tracking-[-0.035em] sm:text-4xl"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              Review the details. Keep the final say.
            </h2>
            <p className="mt-3 max-w-[52ch] text-sm leading-6 text-[#CBD5E1]">
              Open your resume in Vizify and see the checks alongside the work.
            </p>
          </div>
          <div className="relative z-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center md:mr-24">
            <Link
              href="/editor"
              className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[#0B1220] transition hover:-translate-y-0.5 hover:bg-[#EFF4FF] sm:w-auto"
            >
              Open resume editor{" "}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <TruMascot
            pose="success"
            className="absolute -bottom-12 right-28 hidden h-40 w-36 opacity-80 lg:block"
          />
        </div>
      </section>
    </PublicMarketingLayout>
  );
}
