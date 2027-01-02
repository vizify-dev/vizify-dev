"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import Logo from "@/components/Logo";

const featureLinks = [
  { href: "/resume-builder", label: "Resume Builder" },
  { href: "/ats-resume-check", label: "ATS Check" },
  { href: "/ats-resume-tailoring", label: "AI Tailoring" },
  { href: "/job-board", label: "Job Tracker Board" },
  { href: "/templates", label: "Templates" },
];

export default function PublicSiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#0B1220]/[0.08] bg-[#EFF7FF]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1260px] items-center justify-between gap-3 px-5 sm:px-8 lg:gap-6 lg:px-10">
        <Link href="/" aria-label="Vizify home" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Feature navigation" className="hidden items-center gap-6 lg:flex">
          {featureLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap text-[13px] font-medium text-[#526077] transition-colors hover:text-[#0B1220]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/sign-in"
            className="inline-flex rounded-lg px-1.5 py-2 text-xs font-medium text-[#526077] transition-colors hover:bg-white/70 hover:text-[#0B1220] sm:px-3 sm:text-[14px]"
          >
            Sign in
          </Link>
          <Link
            href="/start"
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full bg-[#0B1220] px-3 text-xs font-semibold text-white shadow-sm transition hover:-translate-y-px hover:bg-[#1E293B] hover:shadow-md sm:min-h-10 sm:gap-2 sm:px-4 sm:text-[13px]"
          >
            Get started <ArrowRight className="size-3.5 sm:size-4" />
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="public-site-mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex size-10 items-center justify-center rounded-lg text-[#0B1220] transition hover:bg-white/75 sm:hidden"
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          id="public-site-mobile-menu"
          aria-label="Mobile feature navigation"
          className="border-t border-[#0B1220]/[0.08] bg-[#F7F8FC] px-5 py-4 sm:hidden"
        >
          <div className="mx-auto grid max-w-[1260px] gap-1">
            {featureLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-medium text-[#334155] hover:bg-white"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#0B1220]/[0.08] pt-3">
              <Link
                href="/sign-in"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#0B1220]/15 px-4 text-sm font-semibold text-[#0B1220]"
              >
                Sign in
              </Link>
              <Link
                href="/start"
                onClick={() => setMenuOpen(false)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#0B1220] px-4 text-sm font-semibold text-white"
              >
                Get started <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
