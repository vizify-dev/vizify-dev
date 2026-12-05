"use client";

import { useState } from "react";
import { isPhoneLike, type ResumeData } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";

function PhoneField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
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
          setDraft(event.target.value);
          setError("");
        }}
        onBlur={() => {
          if (!draft || isPhoneLike(draft)) {
            onChange(draft);
          } else {
            setError("Enter a phone number using digits and common phone symbols.");
          }
        }}
      />
      {error && <span className="text-[10px] text-red-700">{error}</span>}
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
  const updateProfile = (field: keyof ResumeData["profile"], value: string) => {
    onChange({ ...data, profile: { ...profile, [field]: value } });
  };

  return (
    <SectionCard title="About you" summary={summary} defaultOpen>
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
        <label className={labelClass}>
          Email
          <input
            className={fieldClass}
            type="email"
            value={profile.email}
            placeholder="you@example.com"
            onChange={(event) => updateProfile("email", event.target.value)}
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
        {phoneOpen || profile.phone ? (
          <PhoneField
            key={profile.phone}
            value={profile.phone}
            onChange={(value) => updateProfile("phone", value)}
          />
        ) : (
          <button
            type="button"
            className="justify-self-start text-[10px] font-medium text-accent-light hover:underline sm:col-span-2"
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
