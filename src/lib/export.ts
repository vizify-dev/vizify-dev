export function download(content: string, type: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function filenamePart(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
}

export function buildResumePdfFilename(name: string, role: string, company = ""): string {
  const namePart = filenamePart(name);
  const rolePart = filenamePart(role);
  const parts = [namePart, rolePart].filter(Boolean);
  if (!namePart && rolePart) parts.unshift("Resume");
  if (namePart && !rolePart) parts.push("Resume");
  if (!parts.length) parts.push("Resume");
  const companyPart = filenamePart(company);
  if (companyPart) parts.push(companyPart);
  return `${parts.join("_")}.pdf`;
}

export type HtmlAssets = {
  html: string;
  css: string;
  javascript: string;
};

export function separateHtmlAssets(
  html: string,
  cssFilename: string,
  javascriptFilename?: string,
): HtmlAssets {
  const styles: string[] = [];
  const scripts: string[] = [];
  let separatedHtml = html.replace(/<style>([\s\S]*?)<\/style>/gi, (_tag, content: string) => {
    styles.push(content);
    return "";
  });

  if (styles.length > 0) {
    separatedHtml = separatedHtml.replace(
      /<\/head>/i,
      `  <link rel="stylesheet" href="${cssFilename}">\n</head>`,
    );
  }

  if (javascriptFilename) {
    let hasScriptReference = false;
    separatedHtml = separatedHtml.replace(
      /<script>([\s\S]*?)<\/script>/gi,
      (_tag, content: string) => {
        scripts.push(content);
        if (!hasScriptReference) {
          hasScriptReference = true;
          return `<script src="${javascriptFilename}" defer></script>`;
        }
        return "";
      },
    );
    if (scripts.length === 0) {
      throw new Error("A JavaScript filename was provided, but the HTML contains no scripts.");
    }
  } else if (/<script>([\s\S]*?)<\/script>/i.test(separatedHtml)) {
    throw new Error("A JavaScript filename is required to separate embedded scripts.");
  }

  return {
    html: separatedHtml,
    css: styles.join("\n"),
    javascript: scripts.join("\n"),
  };
}

/**
 * Splits wide tables into printable column groups, keeping the first column in each group.
 */
export function groupPrintableColumns(
  columnWidths: number[],
  tableWidth: number,
  maxWidth = 980,
): number[][] {
  const dataColumns = Array.from(
    { length: Math.max(0, columnWidths.length - 1) },
    (_, index) => index + 1,
  );
  if (dataColumns.length === 0 || tableWidth <= maxWidth) return [dataColumns];

  const firstColumnWidth = Math.min(
    columnWidths[0] && columnWidths[0] > 0 ? columnWidths[0] : maxWidth / 5,
    maxWidth / 3,
  );
  const fallbackWidth = (tableWidth - firstColumnWidth) / dataColumns.length;
  const maxDataColumnWidth = maxWidth - firstColumnWidth;
  const groups: number[][] = [];
  let group: number[] = [];
  let groupWidth = firstColumnWidth;

  for (const column of dataColumns) {
    const measuredWidth = columnWidths[column];
    const width = Math.min(
      measuredWidth && measuredWidth > 0 ? measuredWidth : fallbackWidth,
      maxDataColumnWidth,
    );
    if (group.length > 0 && (groupWidth + width > maxWidth || group.length >= 5)) {
      groups.push(group);
      group = [];
      groupWidth = firstColumnWidth;
    }
    group.push(column);
    groupWidth += width;
  }
  if (group.length > 0) groups.push(group);
  return groups;
}

function splitWideTable(doc: Document, maxWidth = 980): void {
  const table = doc.querySelector<HTMLTableElement>(".cssv-scroll > table");
  const originalContainer = table?.parentElement;
  const headerRow = table?.tHead?.rows[0];
  if (!table || !originalContainer || !headerRow) return;

  const columnWidths = Array<number>(headerRow.cells.length).fill(0);
  for (const row of Array.from(table.rows)) {
    Array.from(row.cells).forEach((cell, column) => {
      columnWidths[column] = Math.max(
        columnWidths[column] ?? 0,
        cell.getBoundingClientRect().width,
      );
    });
  }

  const measuredTableWidth = Math.max(
    table.scrollWidth,
    table.getBoundingClientRect().width,
    columnWidths.reduce((total, width) => total + width, 0),
  );
  const tableWidth = measuredTableWidth > 0 ? measuredTableWidth : maxWidth + 1;
  const groups = groupPrintableColumns(columnWidths, tableWidth, maxWidth);
  if (groups.length < 2) {
    table.style.width = "100%";
    table.style.tableLayout = "fixed";
    return;
  }

  groups.forEach((columns, index) => {
    const includedColumns = new Set([0, ...columns]);
    const partTable = table.cloneNode(true) as HTMLTableElement;
    partTable.style.width = "100%";
    partTable.style.tableLayout = "fixed";

    for (const row of Array.from(partTable.rows)) {
      Array.from(row.cells).forEach((cell, column) => {
        if (!includedColumns.has(column)) cell.remove();
      });
    }

    const label = doc.createElement("p");
    label.className = "cssv-part-label";
    label.textContent = `Columns part ${index + 1} of ${groups.length}`;

    const scrollContainer = doc.createElement("div");
    scrollContainer.className = "cssv-scroll";
    scrollContainer.append(partTable);

    const part = doc.createElement("section");
    part.className = "cssv-part";
    part.append(label, scrollContainer);
    originalContainer.before(part);
  });

  originalContainer.remove();
}

/** Prints a static HTML document from a hidden frame (user picks "Save as PDF"). */
export function printHtml(
  html: string,
  {
    fitResumeToPage = false,
    fitTableWidth = false,
    onePage = false,
    filename,
    onAfterPrint,
  }: {
    fitResumeToPage?: boolean;
    fitTableWidth?: boolean;
    onePage?: boolean;
    filename?: string;
    onAfterPrint?: () => void;
  } = {},
): void {
  const frame = document.createElement("iframe");
  frame.style.cssText = fitResumeToPage
    ? "position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0"
    : fitTableWidth
      ? "position:fixed;left:-10000px;top:0;width:297mm;height:210mm;border:0"
      : "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  frame.srcdoc = html;
  frame.onload = async () => {
    const win = frame.contentWindow;
    const previousTitle = document.title;
    const cleanup = () => {
      if (fitResumeToPage) document.title = previousTitle;
      frame.remove();
    };
    if (!win) return cleanup();
    try {
      if (fitResumeToPage) {
        frame.style.width = "210mm";
        frame.style.height = "297mm";
        win.document.documentElement.classList.add("is-printing");
        let resumeStyles = win.document.querySelector<HTMLStyleElement>("#resume-styles");
        if (!resumeStyles) {
          resumeStyles = win.document.createElement("style");
          resumeStyles.id = "resume-styles";
          win.document.head.append(resumeStyles);
        }
        if (!resumeStyles.textContent?.trim()) {
          resumeStyles.textContent = `
html, body { margin: 0; padding: 0; background: #fff; color: #17212b; }
.resume { box-sizing: border-box; width: 210mm; margin: 0; padding: 12mm; font: 10pt/1.25 Arial, Helvetica, sans-serif; }
.resume h1 { margin: 0 0 4pt; font-size: 20pt; line-height: 1.1; }
.resume h2 { margin: 8pt 0 3pt; font-size: 11pt; line-height: 1.15; }
.resume h3 { margin: 5pt 0 2pt; font-size: 10pt; line-height: 1.15; }
.resume p { margin: 2pt 0; }
.resume .r-contact, .resume .r-clist { display: flex; flex-wrap: wrap; gap: 2pt 8pt; margin: 2pt 0; padding: 0; list-style: none; }
.resume .r-contact li, .resume .r-clist li { margin: 0; padding: 0; }
.resume .r-bullets, .resume .r-list { margin: 2pt 0; padding-left: 14pt; }
`;
        }
        {
          resumeStyles.media = "all";
          resumeStyles.disabled = false;
          resumeStyles.textContent += `
@page { size: A4 portrait; margin: 0; }
@media print {
  *, *::before, *::after {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #fff !important;
    width: 210mm !important;
    min-height: 0 !important;
    height: auto !important;
    overflow: visible !important;
  }
  .resume {
    box-sizing: border-box !important;
    width: 210mm !important;
    max-width: 210mm !important;
    min-height: 0 !important;
    height: auto !important;
    margin: 0 !important;
    transform-origin: top left !important;
    break-inside: auto !important;
    page-break-inside: auto !important;
  }
  .resume .r-sec {
    break-inside: auto !important;
    page-break-inside: auto !important;
  }
  #resume-content,
  .resume .r-head,
  .resume .r-body,
  .resume .r-sec,
  .resume .r-entry,
  .resume .r-line,
  .resume .r-contact,
  .resume .r-contact li,
  .resume .r-clist,
  .resume .r-clist li,
  .resume .r-side,
  .resume .r-main {
    box-sizing: border-box !important;
    min-width: 0 !important;
    max-width: 100% !important;
  }
  .resume .r-contact,
  .resume .r-clist {
    flex-wrap: wrap !important;
  }
  .resume .r-contact li,
  .resume .r-clist li,
  .resume .r-text,
  .resume .r-bullets li,
  .resume .r-list li {
    white-space: normal !important;
    overflow-wrap: anywhere !important;
    word-break: normal !important;
  }
  .resume img,
  .resume svg {
    max-width: 100% !important;
  }
  .resume .r-entry, .resume .ats-entry {
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
}`;
          resumeStyles.textContent += `
.resume.is-print-compact {
  line-height: 1.05 !important;
}
.resume.is-print-compact .r-head h1 {
  font-size: 21px !important;
  line-height: 1.05 !important;
}
.resume.is-print-compact .r-role {
  margin-top: 1px !important;
  line-height: 1.05 !important;
}
.resume.is-print-compact .r-contact {
  gap: 1px 6px !important;
  margin-top: 4px !important;
}
.resume.is-print-compact .r-head {
  padding: 8px 16px 4px !important;
}
.resume.is-print-compact .r-body {
  padding: 0 16px !important;
}
.resume.is-print-compact .r-sec {
  margin-top: 2px !important;
}
.resume.is-print-compact .r-sec:not([data-s="contact"]) ~ .r-sec {
  margin-top: 2px !important;
  padding-top: 0 !important;
  border-top-width: 0 !important;
}
.resume.is-print-compact .r-entry,
.resume.is-print-compact .ats-entry {
  margin-bottom: 1px !important;
}
.resume.is-print-compact .r-sec h2 {
  margin-bottom: 1px !important;
  line-height: 1.05 !important;
}
.resume.is-print-compact .r-title {
  line-height: 1.05 !important;
}
.resume.is-print-compact .r-date {
  line-height: 1.05 !important;
}
.resume.is-print-compact .r-sub {
  margin-top: 0 !important;
}
.resume.is-print-compact .r-bullets,
.resume.is-print-compact .r-list {
  margin-top: 0 !important;
  padding-left: 13px !important;
}
.resume.is-print-compact .r-bullets li,
.resume.is-print-compact .r-list li {
  margin-block: 0 !important;
  padding-left: 2px !important;
}
.resume.is-print-compact .r-skills {
  gap: 2px 4px !important;
}
.resume.is-print-compact .r-skills li {
  padding: 1px 5px !important;
  line-height: 1.05 !important;
}
.resume--ats.is-print-compact {
  padding: 2mm 10mm !important;
  line-height: 1.05 !important;
}
.resume--ats.is-print-compact > header {
  padding: 2pt 0 4pt !important;
}
.resume--ats.is-print-compact > header h1 {
  font-size: 20pt !important;
  line-height: 1.05 !important;
}
.resume--ats.is-print-compact > header > p:first-of-type {
  margin-top: 2pt !important;
  line-height: 1.05 !important;
}
.resume--ats.is-print-compact > header .ats-contact {
  margin-top: 3pt !important;
  line-height: 1.05 !important;
}
.resume--ats.is-print-compact section {
  margin-top: 0 !important;
}
.resume--ats.is-print-compact section h2 {
  margin-bottom: 0 !important;
  padding-top: 0 !important;
  padding-bottom: 1pt !important;
  font-size: 9.5pt !important;
  line-height: 1.05 !important;
}
.resume--ats.is-print-compact section h2::after {
  display: none !important;
}
.resume--ats.is-print-compact section > p {
  margin: 0 !important;
  line-height: 1.05 !important;
}
.resume--ats.is-print-compact .ats-entry {
  margin: 0 !important;
}
.resume--ats.is-print-compact .ats-entry h3 {
  margin: 0 !important;
  line-height: 1.05 !important;
}
.resume--ats.is-print-compact .ats-entry ul {
  margin: 1pt 0 0 !important;
  padding-left: 12pt !important;
}
.resume--ats.is-print-compact .ats-entry li {
  margin: 0 !important;
  padding: 0 !important;
  line-height: 1.05 !important;
}`;
        }
      }
      if (win.document.fonts) await win.document.fonts.ready;
      await Promise.all(
        Array.from(win.document.images).map((image) => image.decode().catch(() => {})),
      );
      if (fitResumeToPage) {
        const resume = win.document.querySelector<HTMLElement>(".resume");
        if (resume) {
          resume.style.setProperty("box-sizing", "border-box", "important");
          resume.style.setProperty("width", "210mm", "important");
          resume.style.setProperty("max-width", "none", "important");
          resume.style.setProperty("min-height", "0", "important");
          resume.style.setProperty("height", "auto", "important");
          resume.style.setProperty("margin", "0", "important");
          if (resume.classList.contains("resume--uiux")) {
            resume.classList.add("is-printing");
          }
          const pageHeight = (297 * 96) / 25.4;
          const printSafetyMargin = 24;
          const measureScale = () => {
            const contentHeight = Math.max(resume.scrollHeight, resume.offsetHeight);
            return contentHeight > 0
              ? Math.min(1, (pageHeight - printSafetyMargin) / contentHeight)
              : 1;
          };
          let scale = measureScale();
          if (scale < 1) {
            resume.classList.add("is-print-compact");
            scale = measureScale();
          }
          const minScale = onePage ? 0 : 0.8;
          // Leave a print-layout buffer; browser pagination can be taller than the
          // screen measurement by a few line pixels, which otherwise clips the last lines.
          let safeScale = onePage ? scale * 0.9 : Math.max(minScale, scale);
          const applyScale = () => {
            if (onePage) {
              const logicalWidth = (210 / safeScale).toFixed(3);
              resume.style.setProperty("width", `${logicalWidth}mm`, "important");
              resume.style.setProperty("max-width", `${logicalWidth}mm`, "important");
              resume.style.setProperty("zoom", String(safeScale), "important");
              resume.style.setProperty("transform", "none", "important");
              return;
            }
            const horizontalOffset = ((210 * (1 - safeScale)) / 2).toFixed(3);
            resume.style.setProperty("width", "210mm", "important");
            resume.style.setProperty("max-width", "210mm", "important");
            resume.style.setProperty("zoom", "1", "important");
            resume.style.setProperty("transform-origin", "top left", "important");
            resume.style.setProperty(
              "transform",
              `translateX(${horizontalOffset}mm) scale(${safeScale})`,
              "important",
            );
          };
          applyScale();
          for (let attempt = 0; attempt < 3; attempt += 1) {
            const visualBottom = resume.getBoundingClientRect().bottom;
            if (!visualBottom || visualBottom <= pageHeight - printSafetyMargin) break;
            const adjustedScale = Math.max(
              minScale,
              safeScale * Math.max(0.5, (pageHeight - printSafetyMargin) / visualBottom),
            );
            if (adjustedScale >= safeScale) break;
            safeScale = adjustedScale;
            applyScale();
          }
        }
      }
      if (fitTableWidth) splitWideTable(win.document);
      if (fitResumeToPage) {
        document.title = filename?.replace(/\.pdf$/i, "") || "resume";
      }
      win.addEventListener(
        "afterprint",
        () => {
          onAfterPrint?.();
          cleanup();
        },
        { once: true },
      );
      win.focus();
      win.print();
      setTimeout(cleanup, 120_000);
    } catch (error) {
      console.error("Print failed", error);
      cleanup();
    }
  };
  document.body.appendChild(frame);
}

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
}
