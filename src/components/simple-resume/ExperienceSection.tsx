"use client";

import { useState } from "react";
import type { ResumeJob } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";

function summarize(jobs: ResumeJob[]) {
  const withDetails = jobs
    .map((job) =>
      [job.company, job.role, job.dates]
        .map((value) => value.trim())
        .filter(Boolean)
        .join(" · "),
    )
    .filter(Boolean);
  return withDetails.length
    ? `${withDetails[0]}${withDetails.length > 1 ? ` · +${withDetails.length - 1} more` : ""}`
    : "";
}

export default function ExperienceSection({
  jobs,
  onChange,
}: {
  jobs: ResumeJob[];
  onChange: (jobs: ResumeJob[]) => void;
}) {
  const [achievementDrafts, setAchievementDrafts] = useState<Record<string, string>>({});

  function updateJob(index: number, patch: Partial<ResumeJob>) {
    onChange(jobs.map((job, current) => (current === index ? { ...job, ...patch } : job)));
  }

  function updateAchievement(jobIndex: number, achievementIndex: number, value: string) {
    const job = jobs[jobIndex];
    if (!job) return;

    if (achievementIndex >= job.achievements.length) {
      setAchievementDrafts((drafts) => ({ ...drafts, [job.id]: value }));
      if (value.trim()) {
        updateJob(jobIndex, { achievements: [...job.achievements, value] });
        setAchievementDrafts((drafts) => {
          const next = { ...drafts };
          delete next[job.id];
          return next;
        });
      }
      return;
    }

    if (!value.trim()) {
      updateJob(jobIndex, {
        achievements: job.achievements.filter((_, current) => current !== achievementIndex),
      });
      setAchievementDrafts((drafts) => ({ ...drafts, [job.id]: "" }));
      return;
    }

    updateJob(jobIndex, {
      achievements: job.achievements.map((achievement, current) =>
        current === achievementIndex ? value : achievement,
      ),
    });
  }

  function removeAchievement(jobIndex: number, achievementIndex: number) {
    const job = jobs[jobIndex];
    if (!job) return;
    if (achievementIndex >= job.achievements.length) {
      setAchievementDrafts((drafts) => {
        const next = { ...drafts };
        delete next[job.id];
        return next;
      });
      return;
    }
    updateJob(jobIndex, {
      achievements: job.achievements.filter((_, current) => current !== achievementIndex),
    });
  }

  function addAchievement(jobIndex: number) {
    const job = jobs[jobIndex];
    if (job && achievementDrafts[job.id] === undefined) {
      setAchievementDrafts((drafts) => ({ ...drafts, [job.id]: "" }));
    }
  }

  function addJob() {
    onChange([
      ...jobs,
      {
        id: `job:new:${Date.now()}`,
        sourceIndex: null,
        section: "Work Experience",
        role: "",
        company: "",
        dates: "",
        achievements: [],
      },
    ]);
  }

  return (
    <SectionCard title="Experience" summary={summarize(jobs)} defaultOpen>
      <div className="space-y-[14px]">
        {jobs.map((job, index) => (
          <article key={job.id} className="border-b border-line pb-[14px] last:border-0 last:pb-0">
            <div className="grid gap-x-[12px] gap-y-[8px] sm:grid-cols-2">
              <label className={labelClass}>
                Company
                <input
                  className={fieldClass}
                  value={job.company}
                  placeholder="Company"
                  onChange={(event) => updateJob(index, { company: event.target.value })}
                />
              </label>
              <label className={labelClass}>
                Role
                <input
                  className={fieldClass}
                  value={job.role}
                  placeholder="Job title"
                  onChange={(event) => updateJob(index, { role: event.target.value })}
                />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Dates
                <input
                  className={fieldClass}
                  value={job.dates}
                  placeholder="e.g. 2022–Present"
                  onChange={(event) => updateJob(index, { dates: event.target.value })}
                />
              </label>
            </div>
            <div className="mt-[10px]">
              {[
                ...job.achievements,
                ...(achievementDrafts[job.id] === undefined ? [] : [achievementDrafts[job.id]]),
              ].map((achievement, achievementIndex) => (
                <div key={`${job.id}:achievement:${achievementIndex}`} className="mb-2 last:mb-0">
                  <label className={labelClass}>
                    Achievement
                    <textarea
                      className={`${textAreaClass} min-h-[54px] resize-y`}
                      value={achievement}
                      placeholder="Describe an impact you made"
                      onChange={(event) =>
                        updateAchievement(index, achievementIndex, event.target.value)
                      }
                    />
                  </label>
                  <button
                    type="button"
                    className="mt-1 text-xs font-medium text-ink3 hover:text-red-700"
                    onClick={() => removeAchievement(index, achievementIndex)}
                  >
                    Remove achievement
                  </button>
                </div>
              ))}
              <p className="mt-[5px] text-xs text-ink3">
                Tip: a number makes your impact easier to see.
              </p>
              <div className="mt-[8px] flex flex-wrap items-center justify-between gap-[8px]">
                <button
                  type="button"
                  disabled={achievementDrafts[job.id] !== undefined}
                  className="rounded-[7px] border border-line px-[10px] py-[6px] text-[13px] font-semibold text-ink hover:bg-sunken"
                  onClick={() => addAchievement(index)}
                >
                  + Add achievement
                </button>
                <button
                  type="button"
                  className="text-xs font-medium text-ink3 hover:text-red-700"
                  onClick={() => onChange(jobs.filter((_, current) => current !== index))}
                >
                  Remove position
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <button
        type="button"
        className="mt-[12px] text-[13px] font-bold text-ink hover:underline"
        onClick={addJob}
      >
        + Add another position
      </button>
    </SectionCard>
  );
}
