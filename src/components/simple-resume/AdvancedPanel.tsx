"use client";

import { useState } from "react";
import { parseResume, type NormalizedResumeStyleSettings } from "@/lib/resume/form";

type AdvancedTab = "css" | "csv";

export default function AdvancedPanel({
  csv,
  style,
  onStyleChange,
  onCsvChange,
}: {
  csv: string;
  style: NormalizedResumeStyleSettings;
  onStyleChange: (style: NormalizedResumeStyleSettings) => void;
  onCsvChange: (csv: string) => void;
}) {
  const [tab, setTab] = useState<AdvancedTab>("css");
  const [cssDraft, setCssDraft] = useState(style.customCss);
  const [csvDraft, setCsvDraft] = useState(csv);
  const [csvError, setCsvError] = useState("");
  const [cssError, setCssError] = useState("");
  const [cssEnabled, setCssEnabled] = useState(true);

  function applyCss() {
    const opens = (cssDraft.match(/{/g) ?? []).length;
    const closes = (cssDraft.match(/}/g) ?? []).length;
    if (opens !== closes) {
      setCssError("Check your CSS: opening and closing braces do not match.");
      return;
    }
    setCssError("");
    onStyleChange({ ...style, customCss: cssEnabled ? cssDraft : "" });
  }

  function applyCsv() {
    try {
      parseResume(csvDraft);
      setCsvError("");
      onCsvChange(csvDraft);
    } catch (reason) {
      setCsvError(reason instanceof Error ? reason.message : "The CSV could not be read.");
    }
  }

  function insertSelector(selector: string) {
    setCssDraft((current) => `${current}${current.trim() ? "\n\n" : ""}${selector} {\n  \n}`);
  }

  return (
    <section
      aria-label="Advanced"
      className="m-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#e1e6dc] bg-white p-4 sm:p-5"
    >
      <div className="flex shrink-0 gap-2 border-b border-line">
        {(
          [
            ["css", "Custom CSS"],
            ["csv", "CSV Data"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`border-b-2 px-3 py-2 text-sm ${
              tab === id
                ? "border-[#284c3e] font-semibold text-ink"
                : "border-transparent text-ink3 hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "css" ? (
        <div className="min-h-0 flex-1 overflow-y-auto pt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">Custom CSS</h2>
              <p className="mt-1 text-xs leading-5 text-ink3">
                Styles apply only to your resume, never the editor.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-ink3">
              <input
                type="checkbox"
                aria-label="Enable custom CSS"
                checked={cssEnabled}
                onChange={(event) => setCssEnabled(event.target.checked)}
                className="size-4 accent-[#284c3e]"
              />
              Enable custom CSS
            </label>
          </div>
          <div className="mt-3 overflow-hidden rounded-lg border border-line bg-[#f8f9f6]">
            <div className="flex h-9 items-center justify-between border-b border-line px-3 font-mono text-xs text-ink3">
              <span>resume.css</span>
              <span>CSS</span>
            </div>
            <textarea
              aria-label="Custom CSS editor"
              spellCheck={false}
              value={cssDraft}
              onChange={(event) => setCssDraft(event.target.value)}
              placeholder={
                "/* Make it your own */\n.resume h2 { letter-spacing: 0.09em; }\n.resume .r-sec { transition: opacity 150ms ease; }"
              }
              className="min-h-[280px] w-full resize-y bg-white p-4 font-mono text-xs leading-6 text-ink outline-none focus:ring-2 focus:ring-inset focus:ring-[#284c3e]/25"
            />
            <div className="flex justify-between border-t border-line px-3 py-2 text-[11px] text-ink3">
              <span aria-live="polite">
                {cssError ? <span className="text-red-700">{cssError}</span> : "✓ No issues found"}
              </span>
              <span>CSS</span>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCssDraft("");
                setCssError("");
                onStyleChange({ ...style, customCss: "" });
                setCssEnabled(true);
              }}
              className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-[#f3f4ee]"
            >
              Reset to default
            </button>
            <button
              type="button"
              onClick={applyCss}
              className="rounded-lg bg-[#284c3e] px-3 py-2 text-xs font-semibold text-white hover:bg-[#203c31]"
            >
              Apply styles
            </button>
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="text-xs font-semibold text-ink">A few helpful selectors</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {[".resume", ".r-sec", "h1, h2", ".r-sec[data-s='experience']"].map((selector) => (
                <button
                  key={selector}
                  type="button"
                  onClick={() => insertSelector(selector)}
                  className="rounded-md border border-line bg-[#f8f9f6] px-2.5 py-1.5 font-mono text-[11px] text-ink3 hover:border-[#284c3e]"
                >
                  {selector}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-ink3">
              Custom styles are included automatically in both PDF and HTML exports.
            </p>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col pt-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">CSV Data</h2>
            <p className="mt-1 text-xs leading-5 text-ink3">
              Edit the underlying resume rows directly. Your changes replace the current draft.
            </p>
          </div>
          <textarea
            aria-label="CSV data editor"
            spellCheck={false}
            value={csvDraft}
            onChange={(event) => setCsvDraft(event.target.value)}
            className="mt-3 min-h-[220px] min-w-0 flex-1 resize-y rounded-lg border border-line bg-[#f8f9f6] p-4 font-mono text-xs leading-6 text-ink outline-none focus:border-[#284c3e] focus:ring-2 focus:ring-[#284c3e]/15"
          />
          {csvError && (
            <p role="alert" className="mt-2 text-xs text-red-700">
              {csvError}
            </p>
          )}
          <button
            type="button"
            onClick={applyCsv}
            className="mt-3 w-fit rounded-lg bg-[#284c3e] px-3 py-2 text-xs font-semibold text-white hover:bg-[#203c31]"
          >
            Apply data
          </button>
        </div>
      )}
    </section>
  );
}
