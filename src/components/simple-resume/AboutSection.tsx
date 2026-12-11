"use client";

import { useState } from "react";
import type { ResumeData } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";

function useFieldDraft(value: string) {
  const [draft, setDraft] = useState({ source: value, value });
  return [
    draft.source === value ? draft.value : value,
    (next: string) => setDraft({ source: value, value: next }),
  ] as const;
}

function EmailField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useFieldDraft(value);
  const [error, setError] = useState("");

  return (
    <label className={labelClass}>
      Email
      <input
        className={fieldClass}
        type="email"
        value={draft}
        placeholder="you@example.com"
        aria-invalid={Boolean(error)}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          setError("");
          onChange(next);
        }}
        onBlur={(event) => {
          if (!draft || event.currentTarget.validity.valid) {
            onChange(draft);
          } else {
            setError("Enter a valid email address.");
          }
        }}
      />
      {error && <span className="text-xs text-red-700">{error}</span>}
    </label>
  );
}

function LinkField({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useFieldDraft(value);
  const [error, setError] = useState("");

  return (
    <label className={labelClass}>
      {label}
      <input
        className={fieldClass}
        value={draft}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        onChange={(event) => {
          setDraft(event.target.value);
          setError("");
        }}
        onBlur={() => {
          if (!draft || /^(https?:\/\/|www\.|[\w-]+(?:\.[\w-]+)+(?:[/:?#]|$))/i.test(draft)) {
            onChange(draft);
          } else {
            setError("Enter a website URL.");
          }
        }}
      />
      {error && <span className="text-xs text-red-700">{error}</span>}
    </label>
  );
}

export default function AboutSection({
  data,
  onChange,
}: {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
}) {
  const { profile } = data;
  const summary = [profile.name, profile.title, profile.location]
    .map((value) => value.trim())
    .filter(Boolean)
    .join(" · ");
  const complete = [profile.name, profile.title, profile.email, profile.location].every((value) =>
    value.trim(),
  );
  const updateProfile = (field: keyof ResumeData["profile"], value: string) => {
    onChange({ ...data, profile: { ...profile, [field]: value } });
  };

  return (
    <SectionCard
      title="About you"
      summary={summary}
      status={complete ? "Complete" : "In progress"}
      defaultOpen
    >
      <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
        <label className={labelClass}>
          Full name
          <input
            className={fieldClass}
            value={profile.name}
            placeholder="Your name"
            onChange={(event) => updateProfile("name", event.target.value)}
          />
        </label>
        <label className={labelClass}>
          Role headline
          <input
            className={fieldClass}
            value={profile.title}
            placeholder="e.g. Product Manager"
            onChange={(event) => updateProfile("title", event.target.value)}
          />
        </label>
        <label className={labelClass}>
          Location
          <input
            className={fieldClass}
            value={profile.location}
            placeholder="City, Country"
            onChange={(event) => updateProfile("location", event.target.value)}
          />
        </label>
        <EmailField value={profile.email} onChange={(value) => updateProfile("email", value)} />
        <LinkField
          label="GitHub or portfolio"
          value={profile.website}
          placeholder="github.com/you"
          onChange={(value) => updateProfile("website", value)}
        />
        <LinkField
          label="LinkedIn"
          value={profile.linkedin}
          placeholder="linkedin.com/in/you"
          onChange={(value) => updateProfile("linkedin", value)}
        />
        <label className={`${labelClass} sm:col-span-2`}>
          Profile introduction
          <textarea
            className={`${textAreaClass} min-h-[90px] resize-y`}
            value={profile.summary}
            placeholder="Write a short professional summary"
            onChange={(event) => updateProfile("summary", event.target.value)}
          />
        </label>
      </div>
    </SectionCard>
  );
}
