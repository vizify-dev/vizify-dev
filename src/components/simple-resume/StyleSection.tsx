import type { NormalizedResumeStyleSettings } from "@/lib/resume/form";
import {
  isResumeFontName,
  LEGACY_RESUME_TYPOGRAPHIES,
  RESUME_FONT_CATEGORIES,
  RESUME_TYPOGRAPHY_PRESETS,
} from "@/lib/resume/typography";
import { fieldClass, labelClass } from "./fieldStyles";

const accentColors = [
  { color: "#1f4e3d", name: "Forest Ink" },
  { color: "#1d2733", name: "Obsidian Slate" },
  { color: "#2f6652", name: "Pine Moss" },
  { color: "#2b5b9e", name: "Archival Cobalt" },
  { color: "#945134", name: "Sienna Clay" },
  { color: "#884b6e", name: "Plum Mulberry" },
];
const themeDescriptions: Record<string, string> = {
  "resume-ledger": "A structured layout with clear, easy-to-scan sections.",
  "resume-margin": "A spacious layout with generous margins and clear hierarchy.",
  "resume-boardroom": "A polished executive layout for leadership experience.",
  "resume-plain": "A minimal, straightforward layout designed for readability.",
};

export default function StyleSection({
  style,
  onStyleChange,
  themeId,
  onThemeChange,
  onResetStyle,
  customCss,
  themes,
  mode = "all",
}: {
  style: NormalizedResumeStyleSettings;
  onStyleChange: (style: NormalizedResumeStyleSettings) => void;
  themeId?: string;
  onThemeChange: (themeId: string) => void;
  onResetStyle: () => void;
  customCss: boolean;
  themes: Array<{ id: string; name: string; hint?: string }>;
  mode?: "all" | "design" | "layout";
}) {
  const accentName =
    accentColors.find(({ color }) => color === style.accent)?.name ??
    `Custom ${style.accent.toUpperCase()}`;
  const selectedPreset = RESUME_TYPOGRAPHY_PRESETS.find(({ id }) => id === style.typography);

  return (
    <section className="p-4">
      {mode !== "layout" && (
        <>
          <h2 className="text-base font-semibold text-ink">A little more you.</h2>
          <p className="mt-1 text-xs text-ink3">A polished look, without the formatting work.</p>
        </>
      )}
      {mode === "layout" ? (
        <div className="space-y-5">
          <section>
            <h2 className="text-sm font-semibold text-ink">Page setup</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className={labelClass}>
                Paper size
                <select
                  aria-label="Paper size"
                  className={`${fieldClass} mt-2 h-11 rounded-xl`}
                  value={style.paperSize}
                  onChange={(event) =>
                    onStyleChange({
                      ...style,
                      paperSize: event.target.value === "Letter" ? "Letter" : "A4",
                    })
                  }
                >
                  <option value="A4">A4 · 210 × 297 mm</option>
                  <option value="Letter">US Letter · 8.5 × 11 in</option>
                </select>
              </label>
              <label className={labelClass}>
                Orientation
                <select
                  aria-label="Orientation"
                  className={`${fieldClass} mt-2 h-11 rounded-xl`}
                  value={style.orientation}
                  onChange={(event) =>
                    onStyleChange({
                      ...style,
                      orientation: event.target.value === "landscape" ? "landscape" : "portrait",
                    })
                  }
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </label>
            </div>
          </section>
          <section className="border-t border-line pt-4">
            <h2 className="text-sm font-semibold text-ink">Column structure</h2>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[
                { id: "single", label: "Single column", detail: "Simple and ATS-friendly" },
                { id: "two", label: "Two columns", detail: "Room for a skills sidebar" },
              ].map(({ id, label, detail }) => (
                <button
                  key={id}
                  type="button"
                  aria-label={`${label} ${detail}`}
                  aria-pressed={style.columns === id}
                  onClick={() =>
                    onStyleChange({ ...style, columns: id === "two" ? "two" : "single" })
                  }
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    style.columns === id
                      ? "border-[#284c3e] bg-[#eef2eb]"
                      : "border-line bg-white hover:border-[#284c3e]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="mb-4 grid h-[76px] grid-cols-2 gap-2 rounded-lg bg-[#f0f1eb] p-3"
                  >
                    {id === "single" ? (
                      <span className="col-span-2 flex flex-col justify-center gap-2 rounded bg-[#e5e9e1] px-3">
                        <span className="h-1.5 w-full rounded-full bg-[#aeb9ad]" />
                        <span className="h-1.5 w-4/5 rounded-full bg-[#aeb9ad]" />
                        <span className="h-1.5 w-full rounded-full bg-[#aeb9ad]" />
                      </span>
                    ) : (
                      <>
                        <span className="flex flex-col justify-center gap-2 rounded bg-[#e5e9e1] p-2">
                          <span className="h-1.5 w-full rounded-full bg-[#aeb9ad]" />
                          <span className="h-1.5 w-4/5 rounded-full bg-[#aeb9ad]" />
                          <span className="h-1.5 w-full rounded-full bg-[#aeb9ad]" />
                        </span>
                        <span className="flex flex-col justify-center gap-2 rounded bg-[#e5e9e1] p-2">
                          <span className="h-1.5 w-full rounded-full bg-[#aeb9ad]" />
                          <span className="h-1.5 w-3/4 rounded-full bg-[#aeb9ad]" />
                          <span className="h-1.5 w-full rounded-full bg-[#aeb9ad]" />
                        </span>
                      </>
                    )}
                  </span>
                  <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                    {label}
                    {style.columns === id && (
                      <span aria-label="Selected" className="text-[#284c3e]">
                        ✓
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-xs leading-4 text-ink3">{detail}</span>
                </button>
              ))}
            </div>
          </section>
          <section className="border-t border-line pt-4">
            <h2 className="text-sm font-semibold text-ink">Spacing &amp; margins</h2>
            {(
              [
                ["pageMargin", "Page margins", 10, 32, 1, " mm"],
                ["sectionSpacing", "Section spacing", 8, 32, 1, " px"],
                ["lineHeight", "Line height", 1.2, 1.8, 0.05, ""],
              ] as const
            ).map(([key, title, min, max, step, unit]) => (
              <label key={key} className={`${labelClass} block`}>
                <span className="flex justify-between">
                  <span>{title}</span>
                  <span className="text-ink">
                    {style[key]}
                    {unit}
                  </span>
                </span>
                <input
                  aria-label={title}
                  className="resume-layout-range mt-3 w-full"
                  type="range"
                  min={min}
                  max={max}
                  step={step}
                  value={style[key]}
                  onChange={(event) =>
                    onStyleChange({ ...style, [key]: Number(event.target.value) })
                  }
                />
              </label>
            ))}
          </section>
          <section className="flex items-center justify-between gap-4 border-t border-line pt-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Keep sections together</h2>
              <p className="mt-1 text-xs text-ink3">
                Avoid headings stranded at the bottom of a printed page.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-label="Keep sections together"
              aria-checked={style.keepSectionsTogether}
              onClick={() =>
                onStyleChange({
                  ...style,
                  keepSectionsTogether: !style.keepSectionsTogether,
                })
              }
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                style.keepSectionsTogether ? "bg-[#284c3e]" : "bg-[#d6d8d1]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 size-4 rounded-full bg-white transition-transform ${
                  style.keepSectionsTogether ? "left-6" : "left-1"
                }`}
              />
            </button>
          </section>
        </div>
      ) : (
        <>
          {(mode === "all" || mode === "design") && (
            <div className="mt-5">
              <p className={labelClass}>Choose your style</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {themes.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={
                      customCss
                        ? "Custom styles are kept while this stylesheet is active."
                        : item.hint
                          ? `${themeDescriptions[item.id] ?? item.name} ${item.hint}`
                          : (themeDescriptions[item.id] ?? item.name)
                    }
                    aria-pressed={themeId === item.id}
                    aria-disabled={customCss}
                    onClick={() => {
                      if (!customCss) onThemeChange(item.id);
                    }}
                    className={`min-w-0 rounded-lg border p-2 text-left transition-colors ${
                      themeId === item.id
                        ? "border-[#284c3e] bg-[#eef2eb] text-ink"
                        : "border-line bg-[#f8f9f6] text-ink hover:border-[#284c3e]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="mx-auto flex h-[68px] w-full flex-col rounded-[3px] border border-line/80 bg-white p-[7px] shadow-sm"
                    >
                      <span
                        className={`h-[4px] w-3/4 ${item.id === "resume-classic" ? "mx-auto" : ""}`}
                        style={{ backgroundColor: style.accent }}
                      />
                      <span
                        className={`mt-[5px] h-[2px] w-1/2 bg-ink/70 ${item.id === "resume-classic" ? "mx-auto" : ""}`}
                      />
                      <span className="mt-[7px] h-px w-full bg-line" />
                      <span className="mt-[5px] h-[3px] w-2/5 bg-ink/50" />
                      <span className="mt-[4px] h-px w-full bg-line" />
                      <span className="mt-[5px] h-[3px] w-1/3 bg-ink/50" />
                      <span className="mt-[4px] h-px w-4/5 bg-line" />
                    </span>
                    <span className="mt-2 flex items-center justify-between gap-1 text-xs font-semibold">
                      <span className="truncate">{item.name}</span>
                      {themeId === item.id && <span aria-label="Selected">✓</span>}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {(mode === "all" || mode === "design") && (
            <>
              <div className="mt-5">
                <div className="flex items-center justify-between gap-3">
                  <span className={labelClass}>Accent color</span>
                  <span className="text-xs text-ink3">{accentName}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {accentColors.map(({ color, name }) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={`Set accent color ${name}`}
                      aria-pressed={style.accent === color}
                      onClick={() => onStyleChange({ ...style, accent: color })}
                      className={`size-6 shrink-0 rounded-full border-2 ${
                        style.accent === color
                          ? "border-white ring-2 ring-[#284c3e]"
                          : "border-white shadow"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <label className="relative grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border border-line text-ink3 transition-colors hover:border-ink3 hover:text-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-light">
                    <span aria-hidden="true" className="text-[18px] leading-none">
                      +
                    </span>
                    <input
                      aria-label="Choose custom accent color"
                      type="color"
                      value={style.accent}
                      onChange={(event) => onStyleChange({ ...style, accent: event.target.value })}
                      className="absolute inset-0 size-full cursor-pointer opacity-0"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-5 border-t border-line pt-4">
                <label className={labelClass}>
                  Font pairing
                  <select
                    aria-label="Font pairing"
                    className={`${fieldClass} mt-2`}
                    value={style.typography}
                    onChange={(event) => {
                      const preset = RESUME_TYPOGRAPHY_PRESETS.find(
                        ({ id }) => id === event.target.value,
                      );
                      if (preset) {
                        onStyleChange({
                          ...style,
                          typography: preset.id,
                          headingFont: preset.headingFont,
                          bodyFont: preset.bodyFont,
                        });
                        return;
                      }

                      const legacy = LEGACY_RESUME_TYPOGRAPHIES.find(
                        ({ id }) => id === event.target.value,
                      );
                      if (legacy) {
                        onStyleChange({
                          ...style,
                          typography: legacy.id,
                          headingFont: legacy.headingFont,
                          bodyFont: legacy.bodyFont,
                        });
                      }
                    }}
                  >
                    {style.typography === "custom" && (
                      <option value="custom">Custom pairing</option>
                    )}
                    <optgroup label="Font pairings">
                      {RESUME_TYPOGRAPHY_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.name} — {preset.headingFont} + {preset.bodyFont}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Previous styles">
                      {LEGACY_RESUME_TYPOGRAPHIES.map((legacy) => (
                        <option key={legacy.id} value={legacy.id}>
                          {legacy.id[0].toUpperCase() + legacy.id.slice(1)} — {legacy.headingFont} +{" "}
                          {legacy.bodyFont}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  {selectedPreset && (
                    <span className="mt-2 block text-xs text-ink3">
                      <strong>{selectedPreset.category}.</strong> {selectedPreset.description}
                    </span>
                  )}
                </label>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(["headingFont", "bodyFont"] as const).map((field) => (
                    <label key={field} className={labelClass}>
                      {field === "headingFont" ? "Heading font" : "Body font"}
                      <select
                        aria-label={field === "headingFont" ? "Heading font" : "Body font"}
                        className={`${fieldClass} mt-2`}
                        value={style[field] ?? "Inter"}
                        onChange={(event) => {
                          if (isResumeFontName(event.target.value)) {
                            onStyleChange({
                              ...style,
                              typography: "custom",
                              [field]: event.target.value,
                            });
                          }
                        }}
                      >
                        {RESUME_FONT_CATEGORIES.map(({ name, fonts }) => (
                          <optgroup key={name} label={name}>
                            {fonts.map((font) => (
                              <option key={font} value={font}>
                                {font}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
                <label className={`${labelClass} mt-5`}>
                  <span className="flex justify-between">
                    <span>Text size</span>
                    <span className="text-ink">{style.textSize} pt</span>
                  </span>
                  <input
                    aria-label="Text size in points"
                    className="mt-3 w-full accent-[#284c3e]"
                    type="range"
                    min="10"
                    max="14"
                    step="1"
                    value={style.textSize}
                    onChange={(event) =>
                      onStyleChange({ ...style, textSize: Number(event.target.value) })
                    }
                  />
                  <span className="mt-1 flex justify-between text-[11px] text-ink3">
                    <span>10 pt</span>
                    <span>14 pt</span>
                  </span>
                </label>
                <label className={`${labelClass} mt-5 block`}>
                  Font weight
                  <select
                    aria-label="Font weight"
                    className={`${fieldClass} mt-2`}
                    value={style.fontWeight}
                    onChange={(event) =>
                      onStyleChange({
                        ...style,
                        fontWeight:
                          event.target.value === "regular" || event.target.value === "bold"
                            ? event.target.value
                            : "medium",
                      })
                    }
                  >
                    <option value="regular">Regular</option>
                    <option value="medium">Medium</option>
                    <option value="bold">Bold</option>
                  </select>
                </label>
              </div>

              <div className="mt-5 rounded-lg bg-[#eef2eb] p-3">
                <p className="text-xs font-semibold text-ink">✓ &nbsp;Made to read beautifully</p>
                <p className="mt-1 text-[11px] text-ink3">
                  Every style keeps your resume print-ready and ATS-friendly.
                </p>
              </div>
            </>
          )}
          <button
            type="button"
            className="mt-4 text-xs font-medium text-ink hover:underline"
            onClick={onResetStyle}
          >
            Reset to default style
          </button>
        </>
      )}
    </section>
  );
}
