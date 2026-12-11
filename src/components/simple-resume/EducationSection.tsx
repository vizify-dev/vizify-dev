import type { ResumeEducation } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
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
}: {
  education: ResumeEducation[];
  onChange: (education: ResumeEducation[]) => void;
}) {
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
            <input
              aria-label="Years"
              className={fieldClass}
              value={item.dates}
              placeholder="Years"
              onChange={(event) => updateEducation(index, { dates: event.target.value })}
            />
          </article>
        ))}
      </div>
    </SectionCard>
  );
}
