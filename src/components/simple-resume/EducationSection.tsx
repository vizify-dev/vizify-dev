"use client";

import { useState } from "react";
import type { ResumeEducation } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass } from "./fieldStyles";

const educationPlaceholders = new Set(["institution", "add your degree", "year"]);
const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const monthToken =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";

function parseMonthToken(token: string | undefined, defaultMonth: string) {
  if (!token) return "";
  const year = token.match(/(?:19|20|21)\d{2}/)?.[0];
  if (!year) return "";

  const explicitMonth = token.match(/-(0[1-9]|1[0-2])$/)?.[1];
  const namedMonth = token
    .match(/^([a-z]+)\s/i)?.[1]
    ?.slice(0, 3)
    .toLowerCase();
  const namedMonthIndex = monthNames.findIndex((month) => month.toLowerCase() === namedMonth);
  const month =
    explicitMonth ??
    (namedMonthIndex >= 0 ? `${namedMonthIndex + 1}`.padStart(2, "0") : defaultMonth);

  return `${year}-${month}`;
}

function parseDateRange(value: string) {
  const tokens =
    value.match(
      new RegExp(
        `${monthToken}\\s+(?:19|20|21)\\d{2}|(?:19|20|21)\\d{2}(?:-(?:0[1-9]|1[0-2]))?`,
        "gi",
      ),
    ) ?? [];

  return {
    start: parseMonthToken(tokens[0], "01"),
    end: parseMonthToken(tokens[1], "12"),
  };
}

function formatMonth(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})$/);
  if (!match) return "";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)));
}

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
}: {
  education: ResumeEducation[];
  onChange: (education: ResumeEducation[]) => void;
}) {
  const [datePickerId, setDatePickerId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState({ start: "", end: "" });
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

  return (
    <SectionCard title="Education" summary={getSummary(education)}>
      <div className="space-y-[10px]">
        {entries.map((item, index) => (
          <article key={item.id} className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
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
                    setDateRange(parseDateRange(item.dates));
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
                <div
                  id={`education-date-picker-${index}`}
                  role="group"
                  aria-label={`Education date range for ${item.degree || "degree"}`}
                  className="mt-2 rounded-lg border border-[#e2e2e2] bg-white p-3 shadow-sm"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <label className="min-w-0 text-[11px] font-medium text-[#545454]">
                      Start date
                      <input
                        aria-label={`Start date for ${item.degree || "education"}`}
                        type="month"
                        className="mt-1 h-10 w-full min-w-0 rounded-md border border-[#e2e2e2] bg-white px-2 text-[12px] text-black focus:border-[#276ef1] focus:outline-none"
                        value={dateRange.start}
                        onChange={(event) =>
                          setDateRange((range) => ({ ...range, start: event.target.value }))
                        }
                      />
                    </label>
                    <label className="min-w-0 text-[11px] font-medium text-[#545454]">
                      End date
                      <input
                        aria-label={`End date for ${item.degree || "education"}`}
                        type="month"
                        className="mt-1 h-10 w-full min-w-0 rounded-md border border-[#e2e2e2] bg-white px-2 text-[12px] text-black focus:border-[#276ef1] focus:outline-none"
                        value={dateRange.end}
                        onChange={(event) =>
                          setDateRange((range) => ({ ...range, end: event.target.value }))
                        }
                      />
                    </label>
                  </div>
                  <div className="mt-3 flex justify-between gap-2">
                    <button
                      type="button"
                      className="rounded-md px-2 py-1.5 text-xs font-medium text-[#526077] hover:bg-[#F6F6F6]"
                      onClick={() => {
                        updateEducation(index, { dates: "" });
                        setDatePickerId(null);
                      }}
                    >
                      Clear
                    </button>
                    <button
                      type="button"
                      disabled={!dateRange.start && !dateRange.end}
                      className="rounded-md bg-[#0B1220] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-50"
                      onClick={() => {
                        const dates = [formatMonth(dateRange.start), formatMonth(dateRange.end)]
                          .filter(Boolean)
                          .join(" – ");
                        updateEducation(index, { dates });
                        setDatePickerId(null);
                      }}
                    >
                      Apply dates
                    </button>
                  </div>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </SectionCard>
  );
}
