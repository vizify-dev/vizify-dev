import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, CircleAlert, FileCheck2, Sparkles } from "lucide-react";
import PublicMarketingLayout from "@/components/PublicMarketingLayout";

export type PublicFeaturePageProps = {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  cta: string;
  ctaHref: string;
  note?: string;
  visualTitle: string;
  visualSubtitle: string;
  image?: { src: string; alt: string; caption: string };
  visualItems: { title: string; detail: string; status?: "pass" | "review" | "pending" }[];
  steps: { title: string; body: string }[];
  checkTitle: string;
  checks: { title: string; detail: string; status: "pass" | "review" | "pending" }[];
  exampleTitle: string;
  exampleDescription: string;
  beforeLabel: string;
  before: string[];
  afterLabel: string;
  after: string[];
  faqs: { question: string; answer: string }[];
};

const statusStyles = {
  pass: { label: "Pass", color: "text-[#16764B]", bg: "bg-[#E9F7EF]" },
  review: { label: "Review", color: "text-[#9A5B00]", bg: "bg-[#FFF3DB]" },
  pending: { label: "Pending", color: "text-[#64748B]", bg: "bg-[#EFF4FA]" },
} as const;

function ResultIcon({ status = "pass" }: { status?: "pass" | "review" | "pending" }) {
  if (status === "review") return <CircleAlert className="size-4" />;
  if (status === "pending") return <FileCheck2 className="size-4" />;
  return <Check className="size-4" />;
}

export default function PublicFeaturePage(props: PublicFeaturePageProps) {
  const checks = props.checks.slice(0, 5);

  return (
    <PublicMarketingLayout>
      <section className="viz-hero-mesh relative overflow-hidden px-5 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:px-10 lg:pt-20">
        <div className="mx-auto grid max-w-[1180px] items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          <div className="public-scroll-reveal max-w-[590px]">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#2563EB]/15 bg-white/75 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#245B6C] shadow-sm">
              <span className="size-2 rounded-full bg-[#22A06B]" /> {props.eyebrow}
            </p>
            <h1
              className="mt-6 text-[clamp(2.5rem,7vw,4.5rem)] font-normal leading-[1.02] tracking-[-0.045em] text-[#0B1220]"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              {props.title}
            </h1>
            <p className="mt-5 max-w-[48ch] text-base leading-7 text-[#526077] sm:text-lg sm:leading-8">
              {props.description}
            </p>
            <Link
              href={props.ctaHref}
              className="group mt-8 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-6 text-sm font-bold text-white shadow-[0_12px_26px_-14px_rgba(11,18,32,0.55)] transition hover:-translate-y-0.5 hover:bg-[#1E293B] min-[400px]:w-auto"
            >
              {props.cta}{" "}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
            {props.note ? (
              <p className="mt-4 text-xs leading-5 text-[#64748B]">{props.note}</p>
            ) : null}
          </div>

          <section
            aria-label={`${props.visualTitle} sample`}
            className="public-scroll-reveal min-w-0 lg:pl-2"
          >
            <div className="mx-auto max-w-[590px] overflow-hidden rounded-[26px] border border-[#0B1220]/10 bg-white/90 shadow-[0_28px_80px_-38px_rgba(30,64,112,0.4)]">
              <div className="flex items-start justify-between gap-3 border-b border-[#0B1220]/[0.07] px-5 py-4 sm:px-6">
                <div>
                  <p className="text-sm font-bold text-[#0B1220]">{props.visualTitle}</p>
                  <p className="mt-1 text-xs text-[#64748B]">{props.visualSubtitle}</p>
                </div>
                <span className="shrink-0 rounded-full border border-[#276EF1]/20 bg-[#276EF1]/[0.06] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#276EF1]">
                  Sample
                </span>
              </div>
              {props.image ? (
                <figure>
                  <Image
                    src={props.image.src}
                    alt={props.image.alt}
                    width={1440}
                    height={1000}
                    className="h-auto w-full"
                    priority
                  />
                  <figcaption className="border-t border-[#0B1220]/[0.07] px-5 py-3 text-xs leading-5 text-[#64748B]">
                    {props.image.caption}
                  </figcaption>
                </figure>
              ) : (
                <ul className="divide-y divide-[#0B1220]/[0.06] px-4 sm:px-5">
                  {props.visualItems.map((item) => {
                    const status = statusStyles[item.status ?? "pass"];
                    return (
                      <li key={item.title} className="flex items-start gap-3 py-4">
                        <span
                          className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg ${status.bg} ${status.color}`}
                        >
                          <ResultIcon status={item.status} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#0B1220]">{item.title}</p>
                          <p className="mt-1 text-xs leading-5 text-[#64748B]">{item.detail}</p>
                        </div>
                        <span
                          className={`ml-auto shrink-0 pt-1 text-[10px] font-bold uppercase ${status.color}`}
                        >
                          {status.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>
      </section>

      <section className="bg-[#F7F8FC] px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-[1114px]">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
            A simple process
          </p>
          <h2
            className="mt-3 text-3xl tracking-tight text-[#0B1220] sm:text-4xl"
            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
          >
            How it works
          </h2>
          <ol className="mt-7 grid gap-4 md:grid-cols-3">
            {props.steps.slice(0, 3).map((step, index) => (
              <li
                key={step.title}
                className="rounded-2xl border border-[#0B1220]/10 bg-white p-6 shadow-[0_16px_32px_-28px_rgba(11,18,32,0.35)]"
              >
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-[#EAF1FF] text-[#276EF1]">
                  <Sparkles className="size-5" />
                </span>
                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#526077]">
                  Step {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2 text-lg font-bold text-[#0B1220]">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#526077]">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-y border-[#0B1220]/[0.06] bg-white px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto grid max-w-[1114px] gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-start">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
              What you can do
            </p>
            <h2
              className="mt-3 text-3xl tracking-tight text-[#0B1220] sm:text-4xl"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              {props.checkTitle}
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#526077]">
              Examples below describe current product behavior. Review suggestions and keep control
              of your final resume or application record.
            </p>
          </div>
          <ul className="overflow-hidden rounded-2xl border border-[#0B1220]/10 bg-white">
            {checks.map((item) => {
              const status = statusStyles[item.status];
              return (
                <li
                  key={item.title}
                  className="flex items-start gap-3 border-b border-[#0B1220]/[0.06] px-4 py-4 last:border-0 sm:px-5"
                >
                  <span
                    className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full ${status.bg} ${status.color}`}
                  >
                    <ResultIcon status={item.status} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B1220]">{item.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[#64748B]">{item.detail}</p>
                  </div>
                  <span
                    className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold uppercase ${status.bg} ${status.color}`}
                  >
                    {status.label}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="bg-[#F7F8FC] px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto grid max-w-[1114px] gap-8 lg:grid-cols-[0.75fr_1.25fr] lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
              A practical example
            </p>
            <h2
              className="mt-3 text-3xl tracking-tight text-[#0B1220] sm:text-4xl"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              {props.exampleTitle}
            </h2>
            <p className="mt-4 text-sm leading-7 text-[#526077]">{props.exampleDescription}</p>
            <p className="mt-3 text-xs leading-5 text-[#64748B]">
              Illustrative example. Verify every detail before using it.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              [props.beforeLabel, props.before, "border-[#F4C574] bg-[#FFFAF1] text-[#8B5700]"],
              [props.afterLabel, props.after, "border-[#9BD7B7] bg-[#F1FBF5] text-[#16764B]"],
            ].map(([label, lines, style]) => (
              <div key={label as string} className={`rounded-2xl border p-5 ${style}`}>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em]">
                  {label as string}
                </p>
                <ul className="mt-4 space-y-2 rounded-xl border border-current/20 bg-white/70 p-3 font-mono text-xs leading-5">
                  {(lines as string[]).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div className="mx-auto max-w-[900px]">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#276EF1]">
            Questions
          </p>
          <h2
            className="mt-3 text-3xl tracking-tight text-[#0B1220] sm:text-4xl"
            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
          >
            A few things to know.
          </h2>
          <div className="mt-6 divide-y divide-[#0B1220]/10 border-y border-[#0B1220]/10">
            {props.faqs.map(({ question, answer }) => (
              <article key={question} className="py-5">
                <h3 className="text-sm font-bold text-[#0B1220]">{question}</h3>
                <p className="mt-2 text-sm leading-6 text-[#526077]">{answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#F7F8FC] px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
        <div className="mx-auto flex max-w-[1114px] flex-col gap-6 rounded-[26px] bg-[#080E1A] p-7 text-white shadow-[0_28px_60px_-35px_rgba(11,18,32,0.7)] sm:p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#7DD3FC]">
              Build with confidence
            </p>
            <h2
              className="mt-3 text-3xl tracking-tight sm:text-4xl"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              Take the next step with Vizify.
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#CBD5E1]">
              Your resume and application decisions stay in your hands.
            </p>
          </div>
          <Link
            href={props.ctaHref}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-[#0B1220] transition hover:bg-[#EAF1FF]"
          >
            {props.cta}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </PublicMarketingLayout>
  );
}
