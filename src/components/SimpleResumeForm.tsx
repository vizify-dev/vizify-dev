"use client";

import type { ResumeData, ResumeJob } from "@/lib/resume/form";

const fieldClass =
  "mt-[5px] w-full rounded-[8px] border border-line bg-white px-[10px] py-[8px] text-[14px] text-ink outline-none focus:border-accent-light focus:ring-2 focus:ring-accent-light/20";
const labelClass = "block text-[12px] font-semibold text-ink3";

export default function SimpleResumeForm({
  data,
  onChange,
}: {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
}) {
  function updateProfile(field: keyof ResumeData["profile"], value: string) {
    onChange({ ...data, profile: { ...data.profile, [field]: value } });
  }

  function updateJob(index: number, patch: Partial<ResumeJob>) {
    onChange({
      ...data,
      jobs: data.jobs.map((job, current) => current === index ? { ...job, ...patch } : job),
    });
  }

  function addJob() {
    onChange({
      ...data,
      jobs: [
        ...data.jobs,
        {
          id: `job:new:${Date.now()}`,
          sourceIndex: null,
          section: "Work Experience",
          role: "",
          company: "",
          dates: "",
          achievements: [],
        },
      ],
    });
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
              value={data.profile.name}
              onChange={(event) => updateProfile("name", event.target.value)}
            />
          </label>
          <label className={labelClass}>
            Professional title
            <input
              className={fieldClass}
              value={data.profile.title}
              onChange={(event) => updateProfile("title", event.target.value)}
            />
          </label>
          <label className={labelClass}>
            Email
            <input
              className={fieldClass}
              type="email"
              value={data.profile.email}
              onChange={(event) => updateProfile("email", event.target.value)}
            />
          </label>
          <label className={labelClass}>
            Phone
            <input
              className={fieldClass}
              type="tel"
              value={data.profile.phone}
              onChange={(event) => updateProfile("phone", event.target.value)}
            />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Location
            <input
              className={fieldClass}
              value={data.profile.location}
              onChange={(event) => updateProfile("location", event.target.value)}
            />
          </label>
          <label className={`${labelClass} sm:col-span-2`}>
            Summary
            <textarea
              className={`${fieldClass} min-h-[110px] resize-y`}
              value={data.profile.summary}
              onChange={(event) => updateProfile("summary", event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="rounded-[12px] border border-line bg-white p-[16px] sm:p-[20px]">
        <h2 className="mb-[14px] text-[15px] font-bold text-ink">Experience</h2>
        <div className="space-y-[12px]">
          {data.jobs.map((job, index) => (
            <article key={job.id} className="rounded-[9px] bg-sunken p-[12px]">
              <div className="grid gap-[10px] sm:grid-cols-2">
                <label className={labelClass}>
                  Role
                  <input
                    className={fieldClass}
                    value={job.role}
                    onChange={(event) => updateJob(index, { role: event.target.value })}
                  />
                </label>
                <label className={labelClass}>
                  Company
                  <input
                    className={fieldClass}
                    value={job.company}
                    onChange={(event) => updateJob(index, { company: event.target.value })}
                  />
                </label>
                <label className={`${labelClass} sm:col-span-2`}>
                  Dates
                  <input
                    className={fieldClass}
                    value={job.dates}
                    onChange={(event) => updateJob(index, { dates: event.target.value })}
                  />
                </label>
                <label className={`${labelClass} sm:col-span-2`}>
                  Achievements <span className="font-normal">(one per line)</span>
                  <textarea
                    className={`${fieldClass} min-h-[90px] resize-y`}
                    value={job.achievements.join("\n")}
                    onChange={(event) =>
                      updateJob(index, { achievements: event.target.value.split(/\r?\n/) })
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                className="mt-[8px] text-[12px] font-semibold text-red-700 hover:underline"
                onClick={() => onChange({ ...data, jobs: data.jobs.filter((_, current) => current !== index) })}
              >
                Remove experience
              </button>
            </article>
          ))}
        </div>
        <button
          type="button"
          className="mt-[12px] rounded-[7px] border border-line px-[11px] py-[7px] text-[12px] font-semibold text-ink hover:bg-sunken"
          onClick={addJob}
        >
          + Add experience
        </button>
      </section>
    </div>
  );
}
