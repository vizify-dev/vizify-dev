"use client";

import { useMemo } from "react";
import ExportMenuView from "@/components/ExportMenuView";
import {
  buildResumePdfFilename,
  copyText,
  download,
  printHtml,
  separateHtmlAssets,
} from "@/lib/export";
import { parseResume } from "@/lib/resume/form";
import type { View } from "@/components/ViewSwitch";
import type { ButtonVariant } from "@/components/Button";

type ExportMenuProps = {
  view: View;
  html: string;
  csv: string;
  staticHtml: string;
  pdfFilename?: string;
  onResumePdfPrintClosed?: () => void;
  buttonLabel?: string;
  buttonVariant?: ButtonVariant;
  buttonClassName?: string;
};

export default function ExportMenu({
  view,
  html,
  csv,
  staticHtml,
  pdfFilename,
  onResumePdfPrintClosed,
  buttonLabel,
  buttonVariant,
  buttonClassName,
}: ExportMenuProps) {
  const baseName = `vizify-${view}`;
  const hasJavascript = view !== "resume" && view !== "idcard";
  const resumePdfFilename = useMemo(() => {
    if (view !== "resume") return undefined;
    try {
      const profile = parseResume(csv).profile;
      return buildResumePdfFilename(profile.name, profile.title);
    } catch {
      return buildResumePdfFilename("", "");
    }
  }, [csv, view]);
  const files = useMemo(
    () => separateHtmlAssets(html, `${baseName}.css`, hasJavascript ? `${baseName}.js` : undefined),
    [baseName, hasJavascript, html],
  );

  return (
    <ExportMenuView
      onDownloadHtml={() => download(files.html, "text/html", `${baseName}.html`)}
      onDownloadCss={() => download(files.css, "text/css;charset=utf-8", `${baseName}.css`)}
      onDownloadJavascript={
        hasJavascript
          ? () => download(files.javascript, "text/javascript;charset=utf-8", `${baseName}.js`)
          : undefined
      }
      onDownloadCsv={() => download(csv, "text/csv;charset=utf-8", `${baseName}.csv`)}
      onDownloadPdf={() =>
        printHtml(staticHtml, {
          fitResumeToPage: view === "resume",
          fitTableWidth: view === "table",
          onePage: view === "resume",
          filename: pdfFilename ?? resumePdfFilename,
          onAfterPrint: view === "resume" ? onResumePdfPrintClosed : undefined,
        })
      }
      onCopyHtml={() => copyText(files.html)}
      buttonLabel={buttonLabel}
      buttonVariant={buttonVariant}
      buttonClassName={buttonClassName}
    />
  );
}
