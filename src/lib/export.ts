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
  }: { fitResumeToPage?: boolean; fitTableWidth?: boolean } = {},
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
        const resumeStyles = win.document.querySelector<HTMLStyleElement>("#resume-styles");
        if (resumeStyles) {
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
    height: 297mm !important;
    overflow: hidden !important;
  }
  .resume {
    box-sizing: border-box !important;
    width: 210mm !important;
    max-width: none !important;
    min-height: 0 !important;
    height: auto !important;
    margin: 0 !important;
    transform-origin: top left !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
  .resume .r-entry, .resume .ats-entry {
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
}`;
          resumeStyles.textContent += `
.resume.is-print-compact .r-head {
  padding: 24px 32px 12px !important;
}
.resume.is-print-compact .r-body {
  padding: 8px 32px 16px !important;
}
.resume.is-print-compact .r-sec {
  margin-top: 16px !important;
}
.resume.is-print-compact .r-entry,
.resume.is-print-compact .ats-entry {
  margin-bottom: 8px !important;
}
.resume.is-print-compact .r-sec h2 {
  margin-bottom: 6px !important;
}`;
        }
      }
      await Promise.race([
        win.document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 3000)),
      ]);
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
          const pageWidth = (210 * 96) / 25.4;
          const pageHeight = (297 * 96) / 25.4;
          const measureScale = () => {
            const contentWidth = Math.max(resume.scrollWidth, resume.offsetWidth);
            const contentHeight = Math.max(resume.scrollHeight, resume.offsetHeight);
            return Math.min(
              1,
              contentWidth > 0 ? pageWidth / contentWidth : 1,
              contentHeight > 0 ? pageHeight / contentHeight : 1,
            );
          };
          let scale = measureScale();
          if (scale < 0.94) {
            resume.classList.add("is-print-compact");
            scale = measureScale();
          }
          let safeScale = Math.max(0.01, scale);
          const applyScale = () => {
            const unscaledPageWidth = `${210 / safeScale}mm`;
            resume.style.setProperty("width", unscaledPageWidth, "important");
            resume.style.setProperty("max-width", unscaledPageWidth, "important");
            resume.style.zoom = String(safeScale);
          };
          applyScale();

          // Recheck after applying zoom and the compensated width. Those changes
          // can alter wrapping, so the pre-zoom scrollHeight alone can miss a
          // final line or footer and the print page would clip it.
          for (let attempt = 0; attempt < 3; attempt += 1) {
            const visualBottom = resume.getBoundingClientRect().bottom;
            if (!visualBottom || visualBottom <= pageHeight - 4) break;
            safeScale *= Math.max(0.5, (pageHeight - 8) / visualBottom);
            applyScale();
          }
        }
      }
      if (fitTableWidth) splitWideTable(win.document);
      if (fitResumeToPage) document.title = "resume";
      win.addEventListener("afterprint", cleanup, { once: true });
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
