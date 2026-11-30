import { parseCsv } from "@/lib/csv-parser";
import { diffRows, toCsvLine, type DiffLine } from "./diff";
import { buildUser, SYSTEM } from "./prompt";
import type { LlmFn } from "./llm";

export class TailorError extends Error {
  constructor(
    public code: "INVALID_RESUME" | "BAD_MODEL_OUTPUT",
    message: string,
  ) {
    super(message);
  }
}
export type TailorResult = {
  csv: string;
  changes: string[];
  diff: { lines: DiffLine[]; added: number; removed: number };
};

const norm = (r: string[]) => r.map((c) => c.trim().toLowerCase()).join("|");

/** Returns an error string if the model's CSV is unusable, else null. */
export function validateTailored(original: string[][], next: string[][]): string | null {
  if (next.length < 2) return "CSV has no data rows";
  if (norm(next[0]) !== norm(original[0]))
    return "header row changed; it must be identical to the original";
  const maxCols = Math.max(...original.map((r) => r.length));
  if (next.some((r) => r.length > maxCols))
    return `a row has more than ${maxCols} columns (unquoted comma?)`;
  const size = (rows: string[][]) => rows.reduce((n, r) => n + toCsvLine(r).length, 0);
  if (size(next) > size(original) * 2) return "output is much longer than the original";
  return null;
}

export function parseModelOutput(text: string): { csv: string; changes: string[] } | null {
  const csv = text
    .match(/<csv>([\s\S]*?)<\/csv>/i)?.[1]
    ?.replace(/^\s*```(?:csv)?\s*|\s*```\s*$/g, "")
    .trim();
  if (!csv) return null;
  const changes = (text.match(/<changes>([\s\S]*?)<\/changes>/i)?.[1] ?? "")
    .split("\n")
    .map((l) => l.replace(/^\s*-\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 8);
  return { csv, changes };
}

export async function tailorResume(
  input: { csv: string; job: { title?: string; text: string } },
  deps: { llm: LlmFn },
): Promise<TailorResult> {
  const original = parseCsv(input.csv);
  if (original.length < 2)
    throw new TailorError("INVALID_RESUME", "Resume CSV needs a header and at least one row");

  let feedback: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    const text = await deps.llm({
      system: SYSTEM,
      user: buildUser(input.csv, input.job, feedback),
    });
    const parsed = parseModelOutput(text);
    if (!parsed) {
      feedback = "no <csv> block found";
      continue;
    }
    const next = parseCsv(parsed.csv);
    const problem = validateTailored(original, next);
    if (problem) {
      feedback = problem;
      continue;
    }
    return {
      csv: next.map(toCsvLine).join("\n") + "\n",
      changes: parsed.changes,
      diff: diffRows(original, next),
    };
  }
  throw new TailorError("BAD_MODEL_OUTPUT", `Model output rejected: ${feedback}`);
}
