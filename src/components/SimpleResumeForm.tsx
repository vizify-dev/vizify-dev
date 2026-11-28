"use client";

import { useState } from "react";
import type {
  ResumeData,
  ResumeEducation,
  ResumeJob,
  ResumeProject,
  ResumeStyleSettings,
} from "@/lib/resume/form";
import {
  PROFESSION_PRESETS,
  type ProfessionPresetId,
} from "@/lib/resume/presets";

const fieldClass =
  "mt-[5px] w-full rounded-[8px] border border-line bg-white px-[10px] py-[8px] text-[14px] text-ink outline-none focus:border-accent-light focus:ring-2 focus:ring-accent-light/20";
const labelClass = "block text-[12px] font-semibold text-ink3";
const accentColors = ["#2563eb", "#0f766e", "#be123c", "#7c3aed", "#d97706"];
const themeDescriptions: Record<string, string> = {
  "resume-classic": "A centered header and traditional, easy-to-scan sections.",
  "resume-editorial": "Bold headings and a spacious, magazine-inspired layout.",
  "resume-studio": "Warm paper tones and a creative, modern feel.",
};
export default function SimpleResumeForm({
  data,
  onChange,
  style,
  onStyleChange,
  themeId,
  onThemeChange,
  customCss,
  themes,
  onProfessionChange,
}: {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
  style: ResumeStyleSettings;
  onStyleChange: (style: ResumeStyleSettings) => void;
  themeId: string | undefined;
  onThemeChange: (themeId: string) => void;
  customCss: boolean;
  themes: Array<{ id: string; name: string }>;
  onProfessionChange: (profession: ProfessionPresetId) => void;
}) {
  const [skillDraft, setSkillDraft] = useState("");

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

  function addSkill() {
    const skill = skillDraft.trim();
    if (!skill || data.skills.some((item) => item.toLowerCase() === skill.toLowerCase())) return;
    onChange({ ...data, skills: [...data.skills, skill] });
    setSkillDraft("");
  }

  function updateProject(index: number, patch: Partial<ResumeProject>) {
    onChange({
      ...data,
      projects: data.projects.map((project, current) =>
        current === index ? { ...project, ...patch } : project,
      ),
    });
  }

  function updateEducation(index: number, patch: Partial<ResumeEducation>) {
    onChange({
      ...data,
      education: data.education.map((education, current) =>
        current === index ? { ...education, ...patch } : education,
      ),
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[12px] overflow-y-auto p-[10px] sm:p-[16px]">
      <label className={labelClass}>
        Starter content
        <select
          className={fieldClass}
          value=""
          onChange={(event) => {
            if (event.target.value) onProfessionChange(event.target.value as ProfessionPresetId);
          }}
        >
          <option value="">Choose a profession starter…</option>
          {PROFESSION_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>{preset.label}</option>
          ))}
        </select>
      </label>

      <section className="rounded-[12px] border border-line bg-white p-[16px] sm:p-[20px]">
        <h2 className="mb-[14px] text-[15px] font-bold text-ink">Visual style</h2>
        <div className="grid gap-[8px] sm:grid-cols-3">
          {themes.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={customCss}
              aria-pressed={themeId === item.id}
              onClick={() => onThemeChange(item.id)}
              className={`rounded-[9px] border p-[11px] text-left ${
                customCss ? "cursor-not-allowed opacity-50" :
                themeId === item.id ? "border-accent-light bg-sky-50 ring-2 ring-accent-light/20" :
                  "border-line hover:border-ink3"
              }`}
            >
              <span className="block text-[13px] font-bold text-ink">{item.name}</span>
              <span className="mt-[5px] block text-[11px] leading-[15px] text-ink3">
                {themeDescriptions[item.id]}
              </span>
            </button>
          ))}
        </div>
        {customCss && (
          <p className="mt-[10px] rounded-[7px] bg-sunken px-[10px] py-[8px] text-[12px] text-ink3">
            Custom styles are kept. Accent and typography controls won’t replace your CSS.
          </p>
        )}
        <div className="mt-[16px] grid gap-[16px]">
          <div>
            <span className={labelClass}>Accent color</span>
            <div className="mt-[8px] flex flex-wrap gap-[9px]">
              {accentColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  aria-label={`Set accent color ${color}`}
                  aria-pressed={style.accent === color}
                  onClick={() => onStyleChange({ ...style, accent: color })}
                  className={`size-[30px] rounded-full border-2 transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-light focus-visible:ring-offset-2 ${
                    style.accent === color ? "border-ink ring-2 ring-ink/15" : "border-white shadow"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <label className={labelClass}>
            Typography
            <select
              className={fieldClass}
              value={style.typography}
              onChange={(event) =>
                onStyleChange({
                  ...style,
                  typography: event.target.value as ResumeStyleSettings["typography"],
                })
              }
            >
              <option value="modern">Modern sans serif</option>
              <option value="classic">Classic serif</option>
              <option value="editorial">Editorial</option>
            </select>
          </label>
        </div>
        <label className={`${labelClass} mt-[16px]`}>
          Text size ({style.textSize}px)
          <input
            className="mt-[8px] w-full accent-[#2563eb]"
            type="range"
            min="12"
            max="18"
            value={style.textSize}
            onChange={(event) =>
              onStyleChange({ ...style, textSize: Number(event.target.value) })
            }
          />
        </label>
      </section>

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

      <section className="rounded-[12px] border border-line bg-white p-[16px] sm:p-[20px]">
        <h2 className="mb-[14px] text-[15px] font-bold text-ink">Skills</h2>
        <div className="flex flex-wrap gap-[7px]">
          {data.skills.map((skill, index) => (
            <span
              key={`${skill}:${index}`}
              className="inline-flex items-center gap-[7px] rounded-full bg-sky-50 px-[10px] py-[6px] text-[12px] text-ink"
            >
              {skill}
              <button
                type="button"
                aria-label={`Remove ${skill}`}
                className="font-bold text-ink3 hover:text-red-700"
                onClick={() =>
                  onChange({ ...data, skills: data.skills.filter((_, current) => current !== index) })
                }
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <form
          className="mt-[12px] flex gap-[8px]"
          onSubmit={(event) => {
            event.preventDefault();
            addSkill();
          }}
        >
          <input
            className={`${fieldClass} mt-0`}
            aria-label="Add a skill"
            placeholder="Type a skill and press Enter"
            value={skillDraft}
            onChange={(event) => setSkillDraft(event.target.value)}
          />
          <button type="submit" className="shrink-0 rounded-[8px] bg-ink px-[12px] text-[12px] font-semibold text-white">
            Add
          </button>
        </form>
      </section>

      <section className="rounded-[12px] border border-line bg-white p-[16px] sm:p-[20px]">
        <h2 className="mb-[14px] text-[15px] font-bold text-ink">Projects</h2>
        <div className="space-y-[10px]">
          {data.projects.map((project, index) => (
            <article key={project.id} className="rounded-[9px] bg-sunken p-[12px]">
              <label className={labelClass}>
                Project name
                <input
                  className={fieldClass}
                  value={project.name}
                  onChange={(event) => updateProject(index, { name: event.target.value })}
                />
              </label>
              <label className={`${labelClass} mt-[10px]`}>
                Description
                <textarea
                  className={`${fieldClass} min-h-[75px] resize-y`}
                  value={project.description.split("|").join("\n")}
                  onChange={(event) =>
                    updateProject(index, {
                      description: event.target.value.split(/\r?\n/).join("|"),
                    })
                  }
                />
              </label>
              <button
                type="button"
                className="mt-[8px] text-[12px] font-semibold text-red-700 hover:underline"
                onClick={() =>
                  onChange({
                    ...data,
                    projects: data.projects.filter((_, current) => current !== index),
                  })
                }
              >
                Remove project
              </button>
            </article>
          ))}
        </div>
        <button
          type="button"
          className="mt-[12px] rounded-[7px] border border-line px-[11px] py-[7px] text-[12px] font-semibold text-ink hover:bg-sunken"
          onClick={() =>
            onChange({
              ...data,
              projects: [
                ...data.projects,
                {
                  id: `project:new:${Date.now()}`,
                  sourceIndex: null,
                  section: "Projects",
                  name: "",
                  description: "",
                },
              ],
            })
          }
        >
          + Add project
        </button>
      </section>

      <section className="rounded-[12px] border border-line bg-white p-[16px] sm:p-[20px]">
        <h2 className="mb-[14px] text-[15px] font-bold text-ink">Education</h2>
        <div className="space-y-[10px]">
          {data.education.map((education, index) => (
            <article key={education.id} className="rounded-[9px] bg-sunken p-[12px]">
              <div className="grid gap-[10px] sm:grid-cols-2">
                <label className={labelClass}>
                  Degree
                  <input
                    className={fieldClass}
                    value={education.degree}
                    onChange={(event) => updateEducation(index, { degree: event.target.value })}
                  />
                </label>
                <label className={labelClass}>
                  Institution
                  <input
                    className={fieldClass}
                    value={education.institution}
                    onChange={(event) => updateEducation(index, { institution: event.target.value })}
                  />
                </label>
                <label className={`${labelClass} sm:col-span-2`}>
                  Dates
                  <input
                    className={fieldClass}
                    value={education.dates}
                    onChange={(event) => updateEducation(index, { dates: event.target.value })}
                  />
                </label>
                <label className={`${labelClass} sm:col-span-2`}>
                  Details
                  <textarea
                    className={`${fieldClass} min-h-[65px] resize-y`}
                    value={education.details.split("|").join("\n")}
                    onChange={(event) =>
                      updateEducation(index, {
                        details: event.target.value.split(/\r?\n/).join("|"),
                      })
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                className="mt-[8px] text-[12px] font-semibold text-red-700 hover:underline"
                onClick={() =>
                  onChange({
                    ...data,
                    education: data.education.filter((_, current) => current !== index),
                  })
                }
              >
                Remove education
              </button>
            </article>
          ))}
        </div>
        <button
          type="button"
          className="mt-[12px] rounded-[7px] border border-line px-[11px] py-[7px] text-[12px] font-semibold text-ink hover:bg-sunken"
          onClick={() =>
            onChange({
              ...data,
              education: [
                ...data.education,
                {
                  id: `education:new:${Date.now()}`,
                  sourceIndex: null,
                  section: "Education",
                  degree: "",
                  institution: "",
                  dates: "",
                  details: "",
                },
              ],
            })
          }
        >
          + Add education
        </button>
      </section>
    </div>
  );
}
