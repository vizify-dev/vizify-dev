import type { CloudProject } from "@/lib/cloud";
import { buildIdCardDocument } from "@/lib/cards";
import { buildCardsDocument } from "@/lib/cards/render";
import { buildCertificatesDocument } from "@/lib/certificates/render";
import { buildBoardDocument } from "@/lib/jiraboard/render";
import { buildResumeDocument } from "@/lib/resume";
import { parseResume } from "@/lib/resume/form";
import { assertNoResumeSampleData } from "@/lib/resume/sample-data";
import { buildDocument as buildTableDocument } from "@/lib/table/preview";
import { withTools } from "@/lib/table/tools";

type ProjectExportData = Pick<CloudProject, "view"> &
  Partial<Pick<CloudProject, "name" | "csv" | "css" | "themeId" | "photo">>;

export function getProjectExportFilename(
  project: Pick<CloudProject, "name" | "view"> & Partial<Pick<CloudProject, "csv">>,
): string {
  if (project.view === "resume" && project.csv) {
    try {
      const resumeName = parseResume(project.csv)
        .profile.name.normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
      if (resumeName) return `${resumeName}-vizify.html`;
    } catch {
      // Fall back to the project name when resume data cannot be parsed.
    }
  }

  const projectName = project.name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${projectName || "vizify-project"}.html`;
}

export function buildProjectExportDocument(
  project: ProjectExportData,
  defaultResumeCss: string,
): string {
  const csv = project.csv ?? "";
  const css = project.css ?? "";

  switch (project.view) {
    case "table":
      return withTools(buildTableDocument(csv, css));
    case "idcard":
      return buildIdCardDocument(csv, css);
    case "board":
      return buildBoardDocument(csv, css, project.themeId ?? undefined);
    case "cards":
      return buildCardsDocument(csv, css, true, project.themeId ?? undefined);
    case "certificates":
      return buildCertificatesDocument(csv, css, project.themeId ?? undefined);
    case "resume":
      assertNoResumeSampleData(csv, "exporting");
      return buildResumeDocument(csv, css || defaultResumeCss, project.photo ?? "");
  }
}
