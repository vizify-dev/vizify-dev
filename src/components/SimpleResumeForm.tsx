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
  onShowPreview,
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
  themes: Array<{ id: string; name: string; hint?: string }>;
  onShowPreview: () => void;
}) {
  const [selectedProfession, setSelectedProfession] = useState("");
  const [activeTab, setActiveTab] = useState<"content" | "design">("content");
  const activeProfession =
    selectedProfession ||
    PROFESSION_PRESETS.find(
      (preset) => preset.title.toLowerCase() === data.profile.title.trim().toLowerCase(),
    )?.id ||
    "";

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-white">
      <div
        role="tablist"
        aria-label="Resume details"
        className="flex h-[44px] shrink-0 items-stretch border-b border-line px-4"
      >
        <button
          type="button"
          role="tab"
          id="simple-content-tab"
          aria-selected={activeTab === "content"}
          aria-controls="simple-content-panel"
          onClick={() => setActiveTab("content")}
          className={`relative min-w-0 flex-1 text-[13px] ${
            activeTab === "content" ? "font-semibold text-ink" : "font-medium text-ink3"
          }`}
        >
          Your content
          {activeTab === "content" && (
            <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#284c3e]" />
          )}
        </button>
        <button
          type="button"
          role="tab"
          id="simple-design-tab"
          aria-selected={activeTab === "design"}
          aria-controls="simple-design-panel"
          onClick={() => setActiveTab("design")}
          className={`relative min-w-0 flex-1 text-[13px] ${
            activeTab === "design" ? "font-semibold text-ink" : "font-medium text-ink3"
          }`}
        >
          Design &amp; layout
          {activeTab === "design" && (
            <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#284c3e]" />
          )}
        </button>
      </div>
      <div
        id="simple-content-panel"
        role="tabpanel"
        aria-labelledby="simple-content-tab"
        className={`min-h-0 flex-1 overflow-y-auto ${activeTab === "content" ? "block" : "hidden"}`}
      >
        <section className="border-b border-line p-4">
          <div className="grid items-center gap-x-3 gap-y-2 sm:grid-cols-[minmax(0,1fr)_142px]">
            <div className="min-w-0">
              <h2 className="text-[13px] font-semibold text-ink">Choose your profession</h2>
              <p className="mt-1 text-xs text-ink3">Start with a resume tailored to your role.</p>
            </div>
            <select
              aria-label="Choose your profession"
              className="h-9 w-full rounded-[7px] border border-line bg-white px-3 text-sm text-ink"
              value={activeProfession}
              onChange={(event) => {
                const preset = PROFESSION_PRESETS.find((item) => item.id === event.target.value);
                if (preset && onProfessionChange(preset.id)) setSelectedProfession(preset.id);
              }}
            >
              <option value="">Select a profession</option>
              {PROFESSION_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
            <span className="hidden sm:block" />
            <button
              type="button"
              className="justify-self-end whitespace-nowrap text-xs font-medium text-ink3 hover:text-ink"
              onClick={() => {
                if (onClearSample()) setSelectedProfession("");
              }}
            >
              Clear sample
            </button>
            <button
              type="button"
              className="justify-self-start text-xs font-semibold text-accent-light hover:underline sm:col-span-2 lg:hidden"
              onClick={onShowPreview}
            >
              Preview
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
      </div>
      <div
        id="simple-design-panel"
        role="tabpanel"
        aria-labelledby="simple-design-tab"
        className={`min-h-0 flex-1 overflow-y-auto ${activeTab === "design" ? "block" : "hidden"}`}
      >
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
    </div>
  );
}
