import type { ExportedPdfMetrics } from "./ats-readiness";

export async function inspectExportedPdf(file: Blob): Promise<ExportedPdfMetrics> {
  if (file.size === 0 || file.size > 10 * 1024 * 1024) {
    throw new Error("Choose a non-empty PDF smaller than 10 MB.");
  }

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const document = await loadingTask.promise;
    let text = "";
    let singleColumnReadingOrder = true;
    try {
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent();
        let previousY = Number.POSITIVE_INFINITY;
        const pageText: string[] = [];
        for (const item of content.items) {
          if (!("str" in item) || !item.str.trim()) continue;
          pageText.push(item.str);
          const y = item.transform[5];
          if (y > previousY + 3) singleColumnReadingOrder = false;
          previousY = y;
        }
        text += pageText.join(" ") + "\n";
      }
      return { pageCount: document.numPages, text, singleColumnReadingOrder };
    } finally {
      await document.destroy();
    }
  } catch (error) {
    await loadingTask.destroy();
    throw error;
  }
}
