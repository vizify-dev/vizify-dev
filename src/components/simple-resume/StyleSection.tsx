import type { ResumeStyleSettings } from "@/lib/resume/form";
import { fieldClass, labelClass } from "./fieldStyles";

const accentColors = [
  { color: "#284c3e", name: "Forest" },
  { color: "#6d87a8", name: "Blue" },
  { color: "#a77990", name: "Mauve" },
  { color: "#b5814a", name: "Ochre" },
];
const themeDescriptions: Record<string, string> = {
  "resume-pop": "A bold, graphic layout with vivid visual accents.",
  "resume-ledger": "A structured layout with clear, easy-to-scan sections.",
  "resume-margin": "A spacious layout with generous margins and clear hierarchy.",
  "resume-boardroom": "A polished executive layout for leadership experience.",
  "resume-plain": "A minimal, straightforward layout designed for readability.",
  "resume-studio": "Warm paper tones and a creative, modern feel.",
};

export default function StyleSection({
  style,
  onStyleChange,
  themeId,
  onThemeChange,
  onResetStyle,
  customCss,
  themes,
}: {
  style: ResumeStyleSettings;
  onStyleChange: (style: ResumeStyleSettings) => void;
  themeId?: string;
  onThemeChange: (themeId: string) => void;
  onResetStyle: () => void;
  customCss: boolean;
  themes: Array<{ id: string; name: string; hint?: string }>;
}) {
  const accentName = accentColors.find(({ color }) => color === style.accent)?.name ?? "Custom";

  return (
    <section className="p-4">
      <h2 className="text-base font-semibold text-ink">A little more you.</h2>
      <p className="mt-1 text-xs text-ink3">A polished look, without the formatting work.</p>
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
                className={`mx-auto flex h-[68px] w-full flex-col rounded-[3px] border border-line/80 p-[7px] shadow-sm ${
                  item.id === "resume-studio" ? "bg-[#fbf8f1]" : "bg-white"
                }`}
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

      <div className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <span className={labelClass}>Accent color</span>
          <span className="text-xs text-ink3">{accentName}</span>
        </div>
        <div className="mt-2 flex items-center gap-3">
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
        </div>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <label className={labelClass}>
          Typography
          <select
            className={`${fieldClass} mt-2`}
            value={style.typography}
            onChange={(event) =>
              onStyleChange({
                ...style,
                typography: event.target.value as ResumeStyleSettings["typography"],
              })
            }
          >
            <option value="editorial">Serif + Sans</option>
            <option value="classic">Serif</option>
            <option value="modern">Sans serif</option>
          </select>
        </label>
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
            onChange={(event) => onStyleChange({ ...style, textSize: Number(event.target.value) })}
          />
          <span className="mt-1 flex justify-between text-[11px] text-ink3">
            <span>10 pt</span>
            <span>14 pt</span>
          </span>
        </label>
      </div>

      <div className="mt-5 rounded-lg bg-[#eef2eb] p-3">
        <p className="text-xs font-semibold text-ink">✓ &nbsp;Made to read beautifully</p>
        <p className="mt-1 text-[11px] text-ink3">
          Every style keeps your resume print-ready and ATS-friendly.
        </p>
      </div>
      <button
        type="button"
        className="mt-4 text-xs font-medium text-ink hover:underline"
        onClick={onResetStyle}
      >
        Reset to default style
      </button>
    </section>
  );
}
