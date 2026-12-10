"use client";

import type { NormalizedResumeStyleSettings } from "@/lib/resume/form";

const presets = [
  {
    id: "resume-plain",
    name: "Minimal",
    description: "A clean canvas for technical careers.",
    align: "items-start",
  },
  {
    id: "resume-margin",
    name: "Editorial",
    description: "Thoughtful hierarchy with room to breathe.",
    align: "items-center",
  },
  {
    id: "resume-ledger",
    name: "Modern",
    description: "A crisp, balanced professional layout.",
    align: "items-start",
  },
] as const;

const colors = [
  { name: "Forest Ink", value: "#1f4e3d" },
  { name: "Obsidian Slate", value: "#344054" },
  { name: "Pine Moss", value: "#6d7c55" },
  { name: "Archival Cobalt", value: "#2563eb" },
  { name: "Sienna Clay", value: "#a65e3e" },
  { name: "Plum Mulberry", value: "#7a4567" },
] as const;

const fontFamilies = [
  "Plus Jakarta Sans",
  "DM Sans",
  "Fraunces",
  "Source Serif 4",
  "IBM Plex Mono",
] as const;

const paperStocks = [
  { id: "cotton", name: "Archival Cotton", color: "#fffefb" },
  { id: "rag", name: "Warm Rag", color: "#fbf7ef" },
  { id: "linen", name: "Laid Linen", color: "#f8f6ef" },
  { id: "vellum", name: "Draft Vellum", color: "#fdfaf2" },
] as const;

export default function DesignStudioPanel({
  style,
  onStyleChange,
  themeId,
  onThemeChange,
  onResetStyle,
}: {
  style: NormalizedResumeStyleSettings;
  onStyleChange: (style: NormalizedResumeStyleSettings) => void;
  themeId?: string;
  onThemeChange: (themeId: string) => void;
  onResetStyle: () => void;
}) {
  const selectedPreset = presets.find(({ id }) => id === themeId) ?? presets[0];
  const selectedFont =
    fontFamilies.find((font) => font === style.bodyFont) ??
    fontFamilies.find((font) => font === style.headingFont) ??
    fontFamilies[0];

  return (
    <section className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
      <div>
        <h2 className="text-base font-semibold text-ink">Resume style</h2>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-label={`Alex Morgan ${preset.name}`}
              aria-pressed={themeId === preset.id}
              onClick={() => onThemeChange(preset.id)}
              className={`rounded-lg border p-2 text-left transition-colors ${
                themeId === preset.id
                  ? "border-[#284c3e] bg-[#eef2eb]"
                  : "border-line bg-[#f8f9f6] hover:border-[#284c3e]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-[92px] flex-col gap-1 rounded border border-line bg-white p-2 ${
                  preset.align
                }`}
              >
                <span
                  className={`h-1 w-2/3 rounded-full ${preset.name === "Editorial" ? "mx-auto" : ""}`}
                  style={{ backgroundColor: style.accent }}
                />
                <span className="h-[3px] w-1/2 rounded-full bg-ink/70" />
                <span className="mt-1 h-px w-full bg-line" />
                <span className="h-[3px] w-4/5 rounded-full bg-ink/40" />
                <span className="h-px w-full bg-line" />
                <span className="h-[3px] w-3/5 rounded-full bg-ink/40" />
              </span>
              <span className="mt-2 flex items-center justify-between gap-1">
                <span className="truncate text-xs font-semibold text-ink">{preset.name}</span>
                {themeId === preset.id && (
                  <span aria-label="Selected" className="text-xs font-bold text-[#284c3e]">
                    ✓
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-ink3">
          {selectedPreset.name} · {selectedPreset.description}
        </p>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <h3 className="text-sm font-semibold text-ink">Typography</h3>
        <label className="mt-3 block text-xs font-medium text-ink3">
          Font family
          <select
            aria-label="Font family"
            className="mt-1.5 h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-[#284c3e] focus:ring-2 focus:ring-[#284c3e]/15"
            value={selectedFont}
            onChange={(event) => {
              const font = fontFamilies.find((item) => item === event.target.value);
              if (!font) return;
              onStyleChange({
                ...style,
                typography: "custom",
                headingFont: font,
                bodyFont: font,
              });
            }}
          >
            {fontFamilies.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="mt-4">
          <legend className="text-xs font-medium text-ink3">Body size</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {[
              { size: 10, label: "Compact" },
              { size: 11, label: "Balanced" },
              { size: 12, label: "Airy" },
            ].map(({ size, label }) => (
              <button
                key={size}
                type="button"
                aria-pressed={style.textSize === size}
                onClick={() => onStyleChange({ ...style, textSize: size })}
                className={`rounded-lg border px-2 py-2 text-xs ${
                  style.textSize === size
                    ? "border-[#284c3e] bg-[#eef2eb] font-semibold text-[#284c3e]"
                    : "border-line text-ink3 hover:bg-[#f8f9f6]"
                }`}
              >
                {size} pt · {label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-3 flex gap-2" role="group" aria-label="Font weight">
          {(["regular", "medium", "bold"] as const).map((weight) => (
            <button
              key={weight}
              type="button"
              aria-pressed={style.fontWeight === weight}
              onClick={() => onStyleChange({ ...style, fontWeight: weight })}
              className={`flex-1 rounded-lg border px-3 py-2 text-xs capitalize ${
                style.fontWeight === weight
                  ? "border-[#284c3e] bg-[#eef2eb] text-[#284c3e]"
                  : "border-line text-ink3 hover:bg-[#f8f9f6]"
              }`}
            >
              {weight}
            </button>
          ))}
        </div>
        <p className="mt-3 rounded-lg bg-[#f8f9f6] p-3 text-xs leading-5 text-ink3">
          Good design gets out of the way.
          <br />
          Crisp, balanced typography · {style.textSize} pt body scale.
        </p>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Color palette</h3>
            <p className="mt-1 text-xs text-ink3">Accent color</p>
          </div>
          <span className="font-mono text-xs text-ink">{style.accent.toUpperCase()}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          {colors.map(({ name, value }) => (
            <button
              key={name}
              type="button"
              aria-label={`Set accent color to ${name}`}
              aria-pressed={style.accent === value}
              onClick={() => onStyleChange({ ...style, accent: value })}
              className={`size-8 rounded-full border-2 border-white shadow ${
                style.accent === value ? "ring-2 ring-[#284c3e]" : ""
              }`}
              style={{ backgroundColor: value }}
            />
          ))}
          <label className="relative flex h-8 cursor-pointer items-center rounded-full border border-line px-3 text-xs text-ink3 hover:border-[#284c3e]">
            Custom
            <input
              aria-label="Custom"
              type="color"
              value={style.accent}
              onChange={(event) => onStyleChange({ ...style, accent: event.target.value })}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
        </div>
        <p className="mt-2 text-xs leading-5 text-ink3">
          Used for section headings, dividers, and subtle highlights.
        </p>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div>
          <h3 className="text-sm font-semibold text-ink">Paper stock</h3>
          <p className="mt-1 text-xs text-ink3">
            Tactile surface finish for live preview and HTML view
          </p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {paperStocks.map((stock) => (
            <button
              key={stock.id}
              type="button"
              aria-pressed={style.paperStock === stock.id}
              onClick={() => onStyleChange({ ...style, paperStock: stock.id })}
              className={`flex items-center gap-2 rounded-lg border p-2 text-left text-xs font-medium ${
                style.paperStock === stock.id
                  ? "border-[#284c3e] bg-[#eef2eb] text-ink"
                  : "border-line text-ink3 hover:border-[#284c3e]"
              }`}
            >
              <span
                aria-hidden="true"
                className="size-8 shrink-0 rounded border border-line"
                style={{ backgroundColor: stock.color }}
              />
              {stock.name}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs leading-5 text-ink3">
          PDF prints automatically render pure crisp white for clean printing and ATS parsing.
        </p>
      </div>

      <button
        type="button"
        onClick={onResetStyle}
        className="mt-5 text-xs font-medium text-ink hover:underline"
      >
        Reset to default style
      </button>
    </section>
  );
}
