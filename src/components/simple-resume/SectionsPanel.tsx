"use client";

import { useState } from "react";
import {
  RESUME_SECTION_IDS,
  type ResumeData,
  type NormalizedResumeStyleSettings,
  type ResumeSectionId,
} from "@/lib/resume/form";

const sectionLabels: Record<ResumeSectionId, string> = {
  about: "Profile",
  experience: "Experience",
  skills: "Skills",
  projects: "Projects",
  education: "Education",
  awards: "Certifications",
  languages: "Languages",
  references: "References",
  other: "Other",
};

function getSectionCount(data: ResumeData, id: ResumeSectionId) {
  if (id === "about") return data.profile.summary ? 1 : 0;
  if (id === "experience") return data.jobs.length;
  if (id === "skills") return data.skills.length;
  if (id === "projects") return data.projects.length;
  if (id === "education") return data.education.length;

  if (id === "awards") return data.certifications.length;
  const sectionColumn = data.columns.section;
  return data.sourceRows.filter((row) => {
    const section = (row[sectionColumn] ?? "").trim().toLowerCase();
    if (id === "languages") return /language/.test(section);
    if (id === "references") return /reference/.test(section);
    if (id === "other") {
      return !/name|contact|email|about|profile|summary|experience|work|skill|project|education|award|certif|honou?r|language|reference/.test(
        section,
      );
    }
    return false;
  }).length;
}

function isResumeSectionId(id: string): id is ResumeSectionId {
  return RESUME_SECTION_IDS.some((sectionId) => sectionId === id);
}

export default function SectionsPanel({
  data,
  style,
  onStyleChange,
  onDataChange,
}: {
  data: ResumeData;
  style: NormalizedResumeStyleSettings;
  onStyleChange: (style: NormalizedResumeStyleSettings) => void;
  onDataChange: (data: ResumeData) => void;
}) {
  const [addingSection, setAddingSection] = useState(false);
  const [customTitle, setCustomTitle] = useState("");
  const [draggedSection, setDraggedSection] = useState<ResumeSectionId | null>(null);
  const sections = style.sectionOrder.filter(
    (id) => getSectionCount(data, id) > 0 || style.hiddenSections.includes(id),
  );
  const visibleCount = sections.filter((id) => !style.hiddenSections.includes(id)).length + 1;

  const moveSection = (section: ResumeSectionId, direction: -1 | 1) => {
    const order = [...style.sectionOrder];
    const displayedIndex = sections.indexOf(section);
    const target = sections[displayedIndex + direction];
    if (!target) return;
    const index = order.indexOf(section);
    const nextIndex = order.indexOf(target);
    if (index < 0 || nextIndex < 0) return;
    [order[index], order[nextIndex]] = [order[nextIndex], order[index]];
    onStyleChange({ ...style, sectionOrder: order });
  };

  const moveSectionBefore = (section: ResumeSectionId, target: ResumeSectionId) => {
    if (section === target) return;
    const order = [...style.sectionOrder];
    const sectionIndex = order.indexOf(section);
    const targetIndex = order.indexOf(target);
    if (sectionIndex < 0 || targetIndex < 0) return;
    order.splice(sectionIndex, 1);
    order.splice(order.indexOf(target), 0, section);
    onStyleChange({ ...style, sectionOrder: order });
  };

  const toggleSection = (section: ResumeSectionId) => {
    const isHidden = style.hiddenSections.includes(section);
    onStyleChange({
      ...style,
      hiddenSections: isHidden
        ? style.hiddenSections.filter((item) => item !== section)
        : [...style.hiddenSections, section],
    });
  };

  function addCustomSection() {
    const title = customTitle.trim();
    if (!title) return;
    const rowLength = Math.max(
      data.sourceRows[0]?.length ?? 0,
      ...Object.values(data.columns).map((column) => column + 1),
    );
    const row = Array.from({ length: rowLength }, () => "");
    row[data.columns.section] = title;
    onDataChange({ ...data, sourceRows: [...data.sourceRows, row] });
    setCustomTitle("");
    setAddingSection(false);
  }

  return (
    <section
      aria-label="Sections"
      className="m-4 min-h-0 overflow-y-auto rounded-xl border border-[#e1e6dc] bg-white p-5 sm:p-6 min-[900px]:m-0 min-[900px]:flex-1"
    >
      <div className="rounded-lg bg-[#eef2eb] p-4">
        <p className="text-xs font-semibold text-[#284c3e]">
          Built for {data.profile.title || "your profession"}
        </p>
        <p className="mt-2 text-sm leading-6 text-ink3">
          {data.profile.title.toLowerCase().includes("engineer")
            ? "Experience → Skills → Projects is a strong starting point for technical roles. Your most relevant work comes first."
            : "Lead with the sections that best support your next role. Your most relevant experience comes first."}
        </p>
      </div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-ink3">
          On your resume
        </h2>
        <span className="text-xs font-medium text-ink3">{visibleCount} sections visible</span>
      </div>
      <div className="mt-3 flex min-h-[70px] items-center justify-between rounded-xl border border-[#e1e0d7] bg-white px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-ink">Personal details</p>
          <p className="mt-0.5 text-xs text-ink3">Always at the top</p>
        </div>
        <span className="text-xs font-medium text-ink3">Fixed</span>
      </div>
      <div className="mt-2 space-y-2">
        {sections.map((id, index) => {
          const count = getSectionCount(data, id);
          const hidden = style.hiddenSections.includes(id);
          return (
            <div
              key={id}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }}
              onDrop={(event) => {
                event.preventDefault();
                const draggedId = draggedSection ?? event.dataTransfer.getData("text/plain");
                if (isResumeSectionId(draggedId)) moveSectionBefore(draggedId, id);
                setDraggedSection(null);
              }}
              className={`flex min-h-[70px] items-center gap-3 rounded-xl border px-3 py-3 transition-colors hover:border-[#b8cdb5] ${
                draggedSection === id
                  ? "border-line bg-[#f8f9f6] opacity-60"
                  : hidden
                    ? "border-line bg-[#f8f9f6] opacity-70"
                    : "border-[#e1e0d7] bg-white"
              }`}
            >
              <span
                role="img"
                aria-label={`Drag ${sectionLabels[id]} to reorder`}
                draggable
                onDragStart={(event) => {
                  setDraggedSection(id);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", id);
                }}
                onDragEnd={() => setDraggedSection(null)}
                className="grid size-5 shrink-0 cursor-grab place-items-center text-[#87938b] active:cursor-grabbing"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 16"
                  className="size-3.5"
                  fill="currentColor"
                >
                  <circle cx="3" cy="3" r="1" />
                  <circle cx="9" cy="3" r="1" />
                  <circle cx="3" cy="8" r="1" />
                  <circle cx="9" cy="8" r="1" />
                  <circle cx="3" cy="13" r="1" />
                  <circle cx="9" cy="13" r="1" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{sectionLabels[id]}</p>
                <p className="mt-0.5 text-xs text-ink3">
                  {id === "about"
                    ? "Your professional introduction"
                    : id === "experience"
                      ? `${count} ${count === 1 ? "role" : "roles"}`
                      : id === "skills"
                        ? `${count} ${count === 1 ? "skill" : "skills"}`
                        : id === "projects"
                          ? `${count} ${count === 1 ? "project" : "projects"}`
                          : id === "education"
                            ? `${count} ${count === 1 ? "degree" : "degrees"}`
                            : id === "awards"
                              ? `${count} ${count === 1 ? "certification" : "certifications"}`
                              : `${count} ${count === 1 ? "item" : "items"}`}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${sectionLabels[id]} up`}
                  disabled={index === 0}
                  onClick={() => moveSection(id, -1)}
                  className="grid size-6 place-items-center rounded-md text-[#7b8780] hover:bg-[#f3f4ee] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  >
                    <path d="M8 14V2m-4.5 4.5L8 2l4.5 4.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  aria-label={`Move ${sectionLabels[id]} down`}
                  disabled={index === sections.length - 1}
                  onClick={() => moveSection(id, 1)}
                  className="grid size-6 place-items-center rounded-md text-[#7b8780] hover:bg-[#f3f4ee] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  >
                    <path d="M8 2v12m4.5-4.5L8 14l-4.5-4.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-label={`Toggle ${sectionLabels[id]} visibility`}
                  aria-checked={!hidden}
                  disabled={count === 0}
                  onClick={() => toggleSection(id)}
                  className={`relative h-6 w-11 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    hidden ? "bg-[#d6d8d1]" : "bg-[#284c3e]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute top-1 size-4 rounded-full bg-white transition-transform ${
                      hidden ? "left-1" : "left-6"
                    }`}
                  />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {addingSection ? (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="Section title (e.g. Publications, Open Source, Speaking)"
              value={customTitle}
              onChange={(event) => setCustomTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") addCustomSection();
              }}
              placeholder="Section title (e.g. Publications, Open Source, Speaking)"
              className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2 text-sm text-ink outline-none focus:border-[#284c3e]"
            />
            <button
              type="button"
              disabled={!customTitle.trim()}
              onClick={addCustomSection}
              className="rounded-lg bg-[#284c3e] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => {
                setAddingSection(false);
                setCustomTitle("");
              }}
              className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink3"
            >
              Cancel
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              onStyleChange({
                ...style,
                sectionOrder: [...RESUME_SECTION_IDS],
                hiddenSections: [],
              })
            }
            className="min-h-11 w-full rounded-xl border border-[#e1e0d7] px-3 py-2 text-sm font-medium text-ink hover:bg-[#f8f9f6]"
          >
            Reset to recommended
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <button
            type="button"
            onClick={() => setAddingSection(true)}
            className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#e1e0d7] px-3 py-2 text-sm font-medium text-ink hover:bg-[#f8f9f6]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M8 3v10M3 8h10" />
            </svg>
            Add a section
          </button>
          <button
            type="button"
            onClick={() =>
              onStyleChange({
                ...style,
                sectionOrder: [...RESUME_SECTION_IDS],
                hiddenSections: [],
              })
            }
            className="min-h-11 rounded-xl border border-[#e1e0d7] px-3 py-2 text-sm font-medium text-ink hover:bg-[#f8f9f6]"
          >
            Reset to recommended
          </button>
        </div>
      )}
      <p className="mt-3 text-xs leading-5 text-ink3">
        Hidden sections are kept safely in your browser so you can restore them anytime.
      </p>
    </section>
  );
}
