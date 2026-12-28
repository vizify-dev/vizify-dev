"use client";

import { useMemo, useState } from "react";
import type { ResumeTemplateCategory, ThemeOption } from "@/lib/resume/resume";

type AtsTemplate = Pick<ThemeOption, "id" | "name" | "category" | "ats">;

const categories: Array<{ id: ResumeTemplateCategory | "all"; label: string }> = [
  { id: "all", label: "All Templates" },
  { id: "engineering", label: "Engineering" },
  { id: "students", label: "Students & Interns" },
  { id: "data-ai", label: "Data & AI" },
  { id: "product-design", label: "Product & Design" },
  { id: "business-finance", label: "Business & Finance" },
];

export default function AtsTemplateFilters({
  themes,
  selectedThemeId,
  photoSet,
  onSelect,
}: {
  themes: AtsTemplate[];
  selectedThemeId?: string;
  photoSet: boolean;
  onSelect: (themeId: string) => void;
}) {
  const [category, setCategory] = useState<ResumeTemplateCategory | "all">("all");
  const templates = useMemo(
    () => themes.filter((theme) => category === "all" || theme.category === category),
    [category, themes],
  );

  return (
    <section
      aria-label="ATS resume templates"
      className="rounded-2xl border border-[#0B1220]/[0.08] bg-white p-4 shadow-sm sm:p-5"
      style={{ fontFamily: '"Hanken Grotesk", sans-serif' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-ink">ATS resume templates</h2>
        <p className="text-xs text-ink3">
          Showing {templates.length} of {themes.length} templates
        </p>
      </div>
      <div
        aria-label="Template categories"
        className="mt-3 flex max-w-full gap-2 overflow-x-auto pb-1"
        role="group"
      >
        {categories.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={category === id}
            onClick={() => setCategory(id)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === id
                ? "border-[#0B1220] bg-[#0B1220] text-white"
                : "border-line bg-white text-[#0B1220] hover:border-[#2563EB]"
            } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]`}
          >
            {label}
          </button>
        ))}
      </div>
      {photoSet && (
        <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          Photo is ignored in ATS templates.
        </p>
      )}
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {templates.map((theme) => (
          <button
            key={theme.id}
            type="button"
            aria-label={`${theme.name} ATS-friendly`}
            aria-pressed={selectedThemeId === theme.id}
            title={theme.name}
            onClick={() => onSelect(theme.id)}
            className={`min-w-0 rounded-lg border p-3 text-left transition-colors ${
              selectedThemeId === theme.id
                ? "border-[#0B1220] bg-[#EFF7FF]"
                : "border-line bg-white hover:border-[#2563EB]"
            } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]`}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-semibold text-ink">{theme.name}</span>
              {theme.ats && (
                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
                  ATS-friendly
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
