import Link from "next/link";
import Logo from "@/components/Logo";

export default function TemplatesPage() {
  return (
    <main className="min-h-screen bg-sunken">
      <header className="flex h-[64px] items-center border-b border-line bg-surface px-[24px] sm:px-[40px]">
        <Link href="/" aria-label="Vizify home">
          <Logo />
        </Link>
      </header>
      <section className="mx-auto max-w-[1000px] px-[24px] py-[64px]">
        <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#4b62ff]">
          Resume themes
        </p>
        <h1 className="mt-[10px] text-[42px] font-bold tracking-[-0.04em]">Choose your style</h1>
        <p className="mt-[12px] text-[16px] text-ink3">
          Preview themes in the editor. Your resume content stays the same.
        </p>
        <Link
          href="/editor"
          className="mt-[24px] inline-flex h-[48px] items-center rounded-[8px] bg-[#111827] px-[16px] text-[14px] font-bold text-white"
        >
          Open the resume builder
        </Link>
      </section>
    </main>
  );
}