"use client";

import { useState } from "react";
import type { ResumeJob } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";

function summarize(jobs: ResumeJob[]) {
  const companies = jobs.map((job) => job.company.trim()).filter(Boolean);
  if (!jobs.length) return "";
  return `${jobs.length} ${jobs.length === 1 ? "role" : "roles"}${
    companies.length ? ` · ${companies.join(", ")}` : ""
  }`;
}

export default function ExperienceSection({
  jobs,
  onChange,
  onClearSample,
}: {
  jobs: ResumeJob[];
  onChange: (jobs: ResumeJob[]) => void;
  onClearSample?: () => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [achievementDrafts, setAchievementDrafts] = useState<Record<string, string>>({});
  const activeIndex = jobs.length ? selectedIndex % jobs.length : 0;
  const job = jobs[activeIndex];

  function updateJob(patch: Partial<ResumeJob>) {
    if (!job) return;
    onChange(jobs.map((item, index) => (index === activeIndex ? { ...item, ...patch } : item)));
  }

  function updateAchievement(index: number, value: string) {
    if (!job) return;

    if (index >= job.achievements.length) {
      setAchievementDrafts((drafts) => ({ ...drafts, [job.id]: value }));
      if (value.trim()) {
        updateJob({ achievements: [...job.achievements, value] });
        setAchievementDrafts((drafts) => {
          const next = { ...drafts };
          delete next[job.id];
          return next;
        });
      }
      return;
    }

    if (!value.trim()) {
      updateJob({ achievements: job.achievements.filter((_, current) => current !== index) });
      setAchievementDrafts((drafts) => ({ ...drafts, [job.id]: "" }));
      return;
    }

    updateJob({
      achievements: job.achievements.map((achievement, current) =>
        current === index ? value : achievement,
      ),
    });
  }

  function removeAchievement(index: number) {
    if (!job) return;
    if (index >= job.achievements.length) {
      setAchievementDrafts((drafts) => {
        const next = { ...drafts };
        delete next[job.id];
        return next;
      });
      return;
    }
    updateJob({ achievements: job.achievements.filter((_, current) => current !== index) });
  }

  function addAchievement() {
    if (job && achievementDrafts[job.id] === undefined) {
      setAchievementDrafts((drafts) => ({ ...drafts, [job.id]: "" }));
    }
  }

  function addJob() {
    const newJob: ResumeJob = {
      id: `job:new:${Date.now()}`,
      sourceIndex: null,
      section: "Work Experience",
      role: "",
      company: "",
      dates: "",
      achievements: [],
    };
    onChange([...jobs, newJob]);
    setSelectedIndex(jobs.length);
  }

  function removeJob() {
    onChange(jobs.filter((_, index) => index !== activeIndex));
    setSelectedIndex((index) => Math.min(index, Math.max(jobs.length - 2, 0)));
  }

  const nextJob = jobs.length > 1 ? jobs[(activeIndex + 1) % jobs.length] : null;
  const achievementRows = job
    ? [
        ...job.achievements,
        ...(achievementDrafts[job.id] === undefined ? [] : [achievementDrafts[job.id]]),
      ]
    : [];

  return (
    <SectionCard
      title="Experience"
      summary={summarize(jobs)}
      sample={jobs.some((item) => Object.keys(item.sampleFields ?? {}).length > 0)}
      onClearSample={onClearSample}
    >
      {job && (
        <>
          {Object.keys(job.sampleFields ?? {}).length > 0 && (
            <p className="text-xs font-semibold text-amber-900">Sample data entry</p>
          )}
          <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
            <label className={labelClass}>
              Job title
              <input
                className={fieldClass}
                value={job.role}
                placeholder="Job title"
                onChange={(event) => updateJob({ role: event.target.value })}
              />
            </label>
            <label className={labelClass}>
              Company
              <input
                className={fieldClass}
                value={job.company}
                placeholder="Company"
                onChange={(event) => updateJob({ company: event.target.value })}
              />
            </label>
            <div className="flex items-end gap-3 sm:col-span-2">
              <label className={`${labelClass} flex-1`}>
                Dates
                <input
                  className={fieldClass}
                  value={job.dates}
                  placeholder="e.g. 2022–Present"
                  onChange={(event) => updateJob({ dates: event.target.value })}
                />
              </label>
              <button
                type="button"
                aria-label="Remove role"
                className="mb-1.5 flex h-[43px] w-9 shrink-0 items-center justify-center rounded-md text-[#757575] transition-colors hover:bg-[#F6F5EF] hover:text-red-700"
                onClick={removeJob}
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className={labelClass}>Key achievements</p>
              <button
                type="button"
                disabled={achievementDrafts[job.id] !== undefined}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E0DFD6] px-3 py-2 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#F6F5EF] disabled:cursor-not-allowed disabled:opacity-50"
                onClick={addAchievement}
              >
                <svg
                  aria-hidden="true"
                  className="size-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add bullet
              </button>
            </div>
            <div className="space-y-3">
              {achievementRows.map((achievement, index) => (
                <div key={`${job.id}:achievement:${index}`} className="flex items-start gap-2">
                  <textarea
                    aria-label={`Achievement ${index + 1}`}
                    className={`${textAreaClass} min-h-[66px] resize-none leading-relaxed`}
                    value={achievement}
                    placeholder="Describe an impact you made"
                    onChange={(event) => updateAchievement(index, event.target.value)}
                  />
                  <button
                    type="button"
                    aria-label="Remove achievement"
                    className="mt-2 shrink-0 rounded-md p-1.5 text-[#8E9892] transition-colors hover:bg-[#F6F5EF] hover:text-red-700"
                    onClick={() => removeAchievement(index)}
                  >
                    <svg
                      aria-hidden="true"
                      className="size-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-lg bg-[#EAF2E9] px-3 py-2.5 text-[12px] leading-[18px] text-[#45624F]">
            <svg
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2 14.8 8.2 22 9.1 16.7 14 18.1 21 12 17.5 5.9 21 7.3 14 2 9.1l7.2-.9L12 2Z" />
            </svg>
            <p>Strong measurable impact. Consider naming the core tools or systems used.</p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-[#757575]">
              {activeIndex + 1} of {jobs.length} {jobs.length === 1 ? "role" : "roles"}
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E0DFD6] px-3 py-2 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#F6F5EF]"
              onClick={addJob}
            >
              <svg
                aria-hidden="true"
                className="size-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Add role
            </button>
          </div>
          {nextJob && (
            <div className="flex items-center justify-between border-t border-[#eeeeee] pt-3">
              <button
                type="button"
                aria-label="Previous role"
                className="rounded-lg px-3 py-2 text-xs font-semibold text-[#5A6660] transition-colors hover:bg-[#F6F5EF]"
                onClick={() => setSelectedIndex((activeIndex - 1 + jobs.length) % jobs.length)}
              >
                Prev
              </button>
              <button
                type="button"
                aria-label={`Next role: ${nextJob.company || nextJob.role || "new role"}`}
                className="rounded-lg px-3 py-2 text-xs font-semibold text-[#000000] transition-colors hover:bg-[#F6F5EF]"
                onClick={() => setSelectedIndex((activeIndex + 1) % jobs.length)}
              >
                Next: {nextJob.company || nextJob.role || "New role"}
              </button>
            </div>
          )}
        </>
      )}
      {!job && (
        <button
          type="button"
          className="rounded-lg border border-[#E0DFD6] px-3 py-2 text-xs font-semibold text-[#000000] hover:bg-[#F6F5EF]"
          onClick={addJob}
        >
          Add role
        </button>
      )}
    </SectionCard>
  );
}
