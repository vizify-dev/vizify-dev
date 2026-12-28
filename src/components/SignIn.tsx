"use client";

import Link from "next/link";
import { useState } from "react";
import { Dialog, DialogPanel } from "@headlessui/react";
import Logo from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import { safeNextPath } from "@/lib/safe-next-path";
import { clearGuestModeSession, persistGuestModeSession } from "@/lib/storage";
import { OAUTH_NEXT_COOKIE, OAUTH_RETURN_TO_COOKIE } from "@/lib/oauth-redirect";

const ERROR_CODE_MESSAGES: Record<string, string> = {
  auth_callback_failed: "We couldn't complete sign-in. Please try again.",
  oauth_denied: "Sign-in was canceled. Try again whenever you're ready.",
  oauth_state_expired: "Your sign-in session expired. Please try again.",
};

const REASON_MESSAGES: Record<string, string> = {
  sign_in_required: "Sign in to view and manage your saved resumes.",
  auth_required: "Sign in to open this project.",
  tailor_requires_sign_in: "Sign in to use AI Tailor for a job.",
  project_limit_reached:
    "You have reached the 3-draft guest limit. Sign in to keep your drafts and create more resumes.",
};

const FIELD =
  "h-[48px] w-full rounded-[8px] border border-[#d6e2de] bg-white px-[14px] text-[15px] text-[#0B1220] placeholder:text-[#64748B] " +
  "focus-visible:outline-2 focus-visible:outline-[#245B6C]";

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={18}
      height={18}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
      {off && <path d="M2.5 13.5 13.5 2.5" />}
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" width={18} height={18} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5Z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.2 5.5-4.7 7.2l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.6Z"
      />
      <path
        fill="#FBBC05"
        d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48Z"
      />
    </svg>
  );
}

// Full page load (like the Google flow) instead of router.push: a client-side transition from
// /sign-in mounts Monaco mid-transition and can crash it ("InstantiationService has been disposed").
function goTo(destination: string) {
  window.location.assign(destination);
}

export default function SignIn({
  newProjectIntent = false,
  initialErrorCode,
  reason,
}: {
  newProjectIntent?: boolean;
  initialErrorCode?: string;
  reason?: string;
} = {}) {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const supabase = supabaseConfigured ? createClient() : null;
  const [mode, setMode] = useState<"in" | "up">("in");
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    initialErrorCode
      ? (ERROR_CODE_MESSAGES[initialErrorCode] ?? "Sign-in failed. Please try again.")
      : "",
  );
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const reasonMessage = !error && reason ? (REASON_MESSAGES[reason] ?? null) : null;

  function getDestination() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    if (next) return safeNextPath(next);

    const referrer = document.referrer;
    if (referrer === window.location.origin || referrer.startsWith(`${window.location.origin}/`)) {
      const previous = new URL(referrer);
      if (previous.pathname !== "/sign-in") {
        return safeNextPath(`${previous.pathname}${previous.search}${previous.hash}`);
      }
    }

    return safeNextPath(null);
  }

  function getCloseDestination() {
    const returnTo = new URLSearchParams(window.location.search).get("returnTo");
    return returnTo ? safeNextPath(returnTo) : "/";
  }

  function getCallbackUrl(destination: string) {
    const returnTo = getCloseDestination();
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${OAUTH_NEXT_COOKIE}=${encodeURIComponent(destination)}; Path=/; Max-Age=600; SameSite=Lax${secure}`;
    document.cookie = `${OAUTH_RETURN_TO_COOKIE}=${encodeURIComponent(returnTo)}; Path=/; Max-Age=600; SameSite=Lax${secure}`;

    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", destination);
    callback.searchParams.set("returnTo", returnTo);
    return callback.toString();
  }

  async function google() {
    if (!supabase) return;
    setError("");
    clearGuestModeSession();
    const destination = getDestination();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: getCallbackUrl(destination) },
    });
    if (error) setError(error.message);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError("");
    setInfo("");
    if (newProjectIntent) {
      clearGuestModeSession();
      setBusy(true);
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: getCallbackUrl(getDestination()),
          ...(name.trim() ? { data: { name: name.trim() } } : {}),
        },
      });
      if (error) setError(error.message);
      else setInfo("Check your email for a sign-in link.");
      setBusy(false);
      return;
    }
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    clearGuestModeSession();
    setBusy(true);
    const destination = getDestination();
    if (mode === "up") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name }, emailRedirectTo: getCallbackUrl(destination) },
      });
      if (error) setError(error.message);
      else if (data.session) {
        goTo(destination);
      } else setInfo("Check your email to confirm your account.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else {
        goTo(destination);
      }
    }
    setBusy(false);
  }

  return (
    <Dialog open onClose={() => goTo(getCloseDestination())} className="relative z-50">
      <div className="fixed inset-0 bg-[#EAF3F7]" aria-hidden="true" />

      <div className="fixed inset-0 z-50 grid items-start justify-items-center overflow-y-auto p-[12px] sm:p-[16px] lg:p-[24px]">
        <DialogPanel className="my-auto grid w-full max-w-[900px] overflow-hidden rounded-[18px] border border-[#d6e2de] shadow-[0_36px_100px_-28px_rgba(11,18,32,0.28)] sm:rounded-[22px] md:min-h-[620px] md:grid-cols-[0.72fr_1fr]">
          <section
            className="hidden flex-col bg-[#0B1220] p-5 text-white md:flex md:p-[30px]"
            aria-label="Projects workspace benefits"
          >
            <div className="flex items-center gap-[12px]">
              <Logo onDark />
            </div>
            <h1 className="mt-7 max-w-[340px] font-sans text-[30px] font-semibold leading-[1.15] tracking-[-0.03em] md:mt-[40px] md:text-[34px]">
              Keep every resume in one workspace.
            </h1>
            <ul className="mt-5 space-y-[18px] text-[14px] leading-[1.6] text-white/75 md:mt-[28px]">
              <li>
                <strong className="text-white">Up to 10 projects</strong> — keep master resumes and
                tailored copies organized.
              </li>
              <li>
                <strong className="text-white">Role-specific copies</strong> — tailor each resume
                without overwriting your master.
              </li>
              <li>
                <strong className="text-white">Guest draft transfer</strong> —{" "}
                {newProjectIntent ? (
                  <>Your guest projects carry right into your account when you sign in.</>
                ) : (
                  <>Your local work carries right into your account.</>
                )}
              </li>
            </ul>

            <div className="mt-auto pt-[32px]">
              <p className="border-t border-white/15 pt-[20px] text-[12px] font-medium text-white/55">
                What unlocks after sign-in
              </p>
              <div className="mt-[14px] space-y-[8px]">
                <div className="rounded-[10px] border border-white/10 bg-white/[0.05] px-[14px] py-[12px]">
                  <p className="text-[13px] font-semibold">Software Engineer — Master</p>
                  <p className="mt-[3px] font-mono text-[10px] text-white/50">
                    Master · A4 · Synced
                  </p>
                </div>
                <div className="rounded-[10px] border border-white/10 bg-white/[0.05] px-[14px] py-[12px]">
                  <p className="text-[13px] font-semibold">
                    Full-Stack Engineer — Stripe{" "}
                    <span className="float-right text-[#7DB6AA]">+ New</span>
                  </p>
                  <p className="mt-[3px] font-mono text-[10px] text-white/50">
                    Tailored copy · Ready to export
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section
            className="relative order-1 bg-[#F0F6F3] p-5 text-[#0B1220] sm:p-[32px] md:order-2"
            aria-label="Sign in"
          >
            <Link
              href="/"
              aria-label="Close sign-in"
              onClick={(event) => {
                event.preventDefault();
                goTo(getCloseDestination());
              }}
              className="absolute top-3 right-3 grid size-[36px] place-items-center rounded-full text-[24px] leading-none text-[#526077] hover:bg-[#e2ece8] focus-visible:outline-2 focus-visible:outline-[#245B6C] sm:top-[24px] sm:right-[24px]"
            >
              ×
            </Link>
            <p
              className={`text-[13px] font-medium ${newProjectIntent ? "text-[#245B6C]" : "text-[#526077]"}`}
            >
              {newProjectIntent ? "Create a project" : "Your Vizify workspace"}
            </p>
            <h2
              id="sign-in-title"
              className={`mt-[6px] max-w-[390px] leading-[1.15] tracking-[-0.025em] ${
                newProjectIntent
                  ? "font-sans text-[26px] font-medium sm:text-[28px]"
                  : "font-sans text-[28px] font-semibold sm:text-[32px]"
              }`}
            >
              {mode === "in"
                ? newProjectIntent
                  ? reason === "project_limit_reached"
                    ? "Guest limit reached."
                    : "Sign in to start a new project."
                  : "Sign in to save your work."
                : "Create your free account."}
            </h2>
            {/* Reason banner (neutral — e.g. "sign in to view your resumes") */}
            {reasonMessage && (
              <p className="mt-[12px] rounded-[8px] border border-[#d6e2de] bg-[#eaf3f7] px-[12px] py-[10px] text-[13px] text-[#526077]">
                {reasonMessage}
              </p>
            )}
            {!supabaseConfigured && (
              <p
                role="alert"
                className="mt-[12px] rounded-[8px] border border-amber-200 bg-amber-50 px-[12px] py-[10px] text-[13px] text-amber-900"
              >
                Sign-in is unavailable because Supabase is not configured for this deployment.
              </p>
            )}
            {/* Auth callback error banner */}
            {error && !info && (
              <div
                role="alert"
                aria-live="assertive"
                className="mt-[12px] rounded-[8px] border border-red-200 bg-red-50 px-[12px] py-[10px] text-[13px] text-red-700"
              >
                {error}
              </div>
            )}
            <p className="mt-[12px] max-w-[420px] text-[14px] leading-[1.65] text-[#526077]">
              {newProjectIntent
                ? "Keep a master resume and create tailored copies for each role without overwriting your original."
                : "Your guest draft stays on this device. Sign in to sync your work, manage multiple resumes, and create tailored copies."}
            </p>

            <button
              type="button"
              className={`mt-[24px] flex h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[9px] text-[14px] font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C] sm:gap-[12px] ${"bg-[#0B1220] hover:bg-[#1E293B]"}`}
              onClick={google}
              disabled={!supabaseConfigured}
            >
              <GoogleIcon />
              <span className="whitespace-nowrap">Continue with Google</span>
              <span aria-hidden="true">→</span>
            </button>

            <div className="my-[20px] flex items-center gap-[12px] text-[12px] text-[#64748B]">
              <span className="h-px flex-1 bg-[#d6e2de]" />
              or sign in with email
              <span className="h-px flex-1 bg-[#d6e2de]" />
            </div>

            <form onSubmit={onSubmit} noValidate>
              {(mode === "up" || newProjectIntent) && (
                <div className="mb-[16px]">
                  <label
                    htmlFor="name"
                    className="mb-[7px] block text-[13px] font-medium text-[#526077]"
                  >
                    Your name (optional)
                  </label>
                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Alex Morgan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={FIELD}
                  />
                </div>
              )}

              <label
                htmlFor="email"
                className="mb-[7px] block text-[13px] font-medium text-[#526077]"
              >
                Work or personal email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={FIELD}
                required
              />

              {!newProjectIntent && (
                <>
                  <div className="mt-[16px] mb-[7px] flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <label htmlFor="password" className="text-[13px] font-medium text-[#526077]">
                      Password
                    </label>
                    <Link
                      href="mailto:support@vizify.dev?subject=Sign-in%20help"
                      className="text-[12px] text-[#245B6C] hover:underline"
                    >
                      Need help?
                    </Link>
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      type={show ? "text" : "password"}
                      autoComplete={mode === "in" ? "current-password" : "new-password"}
                      placeholder="8+ characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${FIELD} pr-[48px]`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShow((s) => !s)}
                      aria-label={show ? "Hide password" : "Show password"}
                      aria-pressed={show}
                      className="absolute top-1/2 right-[12px] -translate-y-1/2 cursor-pointer rounded-[4px] p-[4px] text-[#526077] hover:text-[#0B1220] focus-visible:outline-2 focus-visible:outline-[#245B6C]"
                    >
                      <EyeIcon off={show} />
                    </button>
                  </div>
                </>
              )}

              {error && (
                <p role="alert" className="mt-[12px] text-[13px] text-[#bf2600]">
                  {error}
                </p>
              )}
              {info && (
                <p role="status" className="mt-[12px] text-[13px] text-green-700">
                  {info}
                </p>
              )}

              <button
                type="submit"
                disabled={!supabaseConfigured || busy || !email || (!newProjectIntent && !password)}
                className="mt-[18px] flex h-[46px] w-full cursor-pointer items-center justify-center gap-[8px] rounded-[9px] border border-[#245B6C] bg-white text-[14px] font-semibold text-[#0B1220] transition-colors hover:bg-[#eaf3f7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C] disabled:cursor-default disabled:opacity-50"
              >
                {busy
                  ? "Please wait…"
                  : newProjectIntent
                    ? "Continue with email"
                    : mode === "in"
                      ? "Continue with email"
                      : "Create account"}
              </button>
            </form>

            {!newProjectIntent && (
              <p className="mt-[16px] text-center text-[12px] text-[#526077]">
                {mode === "in" ? "New to Vizify? " : "Already have an account? "}
                <button
                  type="button"
                  className="cursor-pointer font-medium text-[#245B6C] hover:underline"
                  onClick={() => {
                    setMode(mode === "in" ? "up" : "in");
                    setError("");
                    setInfo("");
                  }}
                >
                  {mode === "in" ? "Create an account" : "Sign in"}
                </button>
              </p>
            )}
            <p className="mt-[18px] border-t border-[#d6e2de] pt-[16px] text-[12px] text-[#64748B]">
              {newProjectIntent
                ? "Your guest projects will be saved to your workspace after sign-in."
                : "Your current guest draft moves into your workspace after sign-in."}
            </p>
            {reason !== "project_limit_reached" && (
              <Link
                href="/editor?guest=1"
                className="mt-[12px] inline-block text-[12px] text-[#245B6C] underline underline-offset-2"
                onClick={(event) => {
                  event.preventDefault();
                  goTo(persistGuestModeSession() ? "/editor" : "/editor?guest=1");
                }}
              >
                Keep editing as guest
              </Link>
            )}
          </section>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
