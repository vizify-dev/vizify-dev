import { parseCsv } from "@/lib/csv-parser";
import { toCsv } from "@/lib/csv-serialize";

export function replaceOriginalPdfTextInCsv(
  csv: string,
  originalText: string,
  previousText: string,
  replacement: string,
): string {
  const rows = parseCsv(csv);
  const exactCandidates = [previousText, originalText]
    .map((text) => text.trim())
    .filter((text, index, all) => text && all.indexOf(text) === index)
    .sort((left, right) => right.length - left.length);

  for (const row of rows) {
    for (let index = 0; index < row.length; index += 1) {
      const cell = row[index] ?? "";
      const candidate = exactCandidates.find((value) => cell.includes(value));
      if (!candidate) continue;
      row[index] = cell.split(candidate).join(replacement);
      return toCsv(rows);
    }
  }

  const candidates = new Set<string>();
  const segments: string[] = [];
  let updated = false;
  for (const text of [previousText, originalText]) {
    const normalized = text.trim();
    if (!normalized) continue;
    candidates.add(normalized);

    for (const separator of ["|", " – ", " - ", ",", ";"]) {
      for (const segment of normalized.split(separator)) {
        const candidate = segment.trim();
        if (candidate) {
          candidates.add(candidate);
          if (!segments.includes(candidate)) segments.push(candidate);
        }
      }
    }
  }

  const orderedCandidates = [...candidates].sort((left, right) => right.length - left.length);

  let targetRowIndex = -1;
  let targetCellIndex = -1;
  let targetCandidate = "";
  let targetScore = 0;

  for (const row of rows) {
    for (let index = 0; index < row.length; index += 1) {
      const cell = row[index] ?? "";
      const candidate = orderedCandidates.find((value) => cell.includes(value));
      if (!candidate) continue;

      const score = segments.filter((segment) => cell.includes(segment)).length;
      const rowIndex = rows.indexOf(row);
      if (score > targetScore) {
        targetRowIndex = rowIndex;
        targetCellIndex = index;
        targetCandidate = candidate;
        targetScore = score;
      }
    }
  }

  if (targetRowIndex >= 0 && targetCellIndex >= 0) {
    const targetRow = rows[targetRowIndex];
    if (!targetRow) return csv;
    const cell = targetRow[targetCellIndex] ?? "";
    const segmentCandidate =
      segments.find((segment) => segment.length > 1 && cell.includes(segment)) ?? targetCandidate;
    targetRow[targetCellIndex] = cell.split(segmentCandidate).join(replacement);
    updated = true;
  }

  return updated ? toCsv(rows) : csv;
}
