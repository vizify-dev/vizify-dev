export type DiffLine = { type: "same" | "add" | "del"; line: string };

export function toCsvLine(row: string[]): string {
  return row.map((f) => (/[",\r\n]/.test(f) ? `"${f.replace(/"/g, '""')}"` : f)).join(",");
}

/** Line-level LCS diff between two lists of CSV lines. */
export function diffLines(a: string[], b: string[]): DiffLine[] {
  const n = a.length,
    m = b.length;
  const t: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    }
  }
  const out: DiffLine[] = [];
  let i = 0,
    j = 0;
  while (i < n || j < m) {
    if (i >= n) {
      out.push({ type: "add", line: b[j++] });
    } else if (j >= m) {
      out.push({ type: "del", line: a[i++] });
    } else if (a[i] === b[j]) {
      out.push({ type: "same", line: a[i] });
      i++;
      j++;
    } else if (t[i + 1][j] >= t[i][j + 1]) {
      out.push({ type: "del", line: a[i++] });
    } else {
      out.push({ type: "add", line: b[j++] });
    }
  }
  return out;
}

export function diffRows(
  a: string[][],
  b: string[][],
): { lines: DiffLine[]; added: number; removed: number } {
  const lines = diffLines(a.map(toCsvLine), b.map(toCsvLine));
  return {
    lines,
    added: lines.filter((l) => l.type === "add").length,
    removed: lines.filter((l) => l.type === "del").length,
  };
}
