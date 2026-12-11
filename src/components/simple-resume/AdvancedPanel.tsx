"use client";

import Editor, { type OnMount } from "@monaco-editor/react";
import { useRef, useState } from "react";
import { jetbrains } from "@/lib/fonts";
import { parseCsv } from "@/lib/csv-parser";
import { toCsv as serializeCsv } from "@/lib/csv-serialize";
import { defineResumeEditorTheme, RESUME_EDITOR_THEME } from "@/lib/monaco-theme";
import { parseResume, type NormalizedResumeStyleSettings } from "@/lib/resume/form";

type AdvancedTab = "css" | "csv";
type CsvHeaderMap = Record<string, string>;

const EDITOR_CSV_HEADERS: CsvHeaderMap = {
  subtitle: "organization",
  date: "period",
};
const RESUME_CSV_HEADERS: CsvHeaderMap = {
  organization: "subtitle",
  period: "date",
};
const DEFAULT_CUSTOM_CSS = `/* Make it your own */
.resume {
  --accent: #1F4E3D;
}

.resume h2 {
  letter-spacing: 0.09em;
}

.resume .section {
  transition: opacity 150ms ease;
}`;

const RESUME_EDITOR_OPTIONS = {
  fontFamily: jetbrains.style.fontFamily,
  fontSize: 14,
  lineHeight: 22,
  wordWrap: "on",
  lineNumbers: "off",
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  automaticLayout: true,
  tabSize: 2,
  padding: { top: 14, bottom: 14 },
  glyphMargin: false,
  folding: false,
  renderLineHighlight: "none",
  overviewRulerLanes: 0,
  colorDecorators: false,
  bracketPairColorization: { enabled: false },
  guides: { indentation: false, bracketPairs: false },
  scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
} as const;

const secondaryButtonClass =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-[#e1e0d7] bg-white px-3 text-xs font-medium text-[#44534b] transition-colors hover:bg-[#f8f9f6]";

function mapCsvHeaders(csv: string, mapping: CsvHeaderMap) {
  const rows = parseCsv(csv);
  if (!rows.length) return csv;
  rows[0] = rows[0].map((header) => {
    const normalized = header.trim().toLowerCase();
    return mapping[normalized] ?? normalized;
  });
  return serializeCsv(rows);
}

function toEditorCsv(csv: string) {
  return mapCsvHeaders(csv, EDITOR_CSV_HEADERS);
}

function toResumeCsv(csv: string) {
  return mapCsvHeaders(csv, RESUME_CSV_HEADERS);
}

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
  const [cssEditor, setCssEditor] = useState(() => ({
    source: style.customCss,
    draft: style.customCss || DEFAULT_CUSTOM_CSS,
    enabled: true,
  }));
  const currentCssEditor =
    cssEditor.source === style.customCss
      ? cssEditor
      : { source: style.customCss, draft: style.customCss || DEFAULT_CUSTOM_CSS, enabled: true };
  const cssDraft = currentCssEditor.draft;
  const cssEnabled = currentCssEditor.enabled;
  const [csvEditor, setCsvEditor] = useState(() => ({
    source: csv,
    draft: toEditorCsv(csv),
    error: "",
  }));
  const csvDraft = csvEditor.source === csv ? csvEditor.draft : toEditorCsv(csv);
  const csvError = csvEditor.source === csv ? csvEditor.error : "";
  const [cssError, setCssError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cssEditorRef = useRef<Parameters<OnMount>[0] | null>(null);

  function updateCssDraft(value: string | ((current: string) => string)) {
    const draft = typeof value === "function" ? value(cssDraft) : value;
    setCssEditor({ source: style.customCss, draft, enabled: cssEnabled });
  }

  function updateCsvDraft(draft: string) {
    setCsvEditor({ source: csv, draft, error: "" });
  }

  function updateCsvError(error: string) {
    setCsvEditor((current) => ({
      source: csv,
      draft: current.source === csv ? current.draft : toEditorCsv(csv),
      error,
    }));
  }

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
    const resumeCsv = toResumeCsv(csvDraft);
    try {
      parseResume(resumeCsv);
    } catch (reason) {
      updateCsvError(reason instanceof Error ? reason.message : "The CSV could not be read.");
      return;
    }
    updateCsvError("");
    updateCsvDraft(toEditorCsv(resumeCsv));
    onCsvChange(resumeCsv);
  }

  async function importCsv(file: File) {
    let importedCsv: string;
    try {
      importedCsv = toEditorCsv(await file.text());
    } catch (reason) {
      updateCsvError(
        reason instanceof Error
          ? `Could not read the selected file: ${reason.message}`
          : "Could not read the selected CSV file.",
      );
      return;
    }

    try {
      parseResume(toResumeCsv(importedCsv));
    } catch (reason) {
      updateCsvError(reason instanceof Error ? reason.message : "The CSV could not be read.");
      return;
    }

    updateCsvDraft(importedCsv);
  }

  function exportCsv() {
    const url = URL.createObjectURL(new Blob([csvDraft], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "resume.csv";
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }

  function insertSelector(selector: string) {
    const editor = cssEditorRef.current;
    const model = editor?.getModel();
    if (editor && model) {
      const selection = editor.getSelection();
      const position =
        selection?.getStartPosition() ??
        editor.getPosition() ??
        model.getFullModelRange().getEndPosition();
      const startOffset = model.getOffsetAt(position);
      const prefix = model.getValue().trim() ? "\n\n" : "";
      const snippet = `${prefix}${selector} {\n  \n}`;
      const range = selection ?? {
        startLineNumber: position.lineNumber,
        startColumn: position.column,
        endLineNumber: position.lineNumber,
        endColumn: position.column,
      };

      editor.executeEdits("selector-helper", [{ range, text: snippet, forceMoveMarkers: true }]);
      const cursorOffset = startOffset + snippet.indexOf("  \n") + 2;
      const cursor = model.getPositionAt(cursorOffset);
      editor.setPosition(cursor);
      editor.revealPositionInCenter(cursor);
      editor.focus();
      updateCssDraft(editor.getValue());
    } else {
      updateCssDraft((current) => `${current}${current.trim() ? "\n\n" : ""}${selector} {\n  \n}`);
    }
    setCssError("");
  }

  return (
    <div className="m-4 flex min-w-0 flex-col min-[900px]:m-0 min-[900px]:min-h-0 min-[900px]:flex-1">
      <section
        aria-label="Advanced"
        className="flex flex-col rounded-xl border border-[#e1e6dc] bg-white p-4 sm:p-5 min-[900px]:min-h-0 min-[900px]:flex-1"
      >
        <div
          role="tablist"
          aria-label="Advanced editor"
          className="flex w-fit shrink-0 gap-1 rounded-lg bg-[#f0f1eb] p-1"
        >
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
              className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                tab === id
                  ? "bg-white text-[#1f2c24] shadow-sm"
                  : "text-[#68736c] hover:text-[#1f2c24]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "css" ? (
          <div className="flex flex-col pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Custom CSS</h2>
                <p className="mt-1 text-xs leading-5 text-ink3">
                  Styles apply only to your resume, never the editor.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  role="switch"
                  aria-label="Enable custom CSS"
                  aria-checked={cssEnabled}
                  onClick={() =>
                    setCssEditor({ ...currentCssEditor, enabled: !currentCssEditor.enabled })
                  }
                  className={`relative h-6 w-11 rounded-full transition-colors ${
                    cssEnabled ? "bg-[#17392b]" : "bg-[#d6d8d1]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute top-1 size-4 rounded-full bg-white transition-transform ${
                      cssEnabled ? "left-6" : "left-1"
                    }`}
                  />
                </button>
                <span className="text-xs font-medium text-[#55635b]">Enable custom CSS</span>
              </div>
            </div>

            <div className="mt-4 flex h-[360px] min-h-[280px] flex-col overflow-hidden rounded-xl border border-[#274637] bg-[#102b21]">
              <div className="flex h-9 shrink-0 items-center justify-between border-b border-[#294639] px-4 font-mono text-xs text-[#b8c9bf]">
                <span>resume.css</span>
                <span>CSS</span>
              </div>
              <div className="min-h-0 flex-1">
                <Editor
                  height="100%"
                  theme={RESUME_EDITOR_THEME}
                  language="css"
                  value={cssDraft}
                  beforeMount={defineResumeEditorTheme}
                  onMount={(editor, monaco) => {
                    cssEditorRef.current = editor;
                    const end = editor.getModel()?.getFullModelRange().getEndPosition();
                    if (end) editor.setPosition(end);
                    void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
                  }}
                  onChange={(value) => {
                    updateCssDraft(value ?? "");
                    setCssError("");
                  }}
                  options={{ ...RESUME_EDITOR_OPTIONS, ariaLabel: "Custom CSS editor" }}
                />
              </div>
              <div className="flex min-h-8 shrink-0 items-center justify-between border-t border-[#294639] px-4 text-[11px] text-[#aebfb5]">
                <span aria-live="polite">
                  {cssError ? (
                    <span className="text-[#ffaaa2]">{cssError}</span>
                  ) : (
                    <span className="text-[#d4f367]">✓ No issues found</span>
                  )}
                </span>
                <span>Ln {cssDraft.split("\n").length}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCssError("");
                  setCssEditor({
                    source: style.customCss,
                    draft: DEFAULT_CUSTOM_CSS,
                    enabled: true,
                  });
                  onStyleChange({ ...style, customCss: DEFAULT_CUSTOM_CSS });
                }}
                className="min-h-9 px-0 text-xs font-medium text-[#44534b] transition-colors hover:text-[#17392b]"
              >
                Reset to default
              </button>
              <button
                type="button"
                onClick={applyCss}
                className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[#17392b] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#234b39]"
              >
                Apply styles
              </button>
            </div>

            <div className="mt-4 border-t border-[#e4e6df] pt-4">
              <h3 className="text-xs font-semibold text-ink">A few helpful selectors</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {[".resume", ".section", "h1, h2", ".experience"].map((selector) => (
                  <button
                    key={selector}
                    type="button"
                    onClick={() => insertSelector(selector)}
                    className="rounded-md border border-[#dfe8d8] bg-[#eef4e9] px-2.5 py-1.5 font-mono text-[11px] text-[#58645d] transition-colors hover:border-[#9eafa3]"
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
          <div className="flex flex-col pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Structured CSV Data</h2>
                <p className="mt-1 text-xs leading-5 text-ink3">
                  Edit, import, or export your entire resume as portable CSV rows.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  aria-label="Import CSV file"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (file) void importCsv(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={secondaryButtonClass}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  >
                    <path d="M8 10V2m-3 3 3-3 3 3M3 9v4h10V9" />
                  </svg>
                  Import
                </button>
                <button type="button" onClick={exportCsv} className={secondaryButtonClass}>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  >
                    <path d="M8 2v8m-3-3 3 3 3-3M3 10v3h10v-3" />
                  </svg>
                  Export
                </button>
              </div>
            </div>
            <div className="mt-4 flex h-[300px] min-h-[220px] flex-col overflow-hidden rounded-xl border border-[#274637] bg-[#102b21]">
              <div className="flex h-9 shrink-0 items-center justify-between border-b border-[#294639] px-4 font-mono text-xs text-[#b8c9bf]">
                <span>resume.csv</span>
                <span>CSV</span>
              </div>
              <div className="min-h-0 flex-1">
                <Editor
                  height="100%"
                  theme={RESUME_EDITOR_THEME}
                  language="plaintext"
                  value={csvDraft}
                  beforeMount={defineResumeEditorTheme}
                  onMount={(_, monaco) => {
                    void document.fonts.ready.then(() => monaco.editor.remeasureFonts());
                  }}
                  onChange={(value) => {
                    updateCsvDraft(value ?? "");
                  }}
                  options={{ ...RESUME_EDITOR_OPTIONS, ariaLabel: "Resume CSV editor" }}
                />
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-ink3">
                Columns: section, title, organization, period, details
              </p>
              <button
                type="button"
                onClick={applyCsv}
                className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[#17392b] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#234b39]"
              >
                Apply CSV
              </button>
            </div>
            {csvError && (
              <p role="alert" className="mt-2 text-xs text-red-700">
                {csvError}
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
