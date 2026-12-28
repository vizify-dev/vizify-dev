import { toCsv } from "@/lib/csv-serialize";

export async function importResumeFileToCsv(file: File): Promise<string> {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const { importPdfResume } = await import("@/lib/resume/import-pdf");
    return importPdfResume(file);
  }

  if (file.type === "text/plain" || /\.txt$/i.test(file.name)) {
    const text = (await file.text()).trim();
    if (!text) throw new Error("The text file is empty.");
    return toCsv([
      ["section", "title", "subtitle", "date", "details"],
      ["About Me", "", "", "", text],
    ]);
  }

  throw new Error("Choose a PDF or plain text (.txt) resume file.");
}
