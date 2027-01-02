import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, FileCheck2, FileText, Sparkles } from "lucide-react";
import PublicMarketingLayout from "@/components/PublicMarketingLayout";

const CANONICAL = "https://www.vizify.dev/help";
const DESCRIPTION =
  "Find help for Vizify resume imports, ATS readiness checks, AI tailoring, exports, local drafts, cloud projects, and the Job Tracker Board.";

export const metadata: Metadata = {
  title: "Vizify Help: Resume Builder, ATS Checks & Accounts",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Vizify Help: Resume Builder, ATS Checks & Accounts | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [{ url: "/images/vizify-logo-mark.png", width: 517, height: 517, alt: "Vizify logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vizify Help: Resume Builder, ATS Checks & Accounts | Vizify",
    description: DESCRIPTION,
    images: ["/images/vizify-logo-mark.png"],
  },
};

const guides = [
  {
    href: "/resume-builder",
    title: "Build or import a resume",
    description: "Start with a role template, edit your resume, preview it, and export your files.",
    Icon: FileText,
  },
  {
    href: "/ats-resume-check",
    title: "Check ATS readiness",
    description:
      "Learn what the resume and exported PDF checks review, and what their results mean.",
    Icon: FileCheck2,
  },
  {
    href: "/ats-resume-tailoring",
    title: "Tailor a resume to a job",
    description: "Compare resume text with a job description and review suggested edits yourself.",
    Icon: Sparkles,
  },
  {
    href: "/job-board",
    title: "Track applications",
    description: "Organize roles you found, application stages, interviews, notes, and follow-ups.",
    Icon: BriefcaseBusiness,
  },
];

const faqs = [
  {
    question: "Where are guest resume drafts saved?",
    answer:
      "Guest projects are stored in browser storage on that device. Signed-in projects can sync through the cloud project service.",
  },
  {
    question: "Which files can I import?",
    answer:
      "Vizify supports PDF, DOCX, TXT, and Markdown resume imports. Original-layout parsing for PDF or DOCX depends on the configured parser service.",
  },
  {
    question: "Why can’t I open AI Tailor or the Job Tracker Board?",
    answer:
      "Both features require sign-in. AI Tailor is also available only when enabled for the deployment.",
  },
  {
    question: "Does Vizify list jobs?",
    answer:
      "No. The Job Tracker Board organizes roles and applications you bring to it; it is not a job listings service.",
  },
];

export default function HelpPage() {
  return (
    <PublicMarketingLayout>
      <section className="viz-hero-mesh px-5 pb-14 pt-12 sm:px-8 sm:pb-16 sm:pt-16 lg:px-10 lg:py-20">
        <div className="mx-auto max-w-[1114px]">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#2563EB]/15 bg-white/75 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#245B6C] shadow-sm">
            <span className="size-2 rounded-full bg-[#22A06B]" /> Help and Contact
          </p>
          <h1
            className="public-scroll-reveal mt-6 max-w-3xl text-[clamp(2.5rem,7vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.045em] text-[#0B1220]"
            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
          >
            How can we <em className="text-[#276EF1]">help?</em>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-[#526077] sm:text-lg sm:leading-8">
            Find guidance for building and checking a resume, tailoring it to a role, or keeping
            applications organized. If you still need help, contact the Vizify support team.
          </p>
        </div>
      </section>

      <section className="bg-[#F7F8FC] px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="mx-auto max-w-[1114px]">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
            Browse help by topic
          </p>
          <h2
            className="mt-3 text-3xl tracking-tight text-[#0B1220] sm:text-4xl"
            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
          >
            Go straight to the guide you need.
          </h2>
          <ul className="mt-7 grid gap-4 sm:grid-cols-2">
            {guides.map(({ href, title, description, Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="group flex h-full items-start gap-4 rounded-2xl border border-[#0B1220]/10 bg-white p-5 shadow-[0_16px_32px_-28px_rgba(11,18,32,0.35)] transition hover:-translate-y-0.5 hover:border-[#276EF1]/40 sm:p-6"
                >
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EAF1FF] text-[#276EF1]">
                    <Icon className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 font-bold text-[#0B1220]">
                      {title}
                      <ArrowRight className="size-4 shrink-0 text-[#276EF1] transition-transform group-hover:translate-x-1" />
                    </span>
                    <span className="mt-2 block text-sm leading-6 text-[#526077]">
                      {description}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="mx-auto max-w-[900px]">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
            Common questions
          </p>
          <h2
            className="mt-3 text-3xl tracking-tight text-[#0B1220] sm:text-4xl"
            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
          >
            A few things to know.
          </h2>
          <div className="mt-6 divide-y divide-[#0B1220]/10 border-y border-[#0B1220]/10">
            {faqs.map(({ question, answer }) => (
              <article key={question} className="py-5">
                <h3 className="text-sm font-bold text-[#0B1220]">{question}</h3>
                <p className="mt-2 text-sm leading-6 text-[#526077]">{answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#F7F8FC] px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="mx-auto flex max-w-[1114px] flex-col gap-5 rounded-[26px] bg-[#080E1A] p-7 text-white shadow-[0_28px_60px_-35px_rgba(11,18,32,0.7)] sm:p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7DD3FC]">
              Still need a hand?
            </p>
            <h2
              className="mt-3 text-3xl tracking-tight sm:text-4xl"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              Contact Vizify support.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#CBD5E1]">
              Send your question to our support email.
            </p>
          </div>
          <a
            href="mailto:support@vizify.dev"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[#0B1220] transition hover:bg-[#EAF1FF]"
          >
            Email support <ArrowRight className="size-4" />
          </a>
        </div>
      </section>
    </PublicMarketingLayout>
  );
}
