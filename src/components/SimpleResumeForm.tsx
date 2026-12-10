"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useEffect, useRef, useState } from "react";
import {
  replaceResumeText,
  type NormalizedResumeStyleSettings,
  type ResumeData,
} from "@/lib/resume/form";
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
  themes: Array<{ id: string; name: string; hint?: string }>;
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
      requestAnimationFrame(() => {
        field.focus();
        field.setSelectionRange(match, match + searchText.length);
      });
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
      onChange(result.data);
      searchCursorRef.current = null;
    }
  }

  return (
    <div
      ref={formRef}
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-white"
    >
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
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#284c3e]" />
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
              <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#284c3e]" />
            )}
          </button>
        </div>
      )}
      <div
        id="simple-content-panel"
        role="tabpanel"
        aria-label={showTabs ? undefined : showSectionGuide ? "Sections" : "Your content"}
        aria-labelledby={showTabs ? "simple-content-tab" : undefined}
        className={`min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5 ${activeTab === "content" ? "block" : "hidden"}`}
      >
        {showSectionGuide && (
          <nav
            aria-label="Resume content sections"
            className="flex flex-wrap gap-2 border-b border-line bg-[#f8f9f6] p-3"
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
                className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-[#284c3e] hover:text-[#284c3e] focus-visible:outline-2 focus-visible:outline-[#284c3e]"
              >
                {label}
              </button>
            ))}
          </nav>
        )}
        <section className="rounded-xl border border-[#DCE5D5] bg-[#E9EFE4] p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] leading-[18px] text-[#4C6155]">
                Tailored to your profession
              </p>
              <label className="mt-1 block">
                <select
                  aria-label="Switch profession template"
                  className="h-8 max-w-full cursor-pointer bg-transparent pr-2 text-[16px] font-semibold text-[#152C21] focus:outline-none"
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
              className="mt-1 size-4 shrink-0 text-[#2C4B3B]"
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
          <p className="mt-2 flex items-start gap-2 text-[12px] leading-[18px] text-[#4C6155]">
            <svg
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-[#234B39]"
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
        <div data-resume-section="about">
          <AboutSection data={data} onChange={onChange} />
        </div>
        <div data-resume-section="experience">
          <ExperienceSection jobs={data.jobs} onChange={(jobs) => onChange({ ...data, jobs })} />
        </div>
        <div data-resume-section="skills">
          <SkillsSection
            skills={data.skills}
            onChange={(skills) => onChange({ ...data, skills })}
          />
        </div>
        <div data-resume-section="projects">
          <ProjectsSection
            projects={data.projects}
            onChange={(projects) => onChange({ ...data, projects })}
          />
        </div>
        <div data-resume-section="education">
          <EducationSection
            education={data.education}
            onChange={(education) => onChange({ ...data, education })}
          />
        </div>
        <div data-resume-section="certifications">
          <CertificationsSection
            certifications={data.certifications}
            onChange={(certifications) => onChange({ ...data, certifications })}
          />
        </div>
        <div className="flex items-center justify-between gap-3 px-1 pb-1">
          <p className="text-[12px] text-[#66716B]">
            Your changes appear in the preview instantly.
          </p>
          <button
            type="button"
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#152C21] transition-opacity hover:opacity-75"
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
        className={`min-h-0 flex-1 overflow-y-auto ${activeTab === "design" ? "block" : "hidden"}`}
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
                className="mt-1 h-9 w-full rounded-[7px] border border-line px-3 text-sm text-ink outline-none focus:border-[#284c3e] focus:ring-2 focus:ring-[#284c3e]/20"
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
                  className="mt-1 h-9 w-full rounded-[7px] border border-line px-3 text-sm text-ink outline-none focus:border-[#284c3e] focus:ring-2 focus:ring-[#284c3e]/20"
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
                  className="rounded-[7px] bg-[#284c3e] px-3 py-2 text-sm font-semibold text-white"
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
