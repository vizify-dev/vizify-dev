"use client";

import { useState } from "react";
import { isPhoneLike, type ResumeData } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";

function useFieldDraft(value: string) {
  const [draft, setDraft] = useState({ source: value, value });
  return [
    draft.source === value ? draft.value : value,
    (next: string) => setDraft({ source: value, value: next }),
  ] as const;
}

function PhoneField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useFieldDraft(value);
  const [error, setError] = useState("");

  return (
    <label className={`${labelClass} sm:col-span-2`}>
      Phone
      <input
        className={fieldClass}
        type="tel"
        value={draft}
        placeholder="e.g. +1 555 123 4567"
        aria-invalid={Boolean(error)}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          setError("");
          if (!next || isPhoneLike(next)) onChange(next);
        }}
        onBlur={() => {
          if (!draft || isPhoneLike(draft)) {
            onChange(draft);
          } else {
            setError("Enter a phone number using digits and common phone symbols.");
          }
        }}
      />
      {error && <span className="text-xs text-red-700">{error}</span>}
    </label>
  );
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

export default function AboutSection({
  data,
  onChange,
}: {
  data: ResumeData;
  onChange: (data: ResumeData) => void;
}) {
  const [phoneOpen, setPhoneOpen] = useState(false);
  const { profile } = data;
  const summary = [profile.name, profile.title, profile.email, profile.location, profile.phone]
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
    <SectionCard title="About you" summary={summary} status={complete ? "Complete" : "In progress"}>
      <div className="grid gap-2 sm:grid-cols-2">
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
          Job title
          <input
            className={fieldClass}
            value={profile.title}
            placeholder="e.g. Product Manager"
            onChange={(event) => updateProfile("title", event.target.value)}
          />
        </label>
        <EmailField value={profile.email} onChange={(value) => updateProfile("email", value)} />
        <label className={labelClass}>
          Location
          <input
            className={fieldClass}
            value={profile.location}
            placeholder="City, Country"
            onChange={(event) => updateProfile("location", event.target.value)}
          />
        </label>
        {phoneOpen || profile.phone ? (
          <PhoneField value={profile.phone} onChange={(value) => updateProfile("phone", value)} />
        ) : (
          <button
            type="button"
            className="justify-self-start text-xs font-medium text-accent-light hover:underline sm:col-span-2"
            onClick={() => setPhoneOpen(true)}
          >
            + Add phone number
          </button>
        )}
        <label className={`${labelClass} sm:col-span-2`}>
          Summary
          <textarea
            className={`${textAreaClass} min-h-[58px] resize-y`}
            value={profile.summary}
            placeholder="Write a short professional summary"
            onChange={(event) => updateProfile("summary", event.target.value)}
          />
        </label>
      </div>
    </SectionCard>
  );
}
