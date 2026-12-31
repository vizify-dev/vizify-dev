import {
  getGuestProject,
  persistResumeStyle,
  restoreResumeStyle,
  saveGuestProject,
  type GuestProject,
} from "@/lib/storage";
import { parseResume, type NormalizedResumeStyleSettings } from "./form";
import { getProfessionResumeStyle, PROFESSION_PRESETS } from "./presets";
import { DEFAULT_RESUME_CSV } from "./resume";
import { migrateLegacyResumeSampleCsv } from "./sample-data";

export type GuestResumeProjectLoad = {
  project: GuestProject;
  style: NormalizedResumeStyleSettings;
  recoveryError: string;
};

export function loadGuestResumeProject(id: string): GuestResumeProjectLoad | null {
  const savedProject = getGuestProject(id);
  if (!savedProject) return null;
  const project = {
    ...savedProject,
    csv: migrateLegacyResumeSampleCsv(savedProject.csv),
  };
  if (project.csv !== savedProject.csv) {
    saveGuestProject({ ...project, updatedAt: new Date().toISOString() });
  }

  const style = restoreResumeStyle(id);
  let parsed: ReturnType<typeof parseResume>;
  try {
    parsed = parseResume(project.csv);
  } catch {
    return { project, style, recoveryError: "" };
  }

  const hasContent = parsed.sourceRows
    .slice(1)
    .some((row) => row.some((value) => value.trim().length > 0));
  if (hasContent) return { project, style, recoveryError: "" };

  const preset = PROFESSION_PRESETS.find(
    (item) => `${item.label} Resume`.toLowerCase() === project.name.trim().toLowerCase(),
  );
  const isGenericWizardDraft = ["my resume", "resume draft"].includes(
    project.name.trim().toLowerCase(),
  );
  if (!preset && !isGenericWizardDraft) return { project, style, recoveryError: "" };

  const recoveredProject = {
    ...project,
    csv: preset?.csv ?? DEFAULT_RESUME_CSV,
    updatedAt: new Date().toISOString(),
  };
  const projectSaved = saveGuestProject(recoveredProject);
  const recoveredStyle = preset ? getProfessionResumeStyle(preset) : style;
  const styleSaved = preset ? persistResumeStyle(id, recoveredStyle) : true;

  return {
    project: recoveredProject,
    style: recoveredStyle,
    recoveryError:
      projectSaved && styleSaved
        ? ""
        : "A starter resume was restored for this empty draft, but the browser could not save all changes.",
  };
}
