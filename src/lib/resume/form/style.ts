/** Appearance settings: validation and the CSS overrides they produce. */
import type { ResumeStyleSettings } from "./types";

export const DEFAULT_RESUME_STYLE: ResumeStyleSettings = {
  accent: "#284c3e",
  typography: "editorial",
  textSize: 11,
  textSizeUnit: "pt",
};

const ACCENT_PATTERN = /^#[\da-f]{6}$/i;
const LEGACY_ACCENT_COLORS: Record<string, string> = {
  "#2563eb": "#6d87a8",
  "#0f766e": "#284c3e",
  "#be123c": "#a77990",
  "#7c3aed": "#6d87a8",
  "#d97706": "#b5814a",
};
const TEXT_SIZE_PT = { min: 10, max: 14 };
const PX_TO_PT = 0.75;

const SANS = '"Arial", "Helvetica Neue", sans-serif';
const SERIF = '"Georgia", "Times New Roman", serif';
const FONTS: Record<ResumeStyleSettings["typography"], { body: string; heading: string }> = {
  modern: { body: SANS, heading: SANS },
  classic: { body: SERIF, heading: SERIF },
  editorial: { body: '"Helvetica Neue", Arial, sans-serif', heading: SERIF },
};

function normalizeAccent(value: unknown): string {
  const accent = typeof value === "string" ? value.toLowerCase() : "";
  if (!ACCENT_PATTERN.test(accent)) return DEFAULT_RESUME_STYLE.accent;
  return LEGACY_ACCENT_COLORS[accent] ?? accent;
}

/** Sizes saved without a unit are legacy pixel values. */
function normalizeTextSize(value: unknown, unit: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return DEFAULT_RESUME_STYLE.textSize;
  const points = Math.round(unit === "pt" ? value : value * PX_TO_PT);
  return Math.min(TEXT_SIZE_PT.max, Math.max(TEXT_SIZE_PT.min, points));
}

export function normalizeResumeStyle(value: unknown): ResumeStyleSettings {
  if (!value || typeof value !== "object") return DEFAULT_RESUME_STYLE;
  const style = value as Partial<ResumeStyleSettings>;
  return {
    accent: normalizeAccent(style.accent),
    typography:
      style.typography === "classic" || style.typography === "editorial"
        ? style.typography
        : "modern",
    textSize: normalizeTextSize(style.textSize, style.textSizeUnit),
    textSizeUnit: "pt",
  };
}

export function applyResumeStyle(css: string, value: ResumeStyleSettings): string {
  const style = normalizeResumeStyle(value);
  const fonts = FONTS[style.typography];

  return `${css}
:root {
  --accent: ${style.accent};
  --body-font: ${fonts.body};
  --heading-font: ${fonts.heading};
  --resume-text-size: ${style.textSize}pt;
}
.resume {
  font-family: var(--body-font) !important;
  font-size: var(--resume-text-size) !important;
}
.resume .r-head h1,
.resume .r-role,
.resume .r-sec h2 {
  font-family: var(--heading-font) !important;
}
.resume .r-text,
.resume .r-sub,
.resume .r-bullets li,
.resume .r-list li,
.resume .r-skills li {
  font-size: var(--resume-text-size) !important;
}
.resume .r-title {
  font-size: calc(var(--resume-text-size) * 1.04) !important;
}
.resume .r-date {
  font-size: calc(var(--resume-text-size) * 0.9) !important;
}
.resume .r-head {
  border-color: var(--accent) !important;
}
.resume .r-sec h2 {
  color: var(--accent) !important;
}`;
}
