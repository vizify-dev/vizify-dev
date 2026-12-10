"use client";

import { useState } from "react";
import SectionCard from "./SectionCard";
import { inputBoxClass } from "./fieldStyles";

export default function SkillsSection({
  skills,
  onChange,
}: {
  skills: string[];
  onChange: (skills: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const preview = skills.slice(0, 3).join(", ");
  const summary = `${skills.length} ${skills.length === 1 ? "skill" : "skills"}${
    preview ? ` · ${preview}` : ""
  }`;

  function addSkill() {
    const skill = draft.trim();
    if (!skill || skills.some((item) => item.toLowerCase() === skill.toLowerCase())) return false;
    onChange([...skills, skill]);
    setDraft("");
    return true;
  }

  return (
    <SectionCard title="Skills" summary={summary}>
      <div className="flex flex-wrap gap-[7px]">
        {skills.map((skill, index) => (
          <span
            key={`${skill}:${index}`}
            className="inline-flex items-center gap-[7px] rounded-[5px] bg-sunken px-[9px] py-[5px] text-sm font-medium text-ink"
          >
            {skill}
            <button
              type="button"
              aria-label={`Remove ${skill}`}
              className="font-bold text-[#5e7568] hover:text-red-700"
              onClick={() => onChange(skills.filter((_, current) => current !== index))}
            >
              ×
            </button>
          </span>
        ))}
        <button
          type="button"
          className="px-[2px] py-[5px] text-xs font-bold text-[#24483b] hover:underline"
          onClick={() => setFormOpen((open) => !open)}
        >
          + Add skill
        </button>
      </div>
      {formOpen && (
        <form
          className="mt-[10px] flex gap-[8px]"
          onSubmit={(event) => {
            event.preventDefault();
            if (addSkill()) setFormOpen(false);
          }}
        >
          <input
            className={`h-9 min-w-0 flex-1 ${inputBoxClass}`}
            autoFocus
            aria-label="Add a skill"
            placeholder="Type a skill and press Enter"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                setDraft("");
                setFormOpen(false);
              }
            }}
          />
          <button
            type="submit"
            className="h-9 shrink-0 rounded-[7px] bg-[#284c3e] px-3 text-sm font-semibold text-white"
          >
            Add
          </button>
        </form>
      )}
    </SectionCard>
  );
}
