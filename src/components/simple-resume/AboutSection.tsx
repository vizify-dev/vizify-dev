"use client";

import { useState } from "react";
import type { ResumeData } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";
import { clearResumeSampleSection } from "@/lib/resume/form";

function useFieldDraft(value: string) {
  const [draft, setDraft] = useState({ source: value, value });
  return [
    draft.source === value ? draft.value : value,
    (next: string) => setDraft({ source: value, value: next }),
  ] as const;
}

function EmailField({
  value,
  onChange,
  sample = false,
}: {
  value: string;
  onChange: (value: string) => void;
  sample?: boolean;
}) {
  const [draft, setDraft] = useFieldDraft(value);
  const [error, setError] = useState("");

  return (
    <label className={labelClass}>
      Email {sample && <SampleMark />}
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
  sample = false,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  sample?: boolean;
}) {
  const [draft, setDraft] = useFieldDraft(value);
  const [error, setError] = useState("");

  return (
    <label className={labelClass}>
      {label} {sample && <SampleMark />}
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

function SampleMark() {
  return (
    <span className="ml-1 inline-flex rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-900">
      Sample
    </span>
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
  const complete =
    [profile.name, profile.title, profile.email, profile.location].every((value) => value.trim()) &&
    !Object.keys(profile.sampleFields ?? {}).length;
  const sample = Boolean(Object.keys(profile.sampleFields ?? {}).length);
  const updateProfile = (field: keyof ResumeData["profile"], value: string) => {
    onChange({ ...data, profile: { ...profile, [field]: value } });
  };

  return (
    <SectionCard
      title="About you"
      summary={summary}
      status={sample ? "In progress" : complete ? "Complete" : "In progress"}
      sample={sample}
      onClearSample={() => onChange(clearResumeSampleSection(data, "about"))}
      defaultOpen
    >
      <div className="grid gap-x-3 gap-y-2 sm:grid-cols-2">
        <label className={labelClass}>
          Full name {profile.sampleFields?.name && <SampleMark />}
          <input
            className={fieldClass}
            value={profile.name}
            placeholder="Your name"
            onChange={(event) => updateProfile("name", event.target.value)}
          />
        </label>
        <label className={labelClass}>
          Role headline {profile.sampleFields?.title && <SampleMark />}
          <input
            className={fieldClass}
            value={profile.title}
            placeholder="e.g. Product Manager"
            onChange={(event) => updateProfile("title", event.target.value)}
          />
        </label>
        <label className={labelClass}>
          Location {profile.sampleFields?.location && <SampleMark />}
          <input
            className={fieldClass}
            value={profile.location}
            placeholder="City, Country"
            onChange={(event) => updateProfile("location", event.target.value)}
          />
        </label>
        <EmailField
          value={profile.email}
          sample={Boolean(profile.sampleFields?.email)}
          onChange={(value) => updateProfile("email", value)}
        />
        <LinkField
          label="GitHub or portfolio"
          value={profile.website}
          placeholder="github.com/you"
          sample={Boolean(profile.sampleFields?.website)}
          onChange={(value) => updateProfile("website", value)}
        />
        <LinkField
          label="LinkedIn"
          value={profile.linkedin}
          placeholder="linkedin.com/in/you"
          sample={Boolean(profile.sampleFields?.linkedin)}
          onChange={(value) => updateProfile("linkedin", value)}
        />
        <label className={`${labelClass} sm:col-span-2`}>
          Profile introduction {profile.sampleFields?.summary && <SampleMark />}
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
