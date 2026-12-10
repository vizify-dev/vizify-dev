import type { ResumeEducation } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";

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
  function updateEducation(index: number, patch: Partial<ResumeEducation>) {
    onChange(education.map((item, current) => (current === index ? { ...item, ...patch } : item)));
  }

  return (
    <SectionCard title="Education" summary={getSummary(education)}>
      <div className="space-y-[10px]">
        {education.map((item, index) => (
          <article key={item.id} className="rounded-xl bg-sunken p-4">
            <div className="grid gap-[10px] sm:grid-cols-2">
              <label className={labelClass}>
                Degree
                <input
                  className={fieldClass}
                  value={item.degree}
                  placeholder="Degree or qualification"
                  onChange={(event) => updateEducation(index, { degree: event.target.value })}
                />
              </label>
              <label className={labelClass}>
                Institution
                <input
                  className={fieldClass}
                  value={item.institution}
                  placeholder="Institution"
                  onChange={(event) => updateEducation(index, { institution: event.target.value })}
                />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Dates
                <input
                  className={fieldClass}
                  value={item.dates}
                  placeholder="e.g. 2019–2023"
                  onChange={(event) => updateEducation(index, { dates: event.target.value })}
                />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Details
                <textarea
                  className={`${textAreaClass} min-h-[65px] resize-y`}
                  value={item.details.split("|").join("\n")}
                  placeholder="Relevant coursework, honors, or details"
                  onChange={(event) =>
                    updateEducation(index, { details: event.target.value.split(/\r?\n/).join("|") })
                  }
                />
              </label>
            </div>
            <button
              type="button"
              className="mt-[8px] text-sm font-semibold text-red-700 hover:underline"
              onClick={() => onChange(education.filter((_, current) => current !== index))}
            >
              Remove education
            </button>
          </article>
        ))}
      </div>
      <button
        type="button"
        className="mt-[12px] rounded-[7px] border border-line px-[11px] py-[7px] text-sm font-semibold text-ink hover:bg-sunken"
        onClick={() =>
          onChange([
            ...education,
            {
              id: `education:new:${Date.now()}`,
              sourceIndex: null,
              section: "Education",
              degree: "",
              institution: "",
              dates: "",
              details: "",
            },
          ])
        }
      >
        + Add education
      </button>
    </SectionCard>
  );
}
