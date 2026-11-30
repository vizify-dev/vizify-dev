"use client";

import { useState } from "react";
import type { ResumeData } from "@/lib/resume/form";
import SectionCard from "./SectionCard";

const fieldClass =
  "mt-1 h-8 w-full min-w-0 rounded-[7px] border border-line bg-white px-3 text-xs text-ink outline-none focus:border-[#284c3e] focus:ring-2 focus:ring-[#284c3e]/20";
const textAreaClass =
  "mt-1 w-full min-w-0 rounded-[7px] border border-line bg-white px-3 py-2 text-xs text-ink outline-none focus:border-[#284c3e] focus:ring-2 focus:ring-[#284c3e]/20";
const labelClass = "block min-w-0 text-[10px] font-medium text-ink3";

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
          <label className={`${labelClass} sm:col-span-2`}>
            Phone
            <input
              className={fieldClass}
              type="tel"
              value={profile.phone}
              placeholder="e.g. +1 555 123 4567"
              onChange={(event) => updateProfile("phone", event.target.value)}
            />
          </label>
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
