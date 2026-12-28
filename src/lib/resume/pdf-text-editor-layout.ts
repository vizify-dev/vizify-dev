export type TextEditorBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function getAvailableTextEditorWidth(
  bounds: TextEditorBounds,
  otherBounds: TextEditorBounds[],
  pageWidth: number,
): number {
  let right = Math.max(bounds.x + bounds.width, pageWidth - 2);
  const originalRight = bounds.x + bounds.width;

  for (const other of otherBounds) {
    const overlapsVertically =
      other.y < bounds.y + bounds.height && other.y + other.height > bounds.y;
    if (overlapsVertically && other.x >= originalRight) {
      right = Math.min(right, other.x - 2);
    }
  }

  return Math.max(bounds.width, right - bounds.x);
}

export function getAvailableTextEditorHeight(
  bounds: TextEditorBounds,
  otherBounds: TextEditorBounds[],
  pageHeight: number,
  editorWidth: number,
): number {
  let bottom = pageHeight;
  const editorRight = bounds.x + editorWidth;

  for (const other of otherBounds) {
    const overlapsHorizontally = bounds.x < other.x + other.width && editorRight > other.x;
    if (overlapsHorizontally && other.y > bounds.y) {
      bottom = Math.min(bottom, other.y);
    }
  }

  const pageBottom = Math.max(bounds.y, pageHeight);
  const availableHeight = Math.max(0, Math.min(bottom, pageBottom) - bounds.y);
  return availableHeight;
}
