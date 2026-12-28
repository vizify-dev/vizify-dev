"use client";

import { useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Logo from "@/components/Logo";

export type VizifyView =
  "home" | "templates" | "studio" | "jobs" | "tracker" | "practice" | "offers";

interface VizifyTopBarProps {
  activeView: VizifyView;
  dueFollowUpsCount: number;
  onNavigate: (view: VizifyView) => void;
  onOpenStartChooser: () => void;
  onHowItWorks: () => void;
}

const NAV_ITEMS: { id: VizifyView | "how"; label: string }[] = [
  { id: "studio", label: "Builder" },
  { id: "how", label: "How it works" },
  { id: "tracker", label: "Tracker" },
];

export function VizifyTopBar({
  activeView,
  dueFollowUpsCount,
  onNavigate,
  onOpenStartChooser,
  onHowItWorks,
}: VizifyTopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: VizifyView | "how") => {
    setMobileOpen(false);
    if (view === "how") {
      onHowItWorks();
    } else {
      onNavigate(view);
    }
  };

  return (
    <header className="no-print relative sticky top-0 z-40 border-b border-[#0B1220]/[0.08] bg-[#EFF7FF]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1260px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
        {/* Zone 1: Wordmark */}
        <button
          type="button"
          aria-label="Vizify home"
          onClick={() => handleNav("home")}
          className="inline-flex shrink-0 items-center whitespace-nowrap cursor-pointer focus:outline-none"
        >
          <Logo size="md" />
        </button>

        {/* Zone 2: Clean single-line text links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-5 lg:gap-7">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            const showDue = item.id === "tracker" && dueFollowUpsCount > 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-2 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? "text-[#0B1220] font-semibold" : "text-[#526077] hover:text-[#0B1220]"
                }`}
              >
                <span>{item.label}</span>
                {showDue ? (
                  <span className="ml-1.5 text-[12px] font-semibold text-[#B45309] tabular-nums">
                    ({dueFollowUpsCount})
                  </span>
                ) : null}
                {active ? (
                  <motion.span
                    layoutId="viz-topbar-underline"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute inset-x-0 -bottom-[1px] h-[2px] rounded-full bg-[#0B1220]"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenStartChooser();
            }}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#0B1220] px-4 py-2 text-[13px] font-semibold text-white whitespace-nowrap shrink-0 hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <span>Build my resume</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="header-navigation-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            style={{ outline: "none" }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#0B1220] hover:bg-[#F2F4FA] cursor-pointer md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            id="header-navigation-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-5 top-[calc(100%+8px)] w-[min(320px,calc(100vw-40px))] overflow-hidden rounded-2xl border border-[#0B1220]/[0.08] bg-white shadow-[0_18px_50px_-20px_rgba(11,18,32,0.45)] sm:right-8 lg:right-10"
          >
            <div className="px-5 py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active = activeView === item.id;
                const showDue = item.id === "tracker" && dueFollowUpsCount > 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center justify-between rounded-lg px-3.5 py-2.5 text-[15px] text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[#F2F4FA] font-semibold text-[#0B1220]"
                        : "font-medium text-[#526077] hover:bg-[#F7F8FC] hover:text-[#0B1220]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {showDue ? (
                      <span className="text-[12.5px] font-semibold text-[#B45309] tabular-nums">
                        {dueFollowUpsCount} due
                      </span>
                    ) : null}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenStartChooser();
                }}
                className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0B1220] px-4 py-2.5 text-[14px] font-semibold text-white cursor-pointer"
              >
                <span>Build my resume</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
