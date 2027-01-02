"use client";

import { FormEvent } from "react";
import { ArrowRight } from "lucide-react";

function fieldClassName() {
  return "mt-2 block w-full rounded-xl border border-[#0B1220]/15 bg-white px-4 py-3 text-sm text-[#0B1220] outline-none transition placeholder:text-[#94A3B8] focus:border-[#276EF1] focus:ring-4 focus:ring-[#276EF1]/10";
}

export default function BugReportForm() {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = [
      `Page or feature: ${String(form.get("page") ?? "").trim() || "Not provided"}`,
      `What happened: ${String(form.get("description") ?? "").trim()}`,
      `Steps to reproduce: ${String(form.get("steps") ?? "").trim() || "Not provided"}`,
      `What I expected: ${String(form.get("expected") ?? "").trim() || "Not provided"}`,
      `What I saw: ${String(form.get("actual") ?? "").trim() || "Not provided"}`,
      `Browser or device: ${String(form.get("device") ?? "").trim() || "Not provided"}`,
      `Reply-to email: ${String(form.get("email") ?? "").trim() || "Not provided"}`,
    ].join("\n\n");

    window.location.href = `mailto:support@vizify.dev?subject=${encodeURIComponent("Vizify website bug report")}&body=${encodeURIComponent(body)}`;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="bug-page" className="text-sm font-bold text-[#0B1220]">
          Page or feature where you saw it{" "}
          <span className="font-normal text-[#64748B]">(optional)</span>
        </label>
        <input
          id="bug-page"
          name="page"
          type="text"
          placeholder="For example, Resume Builder or /tracker"
          className={fieldClassName()}
        />
      </div>

      <div>
        <label htmlFor="bug-description" className="text-sm font-bold text-[#0B1220]">
          Describe the problem <span className="text-[#B45309]">*</span>
        </label>
        <textarea
          id="bug-description"
          name="description"
          required
          rows={4}
          placeholder="What went wrong? Include any message you saw."
          className={fieldClassName()}
        />
      </div>

      <div>
        <label htmlFor="bug-steps" className="text-sm font-bold text-[#0B1220]">
          Steps to reproduce
        </label>
        <textarea
          id="bug-steps"
          name="steps"
          rows={3}
          placeholder="1. Open…  2. Choose…  3. The issue appears…"
          className={fieldClassName()}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="bug-expected" className="text-sm font-bold text-[#0B1220]">
            What did you expect?
          </label>
          <textarea id="bug-expected" name="expected" rows={3} className={fieldClassName()} />
        </div>
        <div>
          <label htmlFor="bug-actual" className="text-sm font-bold text-[#0B1220]">
            What happened instead?
          </label>
          <textarea id="bug-actual" name="actual" rows={3} className={fieldClassName()} />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="bug-device" className="text-sm font-bold text-[#0B1220]">
            Browser or device <span className="font-normal text-[#64748B]">(optional)</span>
          </label>
          <input
            id="bug-device"
            name="device"
            type="text"
            placeholder="For example, Chrome on Android"
            className={fieldClassName()}
          />
        </div>
        <div>
          <label htmlFor="bug-email" className="text-sm font-bold text-[#0B1220]">
            Your email <span className="font-normal text-[#64748B]">(optional)</span>
          </label>
          <input
            id="bug-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className={fieldClassName()}
          />
        </div>
      </div>

      <div className="flex flex-col items-start gap-3 border-t border-[#0B1220]/10 pt-5 min-[420px]:flex-row min-[420px]:items-center min-[420px]:justify-between">
        <p className="max-w-[44ch] text-xs leading-5 text-[#64748B]">
          This opens a draft in your email app. Nothing is sent until you review and send it.
        </p>
        <button
          type="submit"
          className="inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[#0B1220] px-6 text-sm font-bold text-white transition hover:bg-[#1E293B] min-[420px]:w-auto"
        >
          Prepare bug report <ArrowRight className="size-4" />
        </button>
      </div>
    </form>
  );
}
