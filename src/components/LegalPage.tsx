import Link from "next/link";
import Logo from "@/components/Logo";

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
    <div className="min-h-screen bg-sunken">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-[60px] max-w-[760px] items-center justify-between px-6">
          <Link href="/" aria-label="Vizify home">
            <Logo />
          </Link>
          <nav className="flex gap-5 text-[14px] text-ink3">
            <Link href="/privacy" className="hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-ink">
              Terms
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[760px] px-6 py-12">
        <h1 className="text-[32px] font-semibold text-ink">{title}</h1>
        <p className="mt-1 text-[14px] text-ink3">Last updated: {updated}</p>
        <div className="mt-6 text-[15px] leading-7 text-ink">{intro}</div>
        {sections.map((s, i) => (
          <section key={s.title} className="mt-8">
            <h2 className="text-[20px] font-semibold text-ink">
              {i + 1}. {s.title}
            </h2>
            <div className="mt-2 space-y-3 text-[15px] leading-7 text-ink [&_a]:text-ink [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6">
              {s.body}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
