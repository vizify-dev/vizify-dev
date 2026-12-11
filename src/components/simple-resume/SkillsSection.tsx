"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import SectionCard from "./SectionCard";
import { fieldClass } from "./fieldStyles";

export default function SkillsSection({
  skills,
  onChange,
}: {
  skills: string[];
  onChange: (skills: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const preview = skills.slice(0, 3).join(", ");
  const summary = `${skills.length} ${skills.length === 1 ? "skill" : "skills"}${
    preview ? ` · ${preview}` : ""
  }`;

  function addSkill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const skill = draft.trim();
    if (!skill || skills.some((item) => item.toLowerCase() === skill.toLowerCase())) return;
    onChange([...skills, skill]);
    setDraft("");
  }

  return (
    <SectionCard title="Skills" summary={summary}>
      <form className="flex gap-2" onSubmit={addSkill}>
        <input
          className={`h-[43px] min-w-0 flex-1 ${fieldClass}`}
          aria-label="Add a skill"
          placeholder="Add a skill (e.g. GraphQL, Redis)"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button
          type="submit"
          className="h-[43px] shrink-0 rounded-lg bg-[#284c3e] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!draft.trim()}
        >
          Add
        </button>
      </form>
      <div className="flex flex-wrap gap-2">
        {skills.map((skill, index) => (
          <button
            key={`${skill}:${index}`}
            type="button"
            aria-label={`Remove ${skill}`}
            className="inline-flex items-center gap-2 rounded-full border border-[#E3E2DA] bg-[#FAF9F5] px-3 py-1.5 text-[13px] font-medium text-[#171F1B] hover:border-[#B5C4B7] hover:bg-[#F4F6F1]"
            onClick={() => onChange(skills.filter((_, current) => current !== index))}
          >
            {skill}
            <span aria-hidden="true" className="text-[#66716B]">
              ×
            </span>
          </button>
        ))}
      </div>
    </SectionCard>
  );
}
