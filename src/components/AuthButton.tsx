"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import type { User } from "@supabase/supabase-js";
import Button from "@/components/Button";
import { createClient } from "@/lib/supabase/client";

const INPUT =
  "h-[40px] w-full rounded-[8px] border border-line bg-surface px-[12px] text-[14px] text-ink outline-none focus-visible:outline-2 focus-visible:outline-[#276ef1]";

export default function AuthButton({
  user,
  onSignOut,
  activeResumeHref = "/editor",
  projectCount,
  onOpenProjects,
  onQuickSwitch,
  appearance = "dark",
}: {
  user: User | null;
  onSignOut: () => void;
  activeResumeHref?: string;
  projectCount?: number;
  onOpenProjects?: () => void;
  onQuickSwitch?: () => void;
  appearance?: "dark" | "light";
}) {
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 12 });
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useLayoutEffect(() => {
    if (!openMenu) return;

    function positionMenu() {
      const button = accountButtonRef.current;
      const menu = accountMenuRef.current;
      if (!button || !menu) return;

      const buttonRect = button.getBoundingClientRect();
      const menuWidth = Math.min(
        menu.getBoundingClientRect().width || 244,
        Math.max(0, window.innerWidth - 24),
      );
      setMenuPosition({
        top: buttonRect.bottom + 8,
        left: Math.max(
          12,
          Math.min(buttonRect.right - menuWidth, window.innerWidth - menuWidth - 12),
        ),
      });
    }

    positionMenu();
    window.addEventListener("resize", positionMenu);
    window.addEventListener("scroll", positionMenu, true);
    return () => {
      window.removeEventListener("resize", positionMenu);
      window.removeEventListener("scroll", positionMenu, true);
    };
  }, [openMenu]);

  if (user) {
    const displayName =
      (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name) ||
      (typeof user.user_metadata?.name === "string" && user.user_metadata.name) ||
      user.email?.split("@")[0] ||
      "Account";
    const initials =
      displayName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0] ?? "")
        .join("")
        .toUpperCase() || "U";

    return (
      <div>
        <button
          ref={accountButtonRef}
          type="button"
          aria-label="Account menu"
          aria-expanded={openMenu}
          onClick={() => setOpenMenu((value) => !value)}
          className={`flex h-[42px] max-w-[220px] cursor-pointer items-center gap-[9px] rounded-full px-[10px] text-left text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C] ${appearance === "light" ? "border border-[#0B1220]/10 bg-white/80 text-[#0B1220] shadow-sm hover:border-[#245B6C]/25 hover:bg-white" : "border border-white/10 bg-white/[0.06] text-white hover:bg-white/[0.1]"}`}
        >
          <span
            className={`grid size-[28px] shrink-0 place-items-center rounded-full text-[11px] font-semibold ${appearance === "light" ? "bg-[#245B6C] text-white" : "bg-white text-black"}`}
          >
            {initials}
          </span>
          {appearance === "light" ? (
            <span className="hidden max-w-[128px] truncate text-[13px] font-semibold min-[480px]:inline">
              {displayName}
            </span>
          ) : null}
          <svg
            viewBox="0 0 16 16"
            className={`size-[14px] shrink-0 ${appearance === "light" ? "text-[#526077]" : "text-white/60"}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
        {openMenu && (
          <div
            ref={accountMenuRef}
            role="menu"
            className="fixed z-[100] w-[244px] max-w-[calc(100%-24px)] overflow-y-auto rounded-[14px] border border-line bg-surface text-ink shadow-[0_14px_38px_-12px_rgba(0,0,0,0.28)]"
            style={menuPosition}
          >
            <div className="border-b border-line px-[14px] py-[12px]">
              <p className="truncate text-[13px] font-semibold text-ink">{displayName}</p>
              <p className="mt-[2px] truncate text-[12px] text-ink3">{user.email}</p>
            </div>
            {onOpenProjects && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenMenu(false);
                  onOpenProjects();
                }}
                className="block w-full cursor-pointer px-[14px] py-[10px] text-left text-[13px] text-ink transition-colors hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none"
              >
                My Resumes{projectCount !== undefined ? ` (${projectCount})` : ""}
              </button>
            )}
            {onQuickSwitch && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpenMenu(false);
                  onQuickSwitch();
                }}
                className="block w-full cursor-pointer px-[14px] py-[10px] text-left text-[13px] text-ink transition-colors hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none"
              >
                Quick switch drawer
              </button>
            )}
            <Link
              href={activeResumeHref}
              role="menuitem"
              onClick={() => setOpenMenu(false)}
              className="block cursor-pointer px-[14px] py-[10px] text-[13px] text-ink transition-colors hover:bg-sunken focus-visible:bg-sunken focus-visible:outline-none"
            >
              Open active resume
            </Link>
            <button
              type="button"
              role="menuitem"
              className="w-full cursor-pointer border-t border-line px-[14px] py-[10px] text-left text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:bg-red-50 focus-visible:outline-none"
              onClick={async () => {
                await supabase.auth.signOut();
                setOpenMenu(false);
                onSignOut();
              }}
            >
              <span className="inline-flex items-center gap-[8px]">
                <svg
                  viewBox="0 0 16 16"
                  className="size-[14px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M6.5 3H3.75A.75.75 0 0 0 3 3.75v8.5c0 .41.34.75.75.75H6.5M9 5l3 3-3 3m3-3H6" />
                </svg>
                Sign out
              </span>
            </button>
          </div>
        )}
      </div>
    );
  }

  function getCallbackUrl() {
    const destination = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", destination || "/");
    callback.searchParams.set("returnTo", destination || "/");
    return callback.toString();
  }

  async function google() {
    setError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: getCallbackUrl() },
    });
    if (error) setError(error.message);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    if (mode === "up") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name }, emailRedirectTo: getCallbackUrl() },
      });
      if (error) setError(error.message);
      else if (data.session) setOpen(false);
      else setInfo("Check your email to confirm your account.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else setOpen(false);
    }
    setBusy(false);
  }

  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Sign in
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/40" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-[16px]">
          <DialogPanel className="w-full max-w-[380px] rounded-[12px] bg-surface p-[24px] shadow-xl">
            <DialogTitle className="mb-[16px] text-[18px] font-semibold text-ink">
              {mode === "in" ? "Sign in to Vizify" : "Create your account"}
            </DialogTitle>

            <Button className="w-full" onClick={google}>
              Continue with Google
            </Button>
            <div className="my-[16px] flex items-center gap-[8px] text-[12px] text-ink3">
              <div className="h-px flex-1 bg-line" /> or <div className="h-px flex-1 bg-line" />
            </div>

            <form onSubmit={submit} className="flex flex-col gap-[10px]">
              {mode === "up" && (
                <input
                  className={INPUT}
                  placeholder="Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}
              <input
                className={INPUT}
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                className={INPUT}
                type="password"
                placeholder="Password (8+ characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {error && <p className="text-[13px] text-red-600">{error}</p>}
              {info && <p className="text-[13px] text-green-700">{info}</p>}
              <Button type="submit" variant="primary" disabled={busy}>
                {mode === "in" ? "Sign in" : "Sign up"}
              </Button>
            </form>

            <button
              type="button"
              className="mt-[12px] w-full text-center text-[13px] text-ink3 hover:text-ink"
              onClick={() => {
                setMode(mode === "in" ? "up" : "in");
                setError("");
                setInfo("");
              }}
            >
              {mode === "in" ? "No account? Sign up" : "Have an account? Sign in"}
            </button>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
