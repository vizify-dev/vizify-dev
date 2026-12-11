export function download(content: string, type: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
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

function getResumePageSize(doc: Document): { widthMm: number; heightMm: number } {
  const styles = doc.querySelector("#resume-styles")?.textContent ?? "";
  const pageRules = Array.from(styles.matchAll(/@page\b[^{}]*\{([^{}]*)\}/gi)).reverse();
  const paperSizes = {
    A4: [210, 297],
    Letter: [215.9, 279.4],
  } as const;

  for (const [, declarations] of pageRules) {
    const size = /\bsize\s*:\s*(A4|Letter)\s*(portrait|landscape)?/i.exec(declarations);
    if (!size) continue;

    const paper = size[1].toLowerCase() === "letter" ? paperSizes.Letter : paperSizes.A4;
    const landscape = size[2]?.toLowerCase() === "landscape";
    return landscape
      ? { widthMm: paper[1], heightMm: paper[0] }
      : { widthMm: paper[0], heightMm: paper[1] };
  }

  return { widthMm: 210, heightMm: 297 };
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
    if (!win) return;
    const pageSize = fitResumeToPage ? getResumePageSize(win.document) : undefined;
    if (pageSize) {
      frame.style.width = `${pageSize.widthMm}mm`;
      frame.style.height = `${pageSize.heightMm}mm`;
      win.document.documentElement.classList.add("is-printing");
    }
    await win.document.fonts.ready;
    await Promise.all(
      Array.from(win.document.images).map((image) => image.decode().catch(() => {})),
    );
    if (pageSize) {
      const resume = win.document.querySelector<HTMLElement>(".resume");
      if (resume) {
        if (resume.classList.contains("resume--uiux")) {
          resume.classList.add("is-printing");
        }
        const pageWidth = (pageSize.widthMm * 96) / 25.4;
        const pageHeight = (pageSize.heightMm * 96) / 25.4;
        const contentWidth = Math.max(resume.offsetWidth, resume.scrollWidth);
        const contentHeight = Math.max(resume.offsetHeight, resume.scrollHeight);
        const zoom = Math.min(
          1,
          (pageWidth * 0.985) / contentWidth,
          (pageHeight * 0.985) / contentHeight,
        );
        resume.style.zoom = String(zoom);
        const pageWidthAtZoom = `${pageSize.widthMm / zoom}mm`;
        resume.style.setProperty("width", pageWidthAtZoom, "important");
        resume.style.setProperty("max-width", pageWidthAtZoom, "important");
      }
    }
    if (fitTableWidth) splitWideTable(win.document);
    const previousTitle = document.title;
    if (fitResumeToPage) document.title = "resume";
    win.focus();
    win.print();
    setTimeout(() => {
      if (fitResumeToPage) document.title = previousTitle;
      frame.remove();
    }, 1000);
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
