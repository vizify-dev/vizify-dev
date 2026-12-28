"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRight, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Logo from "@/components/Logo";
import AuthButton from "@/components/AuthButton";
import { useUser } from "@/app/hooks/useUser";
import { listProjects } from "@/lib/cloud";

export type VizifyView =
  "home" | "templates" | "studio" | "jobs" | "tracker" | "practice" | "offers";

type HeaderView = "resume" | "tailor" | "board";
type HeaderAction = HeaderView | "home" | "how";

interface VizifyTopBarProps {
  activeView?: HeaderView;
  variant?: "resume" | "landing";
  onNavigate: (view: "home" | "resume" | "board") => void;
  onHowItWorks?: () => void;
  onStartResume?: () => void;
}

const RESUME_NAV_ITEMS: { id: HeaderAction; label: string }[] = [
  { id: "resume", label: "Resume" },
  { id: "tailor", label: "Tailor" },
  { id: "board", label: "Job Board" },
];

const LANDING_NAV_ITEMS: { id: HeaderAction; label: string }[] = [
  { id: "home", label: "Builder" },
  { id: "how", label: "How it works" },
  { id: "board", label: "Job Board" },
];

export function VizifyTopBar({
  activeView,
  variant = "resume",
  onNavigate,
  onHowItWorks,
  onStartResume,
}: VizifyTopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pendingTailorRef = useRef(false);
  const router = useRouter();
  const { user, loading: userLoading } = useUser();
  const [resumeLink, setResumeLink] = useState({ userId: "", href: "/editor" });
  const activeResumeHref = user?.id === resumeLink.userId ? resumeLink.href : "/editor";
  const activeProjectId =
    user?.id === resumeLink.userId ? resumeLink.href.match(/^\/editor\/([^?]+)/)?.[1] : undefined;
  const pathname = usePathname();
  const navItems = variant === "landing" ? LANDING_NAV_ITEMS : RESUME_NAV_ITEMS;
  const returnPath = pathname || "/start";
  const signInHref = `/sign-in?next=${encodeURIComponent(returnPath)}&returnTo=${encodeURIComponent(returnPath)}`;
  const tailorTarget = activeProjectId ? `/tailor?projectId=${activeProjectId}` : "/tailor";
  const tailorSignInHref = `/sign-in?${new URLSearchParams({
    next: tailorTarget,
    returnTo: returnPath,
    reason: "tailor_requires_sign_in",
  }).toString()}`;

  const handleTailorJob = () => {
    setMobileOpen(false);
    if (userLoading) {
      pendingTailorRef.current = true;
      return;
    }
    if (!user) {
      router.push(tailorSignInHref);
      return;
    }
    router.push(tailorTarget);
  };

  useEffect(() => {
    if (!user) return;

    let active = true;
    void listProjects(user.id)
      .then((projects) => {
        if (!active) return;
        const resume = projects
          .filter((project) => project.view === "resume")
          .sort((a, b) => Date.parse(b.updatedAt ?? "") - Date.parse(a.updatedAt ?? ""))[0];
        setResumeLink({
          userId: user.id,
          href: resume ? `/editor/${encodeURIComponent(resume.id)}` : "/editor",
        });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!pendingTailorRef.current || userLoading) return;
    pendingTailorRef.current = false;
    if (user) router.push(tailorTarget);
    else router.push(tailorSignInHref);
  }, [router, tailorSignInHref, tailorTarget, user, userLoading]);

  const handleNav = (view: HeaderAction) => {
    setMobileOpen(false);
    if (view === "tailor") {
      handleTailorJob();
    } else if (view === "how") {
      onHowItWorks?.();
    } else {
      onNavigate(view);
    }
  };

  return (
    <header className="no-print relative sticky top-0 z-40 border-b border-[#0B1220]/[0.08] bg-[#EFF7FF]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1260px] items-center justify-between gap-3 px-5 sm:px-8 lg:gap-6 lg:px-10">
        <button
          type="button"
          aria-label="Vizify home"
          onClick={() => handleNav("home")}
          className="inline-flex shrink-0 items-center whitespace-nowrap cursor-pointer focus:outline-none"
        >
          <Logo size="md" />
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden h-full items-center gap-5 lg:flex lg:gap-8"
        >
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex h-full items-center px-0.5 text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#245B6C] ${
                  active ? "font-semibold text-[#0B1220]" : "text-[#526077] hover:text-[#0B1220]"
                }`}
              >
                {item.label}
                {active ? (
                  <motion.span
                    layoutId="viz-topbar-underline"
                    transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-[#245B6C]"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {userLoading && variant !== "landing" ? (
            <span aria-hidden="true" className="hidden h-10 w-[230px] lg:block" />
          ) : user && variant !== "landing" ? (
            <>
              <Link
                href="/dashboard"
                className="hidden min-h-[42px] items-center rounded-full px-4 text-[14px] font-medium text-[#526077] transition-colors hover:bg-white/75 hover:text-[#0B1220] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C] lg:inline-flex"
              >
                My Resumes
              </Link>
              <AuthButton
                user={user}
                onSignOut={() => {}}
                appearance="light"
                activeResumeHref={activeResumeHref}
              />
            </>
          ) : variant !== "landing" ? (
            <Link
              href={signInHref}
              className="hidden rounded-lg px-3 py-2 text-[14px] font-medium text-[#526077] transition-colors hover:bg-white/70 hover:text-[#0B1220] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C] lg:inline-flex"
            >
              Sign in
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              if (variant === "landing") onStartResume?.();
              else handleTailorJob();
            }}
            className="hidden min-h-10 items-center justify-center gap-2 rounded-full bg-[#0B1220] px-5 text-[13px] font-semibold text-white shadow-sm transition hover:-translate-y-px hover:bg-[#1E293B] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C] lg:inline-flex"
          >
            <span>{variant === "landing" ? "Build my resume" : "Tailor a job"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="header-navigation-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
            style={{ outline: "none" }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#0B1220] hover:bg-[#F2F4FA] cursor-pointer lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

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
            <div className="space-y-1 px-4 py-4">
              {navItems.map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={`w-full flex items-center justify-between rounded-lg px-3.5 py-2.5 text-[15px] text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[#EAF3F7] font-semibold text-[#0B1220]"
                        : "font-medium text-[#526077] hover:bg-[#F7F8FC] hover:text-[#0B1220]"
                    }`}
                  >
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {variant !== "landing" ? (
                <>
                  {user ? (
                    <Link
                      href="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className="mt-1 flex min-h-11 w-full items-center rounded-lg px-3.5 text-[15px] font-medium text-[#526077] transition-colors hover:bg-[#F7F8FC] hover:text-[#0B1220]"
                    >
                      My Resumes
                    </Link>
                  ) : null}
                  {!user && !userLoading ? (
                    <Link
                      href={signInHref}
                      onClick={() => setMobileOpen(false)}
                      className="mt-1 flex min-h-11 w-full items-center rounded-lg px-3.5 text-[15px] font-medium text-[#526077] transition-colors hover:bg-[#F7F8FC] hover:text-[#0B1220]"
                    >
                      Sign in
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleTailorJob();
                    }}
                    className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-4 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C]"
                  >
                    <span>Tailor a job</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onStartResume?.();
                  }}
                  className="mt-2 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0B1220] px-4 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C]"
                >
                  <span>Build my resume</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
