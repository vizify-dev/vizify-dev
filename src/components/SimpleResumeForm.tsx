"use client";

import type { ResumeProfile } from "@/lib/resume/form";

const fieldClass =
  "mt-[5px] w-full rounded-[8px] border border-line bg-white px-[10px] py-[8px] text-[14px] text-ink outline-none focus:border-accent-light focus:ring-2 focus:ring-accent-light/20";
const labelClass = "block text-[12px] font-semibold text-ink3";

export default function SimpleResumeForm({
  profile,
  onChange,
}: {
  profile: ResumeProfile;
  onChange: (profile: ResumeProfile) => void;
}) {
  function update(field: keyof ResumeProfile, value: string) {
    onChange({ ...profile, [field]: value });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[12px] overflow-y-auto p-[10px] sm:p-[16px]">
      <section className="rounded-[12px] border border-line bg-white p-[16px] sm:p-[20px]">
        <h2 className="mb-[14px] text-[15px] font-bold text-ink">About you</h2>
        <div className="grid gap-[12px] sm:grid-cols-2">
          <label className={labelClass}>
            Name
            <input
              className={fieldClass}
              value={profile.name}
              onChange={(event) => update("name", event.target.value)}
            />
          </label>
          <label className={labelClass}>
            Professional title
            <input
              className={fieldClass}
              value={profile.title}
              onChange={(event) => update("title", event.target.value)}
            />
          </label>
          <label className={labelClass}>
            Email
            <input
              className={fieldClass}
              type="email"
              value={profile.email}
              onChange={(event) => update("email", event.target.value)}
            />
          </label>
          <label className={labelClass}>
            Phone
            <input
              className={fieldClass}
              type="tel"
              value={profile.phone}
              onChange={(event) => update("phone", event.target.value)}
            />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Location
            <input
              className={fieldClass}
              value={profile.location}
              onChange={(event) => update("location", event.target.value)}
            />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Summary
            <textarea
              className={`${fieldClass} min-h-[110px] resize-y`}
              value={profile.summary}
              onChange={(event) => update("summary", event.target.value)}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
