"use client";

import type { NormalizedResumeStyleSettings } from "@/lib/resume/form";
import type { ThemeOption } from "@/lib/resume/resume";
import { RESUME_TYPOGRAPHY_PRESETS } from "@/lib/resume/typography";
import AtsTemplateFilters from "./AtsTemplateFilters";

type QuickStylePreset = Extract<
  (typeof RESUME_TYPOGRAPHY_PRESETS)[number],
  { id: "minimal" | "editorial-pair" | "modern-sans" }
>;

const quickStylePresets = RESUME_TYPOGRAPHY_PRESETS.filter(
  (preset): preset is QuickStylePreset =>
    preset.id === "minimal" || preset.id === "editorial-pair" || preset.id === "modern-sans",
);
type QuickStylePresetId = (typeof quickStylePresets)[number]["id"];

const quickStyleNames: Record<QuickStylePresetId, string> = {
  minimal: "Minimal",
  "editorial-pair": "Editorial",
  "modern-sans": "Modern",
};
const quickStyleDescriptions: Record<QuickStylePresetId, string> = {
  minimal: "A clean canvas for technical careers.",
  "editorial-pair": "Centered serif header with confident poise.",
  "modern-sans": "Crisp structured rules and strong hierarchy.",
};

const themeDescriptions: Record<string, string> = {
  "resume-ledger": "A structured layout with clear, easy-to-scan sections.",
  "resume-margin": "A spacious layout with generous margins and clear hierarchy.",
  "resume-boardroom": "A polished executive layout for leadership experience.",
  "resume-plain": "A minimal, straightforward layout designed for readability.",
};

const colors = [
  { name: "Forest Ink", value: "#1f4e3d" },
  { name: "Obsidian Slate", value: "#1d2733" },
  { name: "Pine Moss", value: "#2f6652" },
  { name: "Archival Cobalt", value: "#2b5b9e" },
  { name: "Sienna Clay", value: "#945134" },
  { name: "Plum Mulberry", value: "#884b6e" },
] as const;

const fontFamilies = [
  "Plus Jakarta Sans",
  "DM Sans",
  "Fraunces",
  "Source Serif 4",
  "IBM Plex Mono",
] as const;

const bodySizes = [
  { size: 10, label: "Compact" },
  { size: 11, label: "Balanced" },
  { size: 12, label: "Airy" },
] as const;

const paperStocks = [
  {
    id: "cotton",
    name: "Archival Cotton",
    color: "#fffefb",
    texture: "none",
  },
  {
    id: "rag",
    name: "Warm Rag",
    color: "#fbf7ef",
    texture: "radial-gradient(#e8dfd0 0.55px, transparent 0.7px)",
  },
  {
    id: "linen",
    name: "Laid Linen",
    color: "#f8f6ef",
    texture: "repeating-linear-gradient(0deg, #e8e5dc 0 1px, transparent 1px 4px)",
  },
  {
    id: "vellum",
    name: "Draft Vellum",
    color: "#f4f7fb",
    texture:
      "linear-gradient(#dce5ef 1px, transparent 1px), linear-gradient(90deg, #dce5ef 1px, transparent 1px)",
  },
] as const;

export default function DesignStudioPanel({
  style,
  onStyleChange,
  themeId,
  onThemeChange,
  onResetStyle,
  customCss,
  themes,
  photoSet = false,
  previewName = "Alex Morgan",
  previewTitle = "SOFTWARE ENGINEER",
}: {
  style: NormalizedResumeStyleSettings;
  onStyleChange: (style: NormalizedResumeStyleSettings) => void;
  themeId?: string;
  onThemeChange: (themeId: string) => void;
  onResetStyle: () => void;
  customCss: boolean;
  themes: Array<Pick<ThemeOption, "id" | "name" | "hint" | "category" | "ats">>;
  photoSet?: boolean;
  previewName?: string;
  previewTitle?: string;
}) {
  const selectedQuickStyle = quickStylePresets.find(
    (preset) =>
      style.typography === preset.id &&
      style.headingFont === preset.headingFont &&
      style.bodyFont === preset.bodyFont,
  );
  const selectedTheme = selectedQuickStyle ? undefined : themes.find(({ id }) => id === themeId);
  const hasLegacyInter = style.bodyFont === "Inter" || style.headingFont === "Inter";
  const selectedFont =
    fontFamilies.find((font) => font === style.bodyFont) ??
    fontFamilies.find((font) => font === style.headingFont) ??
    (hasLegacyInter ? "Inter" : fontFamilies[0]);
  const hasLegacyBodySize = style.textSize > 12;
  const atsThemes = themes.filter((theme) => theme.ats);
  const standardThemes = themes.filter((theme) => !theme.ats);

  return (
    <section className="space-y-4 bg-[#F7F8FC] p-4 sm:p-5">
      <header className="rounded-2xl border border-[#0B1220]/[0.08] bg-white px-4 py-4 shadow-sm sm:px-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
          Design studio
        </p>
        <h2 className="mt-1 text-lg font-semibold text-[#0B1220]">Make this resume yours</h2>
        <p className="mt-1 text-sm leading-5 text-[#526077]">
          Choose a template, then refine its style, typography, and colors.
        </p>
      </header>
      {atsThemes.length > 0 && (
        <AtsTemplateFilters
          themes={atsThemes}
          selectedThemeId={themeId}
          photoSet={photoSet ?? false}
          onSelect={onThemeChange}
        />
      )}
      <div className="rounded-2xl border border-[#0B1220]/[0.08] bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-semibold text-[#0B1220]">Resume style</h2>
        <p className="mt-1 text-sm text-[#526077]">
          Preview layout and typography options before choosing.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {standardThemes.map((theme) => (
            <button
              key={theme.id}
              type="button"
              aria-label={`Select ${theme.name} resume theme`}
              aria-pressed={!selectedQuickStyle && themeId === theme.id}
              title={
                customCss || style.customCss
                  ? "Selecting a theme replaces the custom styles."
                  : (themeDescriptions[theme.id] ?? theme.hint ?? theme.name)
              }
              onClick={() => {
                if (selectedQuickStyle || style.customCss) {
                  onStyleChange({
                    ...style,
                    ...(selectedQuickStyle ? { typography: "custom" as const } : {}),
                    customCss: "",
                  });
                }
                onThemeChange(theme.id);
              }}
              className={`min-w-0 cursor-pointer rounded-lg border p-2 text-left transition-colors ${
                !selectedQuickStyle && themeId === theme.id
                  ? "border-[#2563EB] bg-[#EFF4FF]"
                  : "border-line bg-[#F7F8FC] hover:border-[#2563EB]"
              } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]`}
            >
              <span
                aria-hidden="true"
                className={`flex h-[92px] flex-col overflow-hidden rounded-[5px] border border-line/80 bg-white p-[10px] ${
                  theme.id === "resume-margin" || theme.id === "resume-plain"
                    ? "items-center text-center"
                    : "items-start"
                }`}
              >
                <span
                  className="block w-full overflow-hidden truncate text-[10px] font-semibold leading-none text-ink"
                  style={{ fontFamily: style.headingFont || "Georgia" }}
                >
                  {previewName || "Alex Morgan"}
                </span>
                <span className="mt-[3px] block w-full overflow-hidden truncate text-[5px] font-medium uppercase tracking-[0.08em] text-ink/55">
                  {previewTitle || "SOFTWARE ENGINEER"}
                </span>
                <span
                  className="mt-[6px] h-[3px] w-4/5 rounded-full"
                  style={{ backgroundColor: style.accent }}
                />
                <span className="mt-[7px] h-[3px] w-full rounded-full bg-[#dfe4e7]" />
                <span className="mt-[5px] h-[3px] w-[76%] rounded-full bg-[#dfe4e7]" />
                <span className="mt-[5px] h-[3px] w-[58%] rounded-full bg-[#dfe4e7]" />
              </span>
              <span className="mt-2 flex items-center justify-between gap-1">
                <span title={theme.name} className="truncate text-xs font-semibold text-ink">
                  {theme.name}
                </span>
                {!selectedQuickStyle && themeId === theme.id && (
                  <span aria-label="Selected" className="text-xs font-bold text-[#2563EB]">
                    ✓
                  </span>
                )}
              </span>
              {(themeDescriptions[theme.id] ?? theme.hint) && (
                <span className="mt-1 block min-h-8 text-[10px] leading-4 text-ink3">
                  {themeDescriptions[theme.id] ?? theme.hint}
                </span>
              )}
            </button>
          ))}
          {quickStylePresets.map((preset) => {
            const selected =
              style.typography === preset.id &&
              style.headingFont === preset.headingFont &&
              style.bodyFont === preset.bodyFont;
            return (
              <button
                key={preset.id}
                type="button"
                aria-label={`Select ${quickStyleNames[preset.id]} resume style`}
                aria-pressed={selected}
                onClick={() => {
                  onStyleChange({
                    ...style,
                    typography: preset.id,
                    headingFont: preset.headingFont,
                    bodyFont: preset.bodyFont,
                    customCss: "",
                  });
                }}
                className={`min-w-0 cursor-pointer rounded-lg border p-2 text-left transition-colors ${
                  selected
                    ? "border-[#2563EB] bg-[#EFF4FF]"
                    : "border-line bg-[#F7F8FC] hover:border-[#2563EB]"
                } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-[92px] flex-col overflow-hidden rounded-[5px] border border-line/80 bg-white p-[10px] ${
                    preset.id === "editorial-pair" ? "items-center" : "items-start"
                  }`}
                >
                  <span
                    className="block w-full overflow-hidden truncate text-[10px] font-semibold leading-none text-ink"
                    style={{ fontFamily: preset.headingFont }}
                  >
                    {previewName || "Alex Morgan"}
                  </span>
                  <span className="mt-[3px] block w-full overflow-hidden truncate text-[5px] font-medium uppercase tracking-[0.08em] text-ink/55">
                    {previewTitle || "SOFTWARE ENGINEER"}
                  </span>
                  <span
                    className="mt-[6px] h-[3px] w-4/5 rounded-full"
                    style={{ backgroundColor: style.accent }}
                  />
                  <span className="mt-[7px] h-[3px] w-full rounded-full bg-[#dfe4e7]" />
                  <span className="mt-[5px] h-[3px] w-[76%] rounded-full bg-[#dfe4e7]" />
                  <span className="mt-[5px] h-[3px] w-[58%] rounded-full bg-[#dfe4e7]" />
                </span>
                <span
                  title={quickStyleNames[preset.id]}
                  className="mt-2 block truncate text-xs font-semibold text-ink"
                >
                  {quickStyleNames[preset.id]}
                </span>
                <span className="mt-1 block min-h-8 text-[10px] leading-4 text-ink3">
                  {quickStyleDescriptions[preset.id]}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink3">
          {[
            selectedTheme
              ? `${selectedTheme.name} · ${themeDescriptions[selectedTheme.id] ?? selectedTheme.hint ?? "A polished, print-ready resume layout."}`
              : "",
            selectedQuickStyle
              ? `${quickStyleNames[selectedQuickStyle.id]} · ${quickStyleDescriptions[selectedQuickStyle.id]}`
              : "",
          ]
            .filter(Boolean)
            .join(" · ") || "Choose a resume style."}
        </p>
        {(customCss || style.customCss) && (
          <p className="mt-2 text-xs text-ink3">
            Custom styles are active. Selecting a built-in theme replaces those styles.
          </p>
        )}
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <h3 className="text-sm font-semibold text-ink">Typography</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block text-xs font-medium text-ink3">
            Font family
            <select
              aria-label="Font family"
              className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-4 text-sm text-ink outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              value={selectedFont}
              onChange={(event) => {
                const font =
                  fontFamilies.find((item) => item === event.target.value) ??
                  (event.target.value === "Inter" ? "Inter" : undefined);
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
              {hasLegacyInter && <option value="Inter">Inter · previous selection</option>}
            </select>
          </label>
          <label className="block text-xs font-medium text-ink3">
            Body size
            <select
              aria-label="Body size"
              className="mt-2 h-12 w-full rounded-xl border border-line bg-white px-4 text-sm text-ink outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15"
              value={style.textSize}
              onChange={(event) =>
                onStyleChange({ ...style, textSize: Number(event.target.value) })
              }
            >
              {bodySizes.map(({ size, label }) => (
                <option key={size} value={size}>
                  {size} pt · {label}
                </option>
              ))}
              {hasLegacyBodySize && (
                <option value={style.textSize}>{style.textSize} pt · previous selection</option>
              )}
            </select>
          </label>
        </div>
        <div className="mt-4 flex gap-3" role="group" aria-label="Font weight">
          {(["regular", "medium", "bold"] as const).map((weight) => (
            <button
              key={weight}
              type="button"
              aria-pressed={style.fontWeight === weight}
              onClick={() => onStyleChange({ ...style, fontWeight: weight })}
              className={`h-12 flex-1 rounded-xl border text-sm capitalize transition-colors ${
                style.fontWeight === weight
                  ? "border-[#2563EB] bg-[#EFF4FF] font-semibold text-[#0B1220]"
                  : "border-line text-ink3 hover:bg-[#F7F8FC]"
              } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]`}
            >
              {weight[0].toUpperCase() + weight.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Color palette</h3>
            <p className="mt-1 text-sm text-ink3">Accent color</p>
          </div>
          <span className="font-mono text-xs text-ink">{style.accent.toUpperCase()}</span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {colors.map(({ name, value }) => (
            <button
              key={name}
              type="button"
              aria-label={`Set accent color to ${name}`}
              aria-pressed={style.accent === value}
              onClick={() => onStyleChange({ ...style, accent: value })}
              className={`size-11 rounded-full border-2 border-white shadow-sm transition-shadow ${
                style.accent === value
                  ? "ring-2 ring-[#2563EB] ring-offset-1"
                  : "hover:ring-1 hover:ring-[#2563EB]/50"
              } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]`}
              style={{ backgroundColor: value }}
            />
          ))}
          <label className="relative flex h-11 cursor-pointer items-center gap-3 rounded-full border border-line px-4 text-sm text-ink transition-colors hover:border-[#2563EB]">
            Custom
            <span
              aria-hidden="true"
              className="size-3.5 border border-black/10"
              style={{ backgroundColor: style.accent }}
            />
            <input
              aria-label="Custom"
              type="color"
              value={style.accent}
              onChange={(event) => onStyleChange({ ...style, accent: event.target.value })}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </label>
        </div>
        <p className="mt-3 text-sm leading-6 text-ink3">
          Used for section headings, dividers, and subtle highlights.
        </p>
      </div>

      <div className="mt-8 border-t border-line pt-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-ink">Paper stock</h3>
            <p className="mt-1 text-sm text-ink3">
              Tactile surface finish for live preview and HTML view
            </p>
          </div>
          <span className="shrink-0 text-sm text-ink3">
            {paperStocks.find(({ id }) => id === style.paperStock)?.name ?? "Archival Cotton"}
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {paperStocks.map((stock) => (
            <button
              key={stock.id}
              type="button"
              aria-label={stock.name}
              aria-pressed={style.paperStock === stock.id}
              onClick={() => onStyleChange({ ...style, paperStock: stock.id })}
              className="min-w-0 text-left"
            >
              <span
                aria-hidden="true"
                className={`relative flex h-[80px] flex-col justify-end gap-1 overflow-hidden rounded-xl border p-3 transition-colors ${
                  style.paperStock === stock.id
                    ? "border-2 border-[#0B1220] shadow-[inset_0_0_0_1px_white]"
                    : "border-[#e2e2e2] hover:border-[#2563EB]"
                }`}
                style={{
                  backgroundColor: stock.color,
                  backgroundImage: stock.texture,
                  backgroundSize:
                    stock.id === "rag"
                      ? "8px 8px"
                      : stock.id === "vellum"
                        ? "20px 20px"
                        : undefined,
                }}
              >
                {style.paperStock === stock.id && (
                  <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-[#0B1220] text-xs font-bold text-white">
                    ✓
                  </span>
                )}
                <span className="h-[2px] w-1/4 bg-[#65716d]/70" />
                <span className="h-[2px] w-full bg-[#65716d]/60" />
                <span className="h-[2px] w-2/3 bg-[#65716d]/60" />
              </span>
              <span
                className={`mt-1 block truncate text-sm ${
                  style.paperStock === stock.id ? "font-semibold text-ink" : "text-ink3"
                }`}
              >
                {stock.name}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm leading-6 text-ink3">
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
