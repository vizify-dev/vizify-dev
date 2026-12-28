"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import type { ResumeDocument } from "@/lib/resume/resume-document";
import {
  getAvailableTextEditorHeight,
  getAvailableTextEditorWidth,
} from "@/lib/resume/pdf-text-editor-layout";

type PageElements = {
  canvas: HTMLCanvasElement | null;
  page: HTMLDivElement | null;
};

type TextElement = Extract<ResumeDocument["pages"][number]["elements"][number], { type: "text" }>;

type OriginalPdfPreviewProps = {
  file: Blob;
  zoom: number;
  document: ResumeDocument | null;
  sourceDocument: ResumeDocument | null;
  onDocumentChange: (document: ResumeDocument) => void;
};

const FONT_FAMILIES = ["Arial", "Calibri", "Carlito", "Georgia", "Helvetica", "Times New Roman"];

function fontStack(fontFamily: string): string {
  const safeFamily = fontFamily
    .replace(/^[A-Z]{6}\+/, "")
    .replace(/-(Regular|Bold|Italic|BoldItalic)$/i, "")
    .replace(/[^a-zA-Z0-9 -]/g, "")
    .trim();
  return safeFamily ? `"${safeFamily}", Arial, sans-serif` : "Arial, sans-serif";
}

function validColor(color: string): string {
  return /^#[\da-f]{6}$/i.test(color) ? color : "#000000";
}

function textElementHasChanges(element: TextElement, original: TextElement | undefined): boolean {
  if (!original) return true;
  return (
    element.text !== original.text ||
    element.fontFamily !== original.fontFamily ||
    element.fontSize !== original.fontSize ||
    element.fontWeight !== original.fontWeight ||
    element.color !== original.color ||
    element.alignment !== original.alignment ||
    Boolean(element.runs[0]?.italic) !== Boolean(original.runs[0]?.italic)
  );
}

function measureTextWidth(element: TextElement, scaleY: number): number {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return 0;
  const italic = element.runs[0]?.italic ? "italic " : "";
  context.font = `${italic}${element.fontWeight} ${element.fontSize * scaleY}px ${fontStack(element.fontFamily)}`;
  return (
    Math.max(...element.text.split(/\r?\n/).map((line) => context.measureText(line).width)) + 8
  );
}

export default function OriginalPdfPreview({
  file,
  zoom,
  document,
  sourceDocument,
  onDocumentChange,
}: OriginalPdfPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pageElementsRef = useRef(new Map<number, PageElements>());
  const pdfjsRef = useRef<typeof import("pdfjs-dist") | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [pageSizes, setPageSizes] = useState<Record<number, { width: number; height: number }>>({});
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const [editingWidth, setEditingWidth] = useState<number | null>(null);
  const [editingHeight, setEditingHeight] = useState<number | null>(null);
  const [editingOverflow, setEditingOverflow] = useState(false);
  const [loadState, setLoadState] = useState<{
    file: Blob;
    pdf: PDFDocumentProxy | null;
    error: string;
  } | null>(null);
  const currentLoadState = loadState?.file === file ? loadState : null;
  const pdf = currentLoadState?.pdf ?? null;
  const loading = currentLoadState === null;
  const error = currentLoadState?.error ?? "";
  const editingMatch = editingElementId ? findTextElement(editingElementId) : null;
  const showEditingOverflow =
    editingOverflow && editingMatch !== null && editingText !== editingMatch.element.text;
  const editingPageSize = editingMatch ? pageSizes[editingMatch.pageIndex + 1] : undefined;
  const editingScaleX =
    editingMatch && editingPageSize ? editingPageSize.width / editingMatch.pageWidth : 1;
  const editingScaleY =
    editingMatch && editingPageSize ? editingPageSize.height / editingMatch.pageHeight : 1;
  const editorMaxHeight =
    editingMatch && editingScaleX > 0
      ? getAvailableTextEditorHeight(
          editingMatch.layoutElement.bounds,
          editingMatch.pageElements
            .filter(
              (element): element is TextElement =>
                element.type === "text" && element.id !== editingElementId,
            )
            .map((element) => element.bounds),
          editingMatch.pageHeight,
          (editingWidth ?? editingMatch.layoutElement.bounds.width * editingScaleX) / editingScaleX,
        ) * editingScaleY
      : Number.POSITIVE_INFINITY;

  useEffect(() => {
    let active = true;
    let loadingTask: import("pdfjs-dist").PDFDocumentLoadingTask | null = null;

    void import("pdfjs-dist")
      .then(async (pdfjs) => {
        if (!active) return;
        pdfjsRef.current = pdfjs;
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
        const nextPdf = await loadingTask.promise;
        if (!active) {
          await nextPdf.destroy();
          return;
        }
        setLoadState({ file, pdf: nextPdf, error: "" });
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setLoadState({
          file,
          pdf: null,
          error: cause instanceof Error ? cause.message : "Could not display this PDF.",
        });
      });

    return () => {
      active = false;
      if (loadingTask) void loadingTask.destroy();
    };
  }, [file]);

  useEffect(() => {
    const pdfjs = pdfjsRef.current;
    if (!pdf || !pdfjs || !containerRef.current) return;

    let active = true;
    let generation = 0;
    const renderTasks: RenderTask[] = [];
    const showRenderError = (currentGeneration: number) => {
      if (active && currentGeneration === generation) {
        setLoadState({ file, pdf, error: "Could not render every page of this PDF." });
      }
    };
    const renderPages = async () => {
      const currentGeneration = ++generation;
      const container = containerRef.current;
      if (!container || container.clientWidth <= 0) return;
      const containerStyle = window.getComputedStyle(container);
      const horizontalPadding =
        Number.parseFloat(containerStyle.paddingLeft) +
        Number.parseFloat(containerStyle.paddingRight);
      const availableWidth = Math.max(1, container.clientWidth - horizontalPadding);
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        if (!active || currentGeneration !== generation) return;
        const elements = pageElementsRef.current.get(pageNumber);
        if (!elements?.canvas || !elements.page) {
          showRenderError(currentGeneration);
          return;
        }

        let page: Awaited<ReturnType<PDFDocumentProxy["getPage"]>>;
        try {
          page = await pdf.getPage(pageNumber);
        } catch {
          showRenderError(currentGeneration);
          return;
        }
        if (!active || currentGeneration !== generation) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(1.6, availableWidth / baseViewport.width) * (zoom / 100);
        const viewport = page.getViewport({ scale: fitScale });
        const outputViewport = page.getViewport({ scale: fitScale * pixelRatio });
        const canvas = elements.canvas;
        const context = canvas.getContext("2d", { alpha: false });
        if (!context) {
          setLoadState({ file, pdf, error: "Could not create the PDF page canvas." });
          return;
        }

        elements.page.style.width = `${viewport.width}px`;
        elements.page.style.height = `${viewport.height}px`;
        setPageSizes((current) => {
          const existing = current[pageNumber];
          if (existing?.width === viewport.width && existing.height === viewport.height) {
            return current;
          }
          return {
            ...current,
            [pageNumber]: { width: viewport.width, height: viewport.height },
          };
        });
        canvas.width = Math.ceil(outputViewport.width);
        canvas.height = Math.ceil(outputViewport.height);
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        const renderTask = page.render({ canvasContext: context, viewport: outputViewport });
        renderTasks.push(renderTask);
        try {
          await renderTask.promise;
        } catch (cause) {
          if (!(cause instanceof Error && cause.name === "RenderingCancelledException")) {
            showRenderError(currentGeneration);
          }
          return;
        }
      }
    };

    const rerender = () => {
      generation += 1;
      for (const task of renderTasks) task.cancel();
      renderTasks.length = 0;
      void renderPages();
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(rerender);
    observer?.observe(containerRef.current);
    void renderPages();

    return () => {
      active = false;
      generation += 1;
      observer?.disconnect();
      for (const task of renderTasks) task.cancel();
    };
  }, [file, pdf, zoom]);

  useEffect(() => {
    if (!editingElementId || !editorRef.current) return;
    const editor = editorRef.current;
    editor.focus();
    editor.setSelectionRange(editor.value.length, editor.value.length);
    editor.style.height = "auto";
    const nextHeight = Math.min(editor.scrollHeight, editorMaxHeight);
    editor.style.height = `${nextHeight}px`;
    editor.style.overflowY = editor.scrollHeight > editorMaxHeight + 1 ? "auto" : "hidden";
    setEditingHeight(nextHeight);
    setEditingOverflow(editor.scrollHeight > editorMaxHeight + 1);
  }, [editingElementId, editingWidth, editorMaxHeight]);

  function findTextElement(id: string): {
    pageIndex: number;
    pageHeight: number;
    pageWidth: number;
    pageElements: ResumeDocument["pages"][number]["elements"];
    layoutElement: TextElement;
    element: TextElement;
  } | null {
    if (!document) return null;
    for (const [pageIndex, page] of document.pages.entries()) {
      const element = page.elements.find((candidate) => candidate.id === id);
      if (element?.type === "text") {
        const sourcePage = sourceDocument?.pages.find(
          (candidate) => candidate.pageNumber === page.pageNumber,
        );
        const sourceElement = sourcePage?.elements.find(
          (candidate): candidate is TextElement => candidate.type === "text" && candidate.id === id,
        );
        return {
          pageIndex,
          pageHeight: page.height,
          pageWidth: page.width,
          pageElements: sourcePage?.elements ?? page.elements,
          layoutElement: sourceElement ?? element,
          element,
        };
      }
    }
    return null;
  }

  function updateTextElement(elementId: string, update: (element: TextElement) => TextElement) {
    if (!document) return;
    let changed = false;
    const pages = document.pages.map((page) => ({
      ...page,
      elements: page.elements.map((element) => {
        if (element.id !== elementId || element.type !== "text") return element;
        changed = true;
        return update(element);
      }),
    }));
    if (changed) onDocumentChange({ ...document, pages });
  }

  function commitText(
    elementId: string,
    value: string,
    heightPixels?: number,
    widthPixels?: number,
  ) {
    const match = findTextElement(elementId);
    if (!match) return;
    const pageSize = pageSizes[match.pageIndex + 1];
    const layoutBounds = match.layoutElement.bounds;
    const scaleX = pageSize && pageSize.width > 0 ? pageSize.width / match.pageWidth : 1;
    const otherBounds = match.pageElements
      .filter(
        (candidate): candidate is TextElement =>
          candidate.type === "text" && candidate.id !== elementId,
      )
      .map((candidate) => candidate.bounds);
    const maxWidth = getAvailableTextEditorWidth(layoutBounds, otherBounds, match.pageWidth);
    const widthInPoints =
      widthPixels !== undefined && scaleX > 0 ? widthPixels / scaleX : layoutBounds.width;
    const safeWidth = Math.min(Math.max(layoutBounds.width, widthInPoints), maxWidth);
    const maxHeight = getAvailableTextEditorHeight(
      layoutBounds,
      otherBounds,
      match.pageHeight,
      safeWidth,
    );
    const heightInPoints =
      pageSize && pageSize.height > 0 && heightPixels !== undefined
        ? heightPixels / (pageSize.height / match.pageHeight)
        : layoutBounds.height;
    const safeHeight = Math.max(1, Math.min(heightInPoints, maxHeight));
    updateTextElement(elementId, (element) => {
      const bounds = {
        ...layoutBounds,
        width: safeWidth,
        height: safeHeight,
      };
      const firstRun = element.runs[0];
      return {
        ...element,
        text: value,
        bounds,
        runs: [
          {
            text: value,
            bounds,
            fontFamily: firstRun?.fontFamily ?? element.fontFamily,
            fontSize: firstRun?.fontSize ?? element.fontSize,
            fontWeight: firstRun?.fontWeight ?? element.fontWeight,
            italic: firstRun?.italic ?? false,
            color: firstRun?.color ?? element.color,
          },
        ],
      };
    });
    setEditingElementId(null);
    setEditingWidth(null);
    setEditingHeight(null);
    setEditingOverflow(false);
  }

  function updateSelectedStyle(
    patch: Partial<
      Pick<TextElement, "fontFamily" | "fontSize" | "fontWeight" | "color" | "alignment">
    > & { italic?: boolean },
  ) {
    if (!selectedElementId) return;
    updateTextElement(selectedElementId, (element) => ({
      ...element,
      ...patch,
      runs: element.runs.map((run) => ({
        ...run,
        fontFamily: patch.fontFamily ?? run.fontFamily,
        fontSize: patch.fontSize ?? run.fontSize,
        fontWeight: patch.fontWeight ?? run.fontWeight,
        color: patch.color ?? run.color,
        italic: patch.italic ?? run.italic,
      })),
    }));
  }

  return (
    <div
      ref={containerRef}
      aria-label="Original resume preview"
      data-document-version={document?.version}
      className="flex min-h-full w-full flex-col items-center gap-5 overflow-auto px-4 py-4 sm:gap-6 sm:px-6 sm:py-6"
    >
      {!loading && !error && document && showEditingOverflow && (
        <p
          aria-live="polite"
          className="m-0 rounded-lg border border-[#c8d9e0] bg-white px-3 py-2 text-xs text-[#425b66] shadow-sm"
        >
          Text exceeds the available space. Scroll inside the edit box and shorten it before leaving
          edit mode.
        </p>
      )}
      {loading ? (
        <p className="m-auto text-sm text-[#667085]">Rendering your original resume...</p>
      ) : error ? (
        <p role="alert" className="m-auto max-w-md text-center text-sm text-red-700">
          {error}
        </p>
      ) : (
        Array.from({ length: pdf?.numPages ?? 0 }, (_, index) => {
          const pageNumber = index + 1;
          const pageModel = document?.pages.find((page) => page.pageNumber === pageNumber);
          const originalPage = sourceDocument?.pages.find((page) => page.pageNumber === pageNumber);
          const size = pageSizes[pageNumber];
          const scaleX = size && pageModel ? size.width / pageModel.width : 1;
          const scaleY = size && pageModel ? size.height / pageModel.height : 1;
          const selected = pageModel?.elements.find(
            (element) => element.id === selectedElementId && element.type === "text",
          );
          const selectedText = selected?.type === "text" ? selected : null;
          const selectedBounds = selectedText?.bounds;

          return (
            <div
              key={pageNumber}
              ref={(element) => {
                const current = pageElementsRef.current.get(pageNumber) ?? {
                  canvas: null,
                  page: null,
                };
                current.page = element;
                pageElementsRef.current.set(pageNumber, current);
              }}
              data-page-number={pageNumber}
              onClick={(event) => {
                if (event.target === event.currentTarget) setSelectedElementId(null);
              }}
              className="relative shrink-0 bg-white shadow-[0_12px_30px_-18px_rgba(16,32,43,0.5)]"
            >
              <canvas
                ref={(canvas) => {
                  const current = pageElementsRef.current.get(pageNumber) ?? {
                    canvas: null,
                    page: null,
                  };
                  current.canvas = canvas;
                  pageElementsRef.current.set(pageNumber, current);
                }}
                aria-label={`Original resume page ${pageNumber}`}
                className="pointer-events-none block"
              />
              {pageModel?.elements.map((element) => {
                if (element.type !== "text") return null;
                const bounds = element.bounds;
                const layoutPage = originalPage ?? pageModel;
                const layoutElement = layoutPage.elements.find(
                  (candidate): candidate is TextElement =>
                    candidate.type === "text" && candidate.id === element.id,
                );
                const layoutBounds = layoutElement?.bounds ?? bounds;
                const isSelected = element.id === selectedElementId;
                const isEditing = element.id === editingElementId;
                const hasChanges = textElementHasChanges(
                  element,
                  originalPage?.elements.find(
                    (original): original is TextElement =>
                      original.type === "text" && original.id === element.id,
                  ),
                );
                const firstRun = element.runs[0];
                const fontSize = element.fontSize * scaleY;
                const lineHeight =
                  element.fontSize > 0 ? Math.max(1, element.lineSpacing / element.fontSize) : 1.2;
                const otherTextElements = layoutPage.elements.filter(
                  (candidate): candidate is TextElement =>
                    candidate.type === "text" && candidate.id !== element.id,
                );
                const otherBounds = otherTextElements.map((candidate) => candidate.bounds);
                const availableWidth = getAvailableTextEditorWidth(
                  layoutBounds,
                  otherBounds,
                  layoutPage.width,
                );
                const textBoxWidth = Math.min(
                  Math.max(layoutBounds.width, bounds.width),
                  availableWidth,
                );
                const editorWidth = editingWidth ?? textBoxWidth * scaleX;
                const editorMaxHeight =
                  scaleX > 0
                    ? getAvailableTextEditorHeight(
                        layoutBounds,
                        otherBounds,
                        layoutPage.height,
                        editorWidth / scaleX,
                      ) * scaleY
                    : Number.POSITIVE_INFINITY;
                const textBoxHeight = Math.min(
                  Math.max(layoutBounds.height, bounds.height),
                  editorMaxHeight / scaleY,
                );
                const commonStyle: React.CSSProperties = {
                  position: "absolute",
                  left: `${layoutBounds.x * scaleX}px`,
                  top: `${layoutBounds.y * scaleY - (isEditing ? 1 : 0)}px`,
                  width: `${Math.max(1, isEditing ? editorWidth : textBoxWidth * scaleX)}px`,
                  minHeight: `${Math.max(1, textBoxHeight * scaleY)}px`,
                  color: hasChanges ? element.color : "transparent",
                  fontFamily: fontStack(element.fontFamily),
                  fontSize: `${fontSize}px`,
                  fontWeight: element.fontWeight,
                  fontStyle: firstRun?.italic ? "italic" : "normal",
                  lineHeight,
                  textAlign: element.alignment,
                  whiteSpace: "pre-wrap",
                  overflowWrap: "anywhere",
                  padding: 0,
                  margin: 0,
                  zIndex: isSelected ? 15 : 5,
                };

                if (isEditing) {
                  return (
                    <textarea
                      key={element.id}
                      ref={editorRef}
                      aria-label="Edit resume text"
                      rows={1}
                      value={editingText}
                      onChange={(event) => {
                        setEditingText(event.currentTarget.value);
                        event.currentTarget.style.height = "auto";
                        const requestedHeight = event.currentTarget.scrollHeight;
                        const height = Math.min(requestedHeight, editorMaxHeight);
                        event.currentTarget.style.height = `${height}px`;
                        event.currentTarget.style.overflowY =
                          requestedHeight > editorMaxHeight + 1 ? "auto" : "hidden";
                        setEditingHeight(height);
                        setEditingOverflow(requestedHeight > editorMaxHeight + 1);
                      }}
                      onBlur={(event) => {
                        const editor = event.currentTarget;
                        if (editor.value === element.text) {
                          setEditingElementId(null);
                          setEditingWidth(null);
                          setEditingHeight(null);
                          setEditingOverflow(false);
                          return;
                        }
                        if (editor.scrollHeight > editorMaxHeight + 1) {
                          setEditingOverflow(true);
                          window.setTimeout(() => editor.focus(), 0);
                          return;
                        }
                        commitText(
                          element.id,
                          editor.value,
                          editingHeight ?? undefined,
                          editingWidth ?? undefined,
                        );
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          event.preventDefault();
                          setEditingElementId(null);
                          setEditingWidth(null);
                          setEditingHeight(null);
                          setEditingOverflow(false);
                        }
                      }}
                      style={{
                        ...commonStyle,
                        color: element.color,
                        height: editingHeight ? `${editingHeight}px` : undefined,
                        resize: "none",
                        overflow: editingOverflow ? "auto" : "hidden",
                        background: "#ffffff",
                        border: 0,
                        outline: "2px solid #1683ff",
                        outlineOffset: 0,
                        boxShadow: "0 0 0 1px rgba(255,255,255,.9)",
                      }}
                      className="z-20"
                    />
                  );
                }

                return (
                  <div
                    key={element.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select text: ${element.text.slice(0, 80)}`}
                    onClick={() => setSelectedElementId(element.id)}
                    onDoubleClick={() => {
                      setSelectedElementId(element.id);
                      setEditingText(element.text);
                      if (layoutPage) {
                        const availableEditorWidth = availableWidth * scaleX;
                        const measuredWidth = measureTextWidth(element, scaleY);
                        setEditingWidth(
                          Math.max(
                            textBoxWidth * scaleX,
                            Math.min(availableEditorWidth, measuredWidth),
                          ),
                        );
                      } else {
                        setEditingWidth(textBoxWidth * scaleX);
                      }
                      setEditingElementId(element.id);
                      setEditingHeight(null);
                      setEditingOverflow(false);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedElementId(element.id);
                      }
                      if (event.key === "F2") {
                        setSelectedElementId(element.id);
                        setEditingText(element.text);
                        if (layoutPage) {
                          const availableEditorWidth = availableWidth * scaleX;
                          const measuredWidth = measureTextWidth(element, scaleY);
                          setEditingWidth(
                            Math.max(
                              textBoxWidth * scaleX,
                              Math.min(availableEditorWidth, measuredWidth),
                            ),
                          );
                        } else {
                          setEditingWidth(textBoxWidth * scaleX);
                        }
                        setEditingElementId(element.id);
                        setEditingHeight(null);
                        setEditingOverflow(false);
                      }
                    }}
                    style={{
                      ...commonStyle,
                      height: hasChanges ? `${textBoxHeight * scaleY}px` : undefined,
                      outline: isSelected ? "2px solid #1683ff" : "none",
                      outlineOffset: 0,
                      cursor: "text",
                      userSelect: "text",
                      background: hasChanges ? "#ffffff" : "transparent",
                      overflow: hasChanges ? "auto" : "hidden",
                    }}
                  >
                    {hasChanges ? element.text : ""}
                  </div>
                );
              })}
              {selectedText && selectedBounds && !editingElementId && (
                <div
                  role="toolbar"
                  aria-label="Selected text formatting"
                  className="absolute z-30 flex max-w-[calc(100%-12px)] flex-wrap items-center gap-1 rounded-lg border border-[#d6dce2] bg-white p-1.5 text-xs shadow-lg"
                  style={{
                    left: `${Math.max(0, Math.min(selectedBounds.x * scaleX, (size?.width ?? 0) - 300))}px`,
                    top: `${Math.max(0, selectedBounds.y * scaleY - 42)}px`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setEditingText(selectedText.text);
                      setEditingElementId(selectedText.id);
                      setEditingHeight(null);
                    }}
                    className="rounded px-2 py-1 font-medium text-[#172b4d] hover:bg-[#f0f3f6]"
                  >
                    Edit text
                  </button>
                  <select
                    aria-label="Font family"
                    value={selectedText.fontFamily}
                    onChange={(event) => updateSelectedStyle({ fontFamily: event.target.value })}
                    className="max-w-28 rounded border border-[#e2e2e2] bg-white px-1 py-1"
                  >
                    {Array.from(new Set([selectedText.fontFamily, ...FONT_FAMILIES])).map(
                      (family) => (
                        <option key={family} value={family}>
                          {family}
                        </option>
                      ),
                    )}
                  </select>
                  <label className="flex items-center gap-1">
                    <span className="sr-only">Font size</span>
                    <input
                      aria-label="Font size"
                      type="number"
                      min="4"
                      max="96"
                      step="1"
                      value={selectedText.fontSize}
                      onChange={(event) => {
                        const sizeValue = Number(event.target.value);
                        if (Number.isFinite(sizeValue) && sizeValue >= 4 && sizeValue <= 96) {
                          updateSelectedStyle({ fontSize: sizeValue });
                        }
                      }}
                      className="w-12 rounded border border-[#e2e2e2] px-1 py-1"
                    />
                  </label>
                  <button
                    type="button"
                    aria-label="Bold"
                    aria-pressed={selectedText.fontWeight >= 600}
                    onClick={() =>
                      updateSelectedStyle({
                        fontWeight: selectedText.fontWeight >= 600 ? 400 : 700,
                      })
                    }
                    className="rounded px-2 py-1 font-bold hover:bg-[#f0f3f6] aria-pressed:bg-[#e6f1ff]"
                  >
                    B
                  </button>
                  <button
                    type="button"
                    aria-label="Italic"
                    aria-pressed={Boolean(selectedText.runs[0]?.italic)}
                    onClick={() => updateSelectedStyle({ italic: !selectedText.runs[0]?.italic })}
                    className="rounded px-2 py-1 italic hover:bg-[#f0f3f6] aria-pressed:bg-[#e6f1ff]"
                  >
                    I
                  </button>
                  <input
                    aria-label="Text color"
                    type="color"
                    value={validColor(selectedText.color)}
                    onChange={(event) => updateSelectedStyle({ color: event.target.value })}
                    className="size-7 cursor-pointer rounded border border-[#e2e2e2] bg-white p-0.5"
                  />
                  {(["left", "center", "right"] as const).map((alignment) => (
                    <button
                      key={alignment}
                      type="button"
                      aria-label={`Align ${alignment}`}
                      aria-pressed={selectedText.alignment === alignment}
                      onClick={() => updateSelectedStyle({ alignment })}
                      className="rounded px-1.5 py-1 capitalize hover:bg-[#f0f3f6] aria-pressed:bg-[#e6f1ff]"
                    >
                      {alignment === "center" ? "C" : alignment === "right" ? "R" : "L"}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
