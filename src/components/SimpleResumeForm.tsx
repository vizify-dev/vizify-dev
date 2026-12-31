"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useEffect, useRef, useState } from "react";
import {
  replaceResumeText,
  clearChangedResumeSampleFields,
  clearResumeSampleSection,
  type NormalizedResumeStyleSettings,
  type ResumeData,
} from "@/lib/resume/form";
import type { ThemeOption } from "@/lib/resume/resume";
import { PROFESSION_PRESETS, type ProfessionPresetId } from "@/lib/resume/presets";
import AboutSection from "./simple-resume/AboutSection";
import ExperienceSection from "./simple-resume/ExperienceSection";
import EducationSection from "./simple-resume/EducationSection";
import ProjectsSection from "./simple-resume/ProjectsSection";
import SkillsSection from "./simple-resume/SkillsSection";
import StyleSection from "./simple-resume/StyleSection";
import CertificationsSection from "./simple-resume/CertificationsSection";
import DesignStudioPanel from "./simple-resume/DesignStudioPanel";

export default function SimpleResumeForm({
  data,
  onChange,
  onProfessionChange,
  onManageSections,
  style,
  onStyleChange,
  themeId,
  onThemeChange,
  onResetStyle,
  customCss,
  themes,
  photoSet = false,
  activeTab: activeTabProp,
  showTabs = true,
  styleView = "all",
  showSectionGuide = false,
}: {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
  onProfessionChange: (profession: ProfessionPresetId) => boolean;
  onManageSections: () => void;
  style: NormalizedResumeStyleSettings;
  onStyleChange: (style: NormalizedResumeStyleSettings) => void;
  themeId?: string;
  onThemeChange: (themeId: string) => void;
  onResetStyle: () => void;
  customCss: boolean;
  themes: Array<Pick<ThemeOption, "id" | "name" | "hint" | "category" | "ats">>;
  photoSet?: boolean;
  activeTab?: "content" | "design";
  showTabs?: boolean;
  styleView?: "all" | "design" | "layout";
  showSectionGuide?: boolean;
}) {
  const [selectedProfession, setSelectedProfession] = useState("");
  const [localActiveTab, setLocalActiveTab] = useState<"content" | "design">("content");
  const [searchOpen, setSearchOpen] = useState(false);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [searchMessage, setSearchMessage] = useState("");
  const formRef = useRef<HTMLDivElement>(null);
  const searchCursorRef = useRef<{
    field: HTMLInputElement | HTMLTextAreaElement;
    offset: number;
  } | null>(null);
  const activeProfession =
    selectedProfession ||
    PROFESSION_PRESETS.find(
      (preset) => preset.title.toLowerCase() === data.profile.title.trim().toLowerCase(),
    )?.id ||
    "";
  const activePreset = PROFESSION_PRESETS.find((preset) => preset.id === activeProfession);
  const activeTab = activeTabProp ?? localActiveTab;

  function focusResumeSection(section: string) {
    formRef.current
      ?.querySelector<HTMLElement>(`[data-resume-section="${section}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.shiftKey
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key !== "f" && key !== "h") return;

      event.preventDefault();
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
        searchCursorRef.current = {
          field: target,
          offset: target.selectionEnd ?? target.value.length,
        };
      }
      setReplaceOpen(key === "h");
      setSearchMessage("");
      setSearchOpen(true);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function findNext() {
    if (!searchText) {
      setSearchMessage("Enter text to find.");
      return;
    }

    const fields = Array.from(
      formRef.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        'input:not([type="color"]), textarea',
      ) ?? [],
    ).filter(
      (field) =>
        field instanceof HTMLTextAreaElement ||
        ["text", "email", "tel", "search", "url", "password"].includes(field.type),
    );
    const cursor = searchCursorRef.current;
    const startIndex = cursor ? fields.indexOf(cursor.field) : -1;
    const startOffset = startIndex >= 0 ? (cursor?.offset ?? 0) : 0;
    const term = searchText.toLocaleLowerCase();
    const ordered =
      startIndex < 0 ? fields : [...fields.slice(startIndex), ...fields.slice(0, startIndex)];

    for (const field of ordered) {
      const fieldIndex = fields.indexOf(field);
      const from = fieldIndex === startIndex ? startOffset : 0;
      const value = field.value.toLocaleLowerCase();
      let match = value.indexOf(term, from);
      if (match < 0 && fieldIndex === startIndex && from > 0) match = value.indexOf(term);
      if (match < 0) continue;

      searchCursorRef.current = { field, offset: match + searchText.length };
      setSearchOpen(false);
      setTimeout(() => {
        field.focus();
        field.setSelectionRange(match, match + searchText.length);
      }, 0);
      return;
    }

    setSearchMessage("No matches found.");
  }

  function replaceAll() {
    const result = replaceResumeText(data, searchText, replaceText);
    setSearchMessage(
      result.count === 0
        ? "No matches found."
        : `Replaced ${result.count} ${result.count === 1 ? "match" : "matches"}.`,
    );
    if (result.count > 0) {
      updateResume(result.data);
      searchCursorRef.current = null;
    }
  }

  function updateResume(next: ResumeData) {
    onChange(clearChangedResumeSampleFields(data, next));
  }

  function clearSample(section: string) {
    onChange(clearResumeSampleSection(data, section));
  }

  return (
    <div
      ref={formRef}
      className="flex min-w-0 flex-col rounded-2xl border border-[#0B1220]/[0.08] bg-white shadow-sm"
    >
      {!showTabs && activeTab === "content" && (
        <header className="border-b border-line px-4 py-4 sm:px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
            Quick form
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#0B1220]">Your content</h2>
          <p className="mt-1 text-sm leading-5 text-[#526077]">
            Update your resume details section by section.
          </p>
        </header>
      )}
      {showTabs && (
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
            onClick={() => setLocalActiveTab("content")}
            className={`relative min-w-0 flex-1 text-[13px] ${
              activeTab === "content" ? "font-semibold text-ink" : "font-medium text-ink3"
            }`}
          >
            Your content
            {activeTab === "content" && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2563EB]" />
            )}
          </button>
          <button
            type="button"
            role="tab"
            id="simple-design-tab"
            aria-selected={activeTab === "design"}
            aria-controls="simple-design-panel"
            onClick={() => setLocalActiveTab("design")}
            className={`relative min-w-0 flex-1 text-[13px] ${
              activeTab === "design" ? "font-semibold text-ink" : "font-medium text-ink3"
            }`}
          >
            Design &amp; layout
            {activeTab === "design" && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2563EB]" />
            )}
          </button>
        </div>
      )}
      <div
        id="simple-content-panel"
        role="tabpanel"
        aria-label={showTabs ? undefined : showSectionGuide ? "Sections" : "Your content"}
        aria-labelledby={showTabs ? "simple-content-tab" : undefined}
        className={`space-y-4 p-4 sm:p-5 ${activeTab === "content" ? "block" : "hidden"}`}
      >
        {showSectionGuide && (
          <nav
            aria-label="Resume content sections"
            className="flex flex-wrap gap-2 border-b border-line bg-[#F7F8FC] p-3"
          >
            {[
              ["about", "About you"],
              ["experience", "Experience"],
              ["skills", "Skills"],
              ["projects", "Projects"],
              ["education", "Education"],
              ["certifications", "Certifications"],
            ].map(([section, label]) => (
              <button
                key={section}
                type="button"
                onClick={() => focusResumeSection(section)}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-[#2563EB] hover:text-[#2563EB] focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              >
                {label}
              </button>
            ))}
          </nav>
        )}
        <section className="rounded-xl border border-[#0B1220]/[0.08] bg-[#EFF7FF] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] leading-[18px] text-[#526077]">
                Tailored to your profession
              </p>
              <label className="mt-1 block">
                <select
                  aria-label="Switch profession template"
                  className="h-8 max-w-full cursor-pointer bg-transparent pr-2 text-[16px] font-semibold text-[#0B1220] focus:outline-none"
                  value={activeProfession}
                  onChange={(event) => {
                    const preset = PROFESSION_PRESETS.find(
                      (item) => item.id === event.target.value,
                    );
                    if (preset && onProfessionChange(preset.id)) setSelectedProfession(preset.id);
                  }}
                >
                  {!activeProfession && (
                    <option value="" disabled hidden>
                      Choose a profession
                    </option>
                  )}
                  {PROFESSION_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <svg
              aria-hidden="true"
              className="mt-1 size-4 shrink-0 text-[#2563EB]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m18 16 4-4-4-4M6 8l-4 4 4 4M14.5 4l-5 16" />
            </svg>
          </div>
          <p className="mt-2 flex items-start gap-2 text-[12px] leading-[18px] text-[#526077]">
            <svg
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-[#2563EB]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 1.2C12.85 7.05 16.95 11.15 22.8 12C16.95 12.85 12.85 16.95 12 22.8C11.15 16.95 7.05 12.85 1.2 12C7.05 11.15 11.15 7.05 12 1.2Z" />
            </svg>
            <span>
              {activePreset?.coachingTip ??
                "Choose a profession for tailored guidance while keeping your resume content in your control."}
            </span>
          </p>
        </section>
        <div id="resume-sample-about" data-resume-section="about">
          <AboutSection data={data} onChange={updateResume} />
        </div>
        <div id="resume-sample-experience" data-resume-section="experience">
          <ExperienceSection
            jobs={data.jobs}
            onChange={(jobs) => updateResume({ ...data, jobs })}
            onClearSample={() => clearSample("experience")}
          />
        </div>
        <div id="resume-sample-skills" data-resume-section="skills">
          <SkillsSection
            skills={data.skills}
            onChange={(skills) => updateResume({ ...data, skills })}
            sample={Boolean(data.sampleSkills)}
            onClearSample={() => clearSample("skills")}
          />
        </div>
        <div id="resume-sample-projects" data-resume-section="projects">
          <ProjectsSection
            projects={data.projects}
            onChange={(projects) => updateResume({ ...data, projects })}
            onClearSample={() => clearSample("projects")}
          />
        </div>
        <div id="resume-sample-education" data-resume-section="education">
          <EducationSection
            education={data.education}
            onChange={(education) => updateResume({ ...data, education })}
            onClearSample={() => clearSample("education")}
          />
        </div>
        <div id="resume-sample-certifications" data-resume-section="certifications">
          <CertificationsSection
            certifications={data.certifications}
            onChange={(certifications) => updateResume({ ...data, certifications })}
            onClearSample={() => clearSample("certifications")}
          />
        </div>
        {Array.from(new Set(data.otherSampleRows.map((entry) => entry.section))).map((section) => (
          <section
            key={section}
            id={`resume-sample-${section
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "")}`}
            className="rounded-xl border border-amber-300 bg-amber-50 p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-amber-200 px-2 py-1 text-[11px] font-semibold text-amber-950">
                  Sample data
                </span>
                <h3 className="mt-2 text-sm font-semibold text-amber-950">{section || "Other"}</h3>
                <ul className="mt-2 space-y-2 text-xs text-amber-950">
                  {data.otherSampleRows
                    .filter((entry) => entry.section === section)
                    .map((entry) => (
                      <li key={entry.sourceIndex}>
                        {Object.keys(entry.sampleFields)
                          .map(
                            (column) =>
                              data.sourceRows[0]?.[Number(column)] &&
                              data.sourceRows[entry.sourceIndex]?.[Number(column)],
                          )
                          .filter(Boolean)
                          .join(" · ")}
                      </li>
                    ))}
                </ul>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-lg border border-amber-500 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                onClick={() => clearSample(section)}
              >
                Clear sample
              </button>
            </div>
          </section>
        ))}
        <div className="flex items-center justify-between gap-3 px-1 pb-1">
          <p className="text-[12px] text-[#757575]">
            Your changes appear in the preview instantly.
          </p>
          <button
            type="button"
            className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#000000] transition-opacity hover:opacity-75"
            onClick={onManageSections}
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
              <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
            </svg>
            Manage sections
          </button>
        </div>
      </div>
      <div
        id="simple-design-panel"
        role="tabpanel"
        aria-label={showTabs ? undefined : styleView === "layout" ? "Layout" : "Design Studio"}
        aria-labelledby={showTabs ? "simple-design-tab" : undefined}
        className={`${activeTab === "design" ? "block" : "hidden"}`}
      >
        {styleView === "design" ? (
          <DesignStudioPanel
            style={style}
            onStyleChange={onStyleChange}
            themeId={themeId}
            onThemeChange={onThemeChange}
            onResetStyle={onResetStyle}
            customCss={customCss}
            themes={themes}
            photoSet={photoSet}
            previewName={data.profile.name}
            previewTitle={data.profile.title}
          />
        ) : (
          <StyleSection
            style={style}
            onStyleChange={onStyleChange}
            themeId={themeId}
            onThemeChange={onThemeChange}
            onResetStyle={onResetStyle}
            customCss={customCss}
            themes={themes}
            mode={styleView}
            previewName={data.profile.name}
            previewTitle={data.profile.title}
          />
        )}
      </div>
      <Dialog open={searchOpen} onClose={() => setSearchOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/35" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-[420px] rounded-xl bg-white p-5 shadow-xl">
            <DialogTitle className="text-base font-semibold text-ink">
              {replaceOpen ? "Find and replace" : "Find in resume"}
            </DialogTitle>
            <label className="mt-4 block text-xs font-medium text-ink3">
              Find
              <input
                autoFocus
                aria-label="Find text"
                className="mt-1 h-9 w-full rounded-[7px] border border-line px-3 text-sm text-ink outline-none focus:border-[#276ef1] focus:ring-2 focus:ring-[#276ef1]/20"
                value={searchText}
                onChange={(event) => {
                  setSearchText(event.target.value);
                  setSearchMessage("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    findNext();
                  }
                }}
              />
            </label>
            {replaceOpen && (
              <label className="mt-3 block text-xs font-medium text-ink3">
                Replace with
                <input
                  aria-label="Replace with"
                  className="mt-1 h-9 w-full rounded-[7px] border border-line px-3 text-sm text-ink outline-none focus:border-[#276ef1] focus:ring-2 focus:ring-[#276ef1]/20"
                  value={replaceText}
                  onChange={(event) => setReplaceText(event.target.value)}
                />
              </label>
            )}
            <div className="mt-4 flex items-center justify-between gap-3">
              <p role="status" className="text-xs text-ink3">
                {searchMessage}
              </p>
              <div className="flex gap-2">
                {replaceOpen && (
                  <button
                    type="button"
                    className="rounded-[7px] border border-line px-3 py-2 text-sm font-medium text-ink"
                    onClick={replaceAll}
                  >
                    Replace all
                  </button>
                )}
                <button
                  type="button"
                  className="rounded-[7px] bg-[#276ef1] px-3 py-2 text-sm font-semibold text-white"
                  onClick={findNext}
                >
                  Find next
                </button>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-ink3">Press Esc to close.</p>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}
