"use client";

import { useState } from "react";
import type { ResumeData, ResumeStyleSettings } from "@/lib/resume/form";
import { PROFESSION_PRESETS, type ProfessionPresetId } from "@/lib/resume/presets";
import AboutSection from "./simple-resume/AboutSection";
import ExperienceSection from "./simple-resume/ExperienceSection";
import EducationSection from "./simple-resume/EducationSection";
import ProjectsSection from "./simple-resume/ProjectsSection";
import SkillsSection from "./simple-resume/SkillsSection";
import StyleSection from "./simple-resume/StyleSection";

export default function SimpleResumeForm({
  data,
  onChange,
  onProfessionChange,
  onClearSample,
  style,
  onStyleChange,
  themeId,
  onThemeChange,
  onResetStyle,
  customCss,
  themes,
}: {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
  onProfessionChange: (profession: ProfessionPresetId) => boolean;
  onClearSample: () => boolean;
  style: ResumeStyleSettings;
  onStyleChange: (style: ResumeStyleSettings) => void;
  themeId?: string;
  onThemeChange: (themeId: string) => void;
  onResetStyle: () => void;
  customCss: boolean;
  themes: Array<{ id: string; name: string }>;
}) {
  const [selectedProfession, setSelectedProfession] = useState("");
  const activeProfession =
    selectedProfession ||
    PROFESSION_PRESETS.find(
      (preset) => preset.title.toLowerCase() === data.profile.title.trim().toLowerCase(),
    )?.id ||
    "";

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto rounded-xl border border-line bg-white">
      <section className="border-b border-line p-4">
        <div className="grid items-center gap-x-3 gap-y-2 sm:grid-cols-[minmax(0,1fr)_142px]">
          <div className="min-w-0">
            <h2 className="text-[11px] font-semibold text-ink">Start with a sample</h2>
            <p className="mt-1 text-[10px] text-ink3">Optional. Make it your own.</p>
          </div>
          <select
            aria-label="Start with a sample"
            className="h-8 w-full rounded-[7px] border border-line bg-white px-3 text-xs text-ink"
            value={activeProfession}
            onChange={(event) => {
              const preset = PROFESSION_PRESETS.find((item) => item.id === event.target.value);
              if (preset && onProfessionChange(preset.id)) setSelectedProfession(preset.id);
            }}
          >
            <option value="">Choose a profession</option>
            {PROFESSION_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.label}
              </option>
            ))}
          </select>
          <span className="hidden sm:block" />
          <button
            type="button"
            className="justify-self-end whitespace-nowrap text-[10px] font-medium text-ink3 hover:text-ink"
            onClick={() => {
              if (onClearSample()) setSelectedProfession("");
            }}
          >
            Clear sample
          </button>
        </div>
      </section>
      <AboutSection data={data} onChange={onChange} />
      <ExperienceSection jobs={data.jobs} onChange={(jobs) => onChange({ ...data, jobs })} />
      <SkillsSection skills={data.skills} onChange={(skills) => onChange({ ...data, skills })} />
      <ProjectsSection
        projects={data.projects}
        onChange={(projects) => onChange({ ...data, projects })}
      />
      <EducationSection
        education={data.education}
        onChange={(education) => onChange({ ...data, education })}
      />
      <StyleSection
        style={style}
        onStyleChange={onStyleChange}
        themeId={themeId}
        onThemeChange={onThemeChange}
        onResetStyle={onResetStyle}
        customCss={customCss}
        themes={themes}
      />
    </div>
  );
}
