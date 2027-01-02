import type { Metadata } from "next";
import Link from "next/link";
import { Bug, ShieldAlert } from "lucide-react";
import BugReportForm from "@/components/BugReportForm";
import PublicMarketingLayout from "@/components/PublicMarketingLayout";

const CANONICAL = "https://www.vizify.dev/report-a-bug";
const DESCRIPTION =
  "Describe a problem you found on Vizify and prepare a detailed bug report for the support team.";

export const metadata: Metadata = {
  title: "Report a Bug | Vizify",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  robots: { index: false, follow: true },
};

export default function ReportBugPage() {
  return (
    <PublicMarketingLayout>
      <section className="viz-hero-mesh px-5 pb-12 pt-12 sm:px-8 sm:pb-14 sm:pt-16 lg:px-10 lg:py-20">
        <div className="mx-auto grid max-w-[1114px] items-center gap-8 md:grid-cols-[1fr_auto] md:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#2563EB]/15 bg-white/75 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#245B6C] shadow-sm">
              <Bug className="size-3.5" /> Feedback for Vizify
            </p>
            <h1
              className="public-scroll-reveal mt-6 max-w-3xl text-[clamp(2.5rem,7vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.045em] text-[#0B1220]"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              Found a bug? <em className="text-[#276EF1]">Tell us what happened.</em>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-[#526077] sm:text-lg sm:leading-8">
              A clear description helps us understand and reproduce the problem. Add the steps you
              took and what you expected to happen.
            </p>
          </div>
          <div className="hidden size-24 items-center justify-center rounded-[28px] border border-[#276EF1]/10 bg-white/80 text-[#276EF1] shadow-[0_20px_60px_-35px_rgba(39,110,241,0.5)] md:flex">
            <Bug className="size-10" />
          </div>
        </div>
      </section>

      <section className="bg-[#F7F8FC] px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
        <div className="mx-auto grid max-w-[1114px] gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
          <div className="public-scroll-reveal rounded-[24px] border border-[#0B1220]/10 bg-white p-5 shadow-[0_24px_60px_-45px_rgba(11,18,32,0.45)] sm:p-8">
            <h2 className="text-xl font-bold text-[#0B1220]">Bug report details</h2>
            <p className="mt-2 text-sm leading-6 text-[#64748B]">
              Fields marked with an asterisk are required.
            </p>
            <div className="mt-6">
              <BugReportForm />
            </div>
          </div>
          <aside className="rounded-2xl border border-[#2563EB]/10 bg-[#EAF1FF]/60 p-5 sm:p-6">
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white text-[#276EF1]">
              <ShieldAlert className="size-5" />
            </span>
            <h2 className="mt-4 text-base font-bold text-[#0B1220]">
              Please leave out sensitive information
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#526077]">
              Don’t include passwords, sign-in codes, or private resume details. A short description
              and steps to reproduce are usually enough to get started.
            </p>
            <p className="mt-5 border-t border-[#0B1220]/10 pt-4 text-sm leading-6 text-[#526077]">
              Need help with a product question instead? Visit{" "}
              <Link
                className="font-semibold text-[#2459C4] underline underline-offset-4"
                href="/help"
              >
                Help and Contact
              </Link>
              .
            </p>
          </aside>
        </div>
      </section>
    </PublicMarketingLayout>
  );
}
