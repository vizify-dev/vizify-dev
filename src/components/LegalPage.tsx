import PublicMarketingLayout from "@/components/PublicMarketingLayout";

export type LegalSection = { title: string; body: React.ReactNode };

export default function LegalPage({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: React.ReactNode;
  sections: LegalSection[];
}) {
  return (
    <PublicMarketingLayout>
      <article className="mx-auto max-w-[760px] px-5 py-12 text-[#0B1220] sm:px-8 sm:py-16">
        <h1 className="text-[32px] font-semibold text-ink">{title}</h1>
        <p className="mt-1 text-[14px] text-[#64748B]">Last updated: {updated}</p>
        <div className="mt-6 text-[15px] leading-7 text-[#334155]">{intro}</div>
        {sections.map((s, i) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-[20px] font-semibold text-[#0B1220]">
              {i + 1}. {s.title}
            </h2>
            <div className="mt-2 space-y-3 text-[15px] leading-7 text-[#334155] [&_a]:text-[#0B1220] [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6">
              {s.body}
            </div>
          </section>
        ))}
      </article>
    </PublicMarketingLayout>
  );
}
