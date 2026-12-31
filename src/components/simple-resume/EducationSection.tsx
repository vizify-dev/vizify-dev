"use client";

import { useState } from "react";
import type { ResumeEducation } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import EducationDateRangePicker from "./EducationDateRangePicker";
import { fieldClass } from "./fieldStyles";

const educationPlaceholders = new Set(["institution", "add your degree", "year"]);

function getSummary(education: ResumeEducation[]) {
  if (!education.length) return "";
  const institutions = education
    .map((item) => item.institution.trim())
    .filter((value) => !educationPlaceholders.has(value.toLowerCase()));
  return `${education.length} ${education.length === 1 ? "degree" : "degrees"}${
    institutions.length
      ? ` · ${institutions[0]}${institutions.length > 1 ? ` · +${institutions.length - 1} more` : ""}`
      : ""
  }`;
}

export default function EducationSection({
  education,
  onChange,
  onClearSample,
}: {
  education: ResumeEducation[];
  onChange: (education: ResumeEducation[]) => void;
  onClearSample?: () => void;
}) {
  const [datePickerId, setDatePickerId] = useState<string | null>(null);
  const entries = education.length
    ? education
    : [
        {
          id: "education:draft",
          sourceIndex: null,
          section: "Education",
          degree: "",
          institution: "",
          dates: "",
          details: "",
        },
      ];

  function updateEducation(index: number, patch: Partial<ResumeEducation>) {
    onChange(entries.map((item, current) => (current === index ? { ...item, ...patch } : item)));
  }

  function removeEducation(index: number) {
    onChange(education.filter((_, current) => current !== index));
    setDatePickerId(null);
  }

  return (
    <SectionCard
      title="Education"
      summary={getSummary(education)}
      sample={education.some((item) => Object.keys(item.sampleFields ?? {}).length > 0)}
      onClearSample={onClearSample}
    >
      <div className="space-y-[10px]">
        {entries.map((item, index) => (
          <article key={item.id} className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
            {Object.keys(item.sampleFields ?? {}).length > 0 && (
              <p className="text-xs font-semibold text-amber-900 sm:col-span-2">
                Sample data entry
              </p>
            )}
            <input
              aria-label="Degree"
              className={`${fieldClass} sm:col-span-2`}
              value={item.degree}
              placeholder="Degree"
              onChange={(event) => updateEducation(index, { degree: event.target.value })}
            />
            <input
              aria-label="Institution"
              className={fieldClass}
              value={item.institution}
              placeholder="Institution"
              onChange={(event) => updateEducation(index, { institution: event.target.value })}
            />
            <div className="min-w-0">
              <label
                htmlFor={`education-years-${index}`}
                className="mb-1.5 block text-[12px] font-medium text-[#545454]"
              >
                Years
              </label>
              <div className="flex min-w-0 gap-2">
                <input
                  id={`education-years-${index}`}
                  aria-label="Years"
                  className={`${fieldClass} mt-0 flex-1`}
                  value={item.dates}
                  placeholder="Years"
                  onChange={(event) => updateEducation(index, { dates: event.target.value })}
                />
                <button
                  type="button"
                  id={`education-date-picker-trigger-${index}`}
                  aria-label={`Choose dates for ${item.degree || "education"}`}
                  aria-controls={`education-date-picker-${index}`}
                  aria-expanded={datePickerId === item.id}
                  title="Choose dates"
                  className="flex h-[43px] w-[43px] shrink-0 items-center justify-center rounded-lg border border-[#e2e2e2] bg-white text-[#526077] transition-colors hover:border-[#276ef1] hover:text-[#276ef1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#276ef1]"
                  onClick={() => {
                    if (datePickerId === item.id) {
                      setDatePickerId(null);
                      return;
                    }
                    setDatePickerId(item.id);
                  }}
                >
                  <svg
                    aria-hidden="true"
                    className="size-[18px]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M16 3v4M8 3v4M3 10h18" />
                  </svg>
                </button>
              </div>
              {datePickerId === item.id && (
                <EducationDateRangePicker
                  id={`education-date-picker-${index}`}
                  dates={item.dates}
                  degree={item.degree || "degree"}
                  onApply={(dates) => updateEducation(index, { dates })}
                  onClose={() => setDatePickerId(null)}
                />
              )}
            </div>
            {education.length > 1 && (
              <button
                type="button"
                aria-label="Remove education"
                className="justify-self-end rounded-md px-3 py-2 text-xs font-semibold text-[#757575] transition-colors hover:bg-[#F6F5EF] hover:text-red-700"
                onClick={() => removeEducation(index)}
              >
                Remove education
              </button>
            )}
          </article>
        ))}
      </div>
    </SectionCard>
  );
}
