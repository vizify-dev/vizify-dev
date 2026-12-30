"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import {
  createGuestProject,
  GUEST_PROJECT_LIMIT,
  listGuestProjects,
  persistResumeStyle,
  type GuestProject,
} from "@/lib/storage";
import { toCsv as serializeRows } from "@/lib/csv-serialize";
import { parseResume, toCsv as serializeResume } from "@/lib/resume/form";
import { importResumeFile as importResumeFileWithLayout } from "@/lib/resume/import-file";
import {
  saveOriginalResumeDocument,
  saveOriginalResumeDocumentWhenReady,
} from "@/lib/resume/original-pdf-storage";
import {
  wakeResumeParser,
  type ImportedOriginalResumeDocument,
} from "@/lib/resume/resume-parser-client";
import { guestProjectLimitSignInHref } from "@/lib/guest-project-limit";
import {
  getProfessionResumeStyle,
  PROFESSION_PRESETS,
  type ProfessionPreset,
  type ProfessionPresetId,
} from "@/lib/resume/presets";

type StartSource = "upload" | "fresh";
type ProfessionChoice = ProfessionPresetId | "other" | "";
type ExperienceLevel = "Fresher / Intern" | "1 year" | "2–4 years" | "5+ years";

type ResumeStartDetails = {
  role: string;
  location: string;
  name: string;
  email: string;
  phone: string;
  linkedin: string;
  summary: string;
  experienceTitle: string;
  company: string;
  dates: string;
  highlights: string;
  skills: string;
};

const EMPTY_DETAILS: ResumeStartDetails = {
  role: "",
  location: "",
  name: "",
  email: "",
  phone: "",
  linkedin: "",
  summary: "",
  experienceTitle: "",
  company: "",
  dates: "",
  highlights: "",
  skills: "",
};

const FIELD_CLASS =
  "mt-1.5 w-full rounded-uber-sm border border-line bg-surface px-3 py-2.5 text-[14px] text-ink outline-none transition focus:border-uber-black focus:ring-2 focus:ring-uber-black/10";

function createResumeCsv(details: ResumeStartDetails, preset?: ProfessionPreset) {
  if (preset) {
    const data = parseResume(preset.csv);
    data.profile.name = details.name.trim() || "Your Name";
    data.profile.title = details.role.trim() || preset.label;
    data.profile.email = details.email.trim();
    data.profile.phone = details.phone.trim();
    data.profile.location = details.location.trim();
    data.profile.linkedin = details.linkedin.trim();
    data.profile.website = "";
    if (details.summary.trim()) data.profile.summary = details.summary.trim();

    const achievements = details.highlights
      .split(/\r?\n|\|/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (
      details.experienceTitle.trim() ||
      details.company.trim() ||
      details.dates.trim() ||
      achievements.length
    ) {
      const firstJob = data.jobs[0];
      if (firstJob) {
        firstJob.role = details.experienceTitle.trim() || firstJob.role;
        firstJob.company = details.company.trim() || firstJob.company;
        firstJob.dates = details.dates.trim() || firstJob.dates;
        if (achievements.length) firstJob.achievements = achievements;
      } else {
        data.jobs.push({
          id: "wizard-experience",
          sourceIndex: null,
          section: "Work Experience",
          role: details.experienceTitle.trim(),
          company: details.company.trim(),
          dates: details.dates.trim(),
          achievements,
        });
      }
    }

    const skills = details.skills
      .split(/[,\n;]/)
      .map((skill) => skill.trim())
      .filter(Boolean);
    if (skills.length) data.skills = skills;
    return serializeResume(data);
  }

  const rows = [["section", "title", "subtitle", "date", "details"]];
  if (details.name || details.role)
    rows.push(["Name", details.name.trim() || "Your Name", details.role, "", ""]);
  for (const contact of [details.email, details.phone, details.location, details.linkedin]) {
    if (contact.trim()) rows.push(["Contact", "", "", "", contact.trim()]);
  }
  if (details.summary.trim()) rows.push(["About Me", "", "", "", details.summary.trim()]);

  const highlights = details.highlights
    .split(/\r?\n|\|/)
    .map((item) => item.trim())
    .filter(Boolean)
    .join("|");
  if (details.experienceTitle || details.company || details.dates || highlights) {
    rows.push([
      "Work Experience",
      details.experienceTitle.trim(),
      details.company.trim(),
      details.dates.trim(),
      highlights,
    ]);
  }

  const skills = details.skills
    .split(/[,\n;]/)
    .map((skill) => skill.trim())
    .filter(Boolean);
  if (skills.length) rows.push(["Technical Skills", "", "", "", skills.join("|")]);

  return serializeRows(rows);
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  multiline?: boolean;
}) {
  return (
    <label className="block text-[12px] font-medium text-ink3">
      {label}
      {multiline ? (
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={3}
          className={`${FIELD_CLASS} resize-y`}
        />
      ) : (
        <input
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className={FIELD_CLASS}
        />
      )}
    </label>
  );
}

export default function ResumeStartDialog({
  open,
  onClose,
  initialRole = "",
  initialSource = "upload",
}: {
  open: boolean;
  onClose: () => void;
  initialRole?: string;
  initialSource?: StartSource;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [details, setDetails] = useState({ ...EMPTY_DETAILS, role: initialRole });
  const [source, setSource] = useState<StartSource>(initialSource);
  const [professionChoice, setProfessionChoice] = useState<ProfessionChoice>(() => {
    const preset = PROFESSION_PRESETS.find(
      (item) => item.label.toLowerCase() === initialRole.toLowerCase(),
    );
    return preset?.id ?? (initialRole ? "other" : "");
  });
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("1 year");
  const [importedCsv, setImportedCsv] = useState("");
  const [importedThemeId, setImportedThemeId] = useState("resume-plain");
  const [importedResume, setImportedResume] = useState<ReturnType<typeof parseResume> | null>(null);
  const [importedOriginalDocument, setImportedOriginalDocument] =
    useState<ImportedOriginalResumeDocument | null>(null);
  const [importedOriginalPdf, setImportedOriginalPdf] = useState<File | null>(null);
  const [importedOriginalDocumentReady, setImportedOriginalDocumentReady] = useState<
    Promise<ImportedOriginalResumeDocument | null> | undefined
  >();
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [importStage, setImportStage] = useState("");
  const [error, setError] = useState("");
  const [savedProject, setSavedProject] = useState<GuestProject | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) wakeResumeParser();
  }, [open]);

  function clearError() {
    setError("");
  }

  function update(field: keyof ResumeStartDetails, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));
  }

  function chooseProfession(value: string) {
    if (value === "other") {
      setProfessionChoice("other");
      update("role", "");
      return;
    }

    const preset = PROFESSION_PRESETS.find((item) => item.id === value);
    if (!value) {
      setProfessionChoice("");
      update("role", "");
    } else if (preset) {
      setProfessionChoice(preset.id);
      update("role", preset.label);
    }
  }

  async function importResumeFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    clearError();
    setIsImporting(true);
    setImportStage("Preparing upload…");
    try {
      const fileImport = await importResumeFileWithLayout(file, { onProgress: setImportStage });
      const csv = fileImport.csv;

      const imported = parseResume(csv);
      const importedRole = details.role || imported.profile.title;
      const matchingProfession = PROFESSION_PRESETS.find(
        (preset) => preset.label.toLowerCase() === importedRole.toLowerCase(),
      );
      setImportedCsv(csv);
      setImportedThemeId(fileImport.themeId);
      setImportedResume(imported);
      setImportedOriginalDocument(fileImport.originalDocument ?? null);
      setImportedOriginalPdf(fileImport.originalPdf ?? null);
      setImportedOriginalDocumentReady(fileImport.originalDocumentReady);
      setUploadedFileName(file.name);
      setProfessionChoice(matchingProfession?.id ?? (importedRole ? "other" : ""));
      setDetails((current) => ({
        ...current,
        name: imported.profile.name || current.name,
        role: current.role || imported.profile.title,
        email: imported.profile.email || current.email,
        phone: imported.profile.phone || current.phone,
        location: current.location || imported.profile.location,
        linkedin: imported.profile.linkedin || current.linkedin,
        summary: imported.profile.summary || current.summary,
        experienceTitle: imported.jobs[0]?.role || current.experienceTitle,
        company: imported.jobs[0]?.company || current.company,
        dates: imported.jobs[0]?.dates || current.dates,
        highlights: imported.jobs[0]?.achievements.join("\n") || current.highlights,
        skills: imported.skills.join(", ") || current.skills,
      }));
      setStep(3);
    } catch (importError) {
      setError(
        importError instanceof Error
          ? importError.message
          : "The resume file could not be imported.",
      );
    } finally {
      setIsImporting(false);
      setImportStage("");
    }
  }

  function continueToDetails() {
    clearError();
    if (importedCsv) {
      setStep(3);
    } else {
      setStep(2);
    }
  }

  function selectSource(nextSource: StartSource) {
    setSource(nextSource);
    if (nextSource !== "upload") {
      setImportedCsv("");
      setImportedThemeId("resume-plain");
      setImportedResume(null);
      setImportedOriginalDocument(null);
      setImportedOriginalPdf(null);
      setImportedOriginalDocumentReady(undefined);
      setUploadedFileName("");
    }
    clearError();
  }

  function openResumeFilePicker() {
    selectSource("upload");
    fileInput.current?.click();
  }

  async function saveAndOpenInStudio() {
    clearError();
    if (!importedCsv && !details.role.trim()) {
      setError("Select a profession or enter a custom target job title before opening the studio.");
      return;
    }

    const preset = PROFESSION_PRESETS.find((item) => item.id === professionChoice);
    const project =
      savedProject ??
      createGuestProject({
        name: `${details.name.trim() || preset?.label || "My"} Resume`,
        csv: importedCsv || createResumeCsv(details, preset),
        css: "",
        themeId: importedCsv ? importedThemeId : "resume-plain",
        photo: "",
      });

    if (!project) {
      const reachedLimit = listGuestProjects().length >= GUEST_PROJECT_LIMIT;
      if (reachedLimit) {
        onClose();
        router.push(guestProjectLimitSignInHref("/"));
        return;
      }
      setError("Your draft could not be saved. Browser storage may be unavailable or full.");
      return;
    }

    setSavedProject(project);
    if (importedOriginalDocument) {
      try {
        await saveOriginalResumeDocument(
          project.id,
          importedOriginalDocument.sourceFile,
          importedOriginalDocument.previewFile,
          importedOriginalDocument.document,
          importedOriginalDocument.sourceFile.name,
          importedCsv,
        );
      } catch (saveError) {
        setError(
          saveError instanceof Error
            ? `The resume was imported, but its original file could not be stored: ${saveError.message}`
            : "The original file could not be stored. Please retry.",
        );
        return;
      }
    } else if (importedOriginalPdf) {
      try {
        await saveOriginalResumeDocument(
          project.id,
          importedOriginalPdf,
          importedOriginalPdf,
          null,
          importedOriginalPdf.name,
          importedCsv,
        );
      } catch {
        setError(
          "Your resume was saved, but its uploaded PDF could not be stored in this browser.",
        );
        return;
      }
    }
    saveOriginalResumeDocumentWhenReady(
      project.id,
      uploadedFileName,
      importedCsv,
      importedOriginalDocumentReady,
    );

    if (preset && !persistResumeStyle(project.id, getProfessionResumeStyle(preset))) {
      setError("Your draft was saved, but its profession style could not be saved. Try again.");
      return;
    }

    clearError();
    onClose();
    router.push(`/editor?guest=1&guestProject=${encodeURIComponent(project.id)}`);
  }

  function submitResume(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step === 1) {
      continueToDetails();
      return;
    }
    if (step === 2) {
      clearError();
      setStep(3);
      return;
    }

    void saveAndOpenInStudio();
  }

  const headings = ["Let's set up your resume", "Your details", "Preview & launch"];
  const descriptions = [
    "Upload a file to jump to preview, or start fresh in under 2 minutes.",
    "Add your contact information and a few details for your first draft.",
    "Review your resume before opening it in the studio.",
  ];

  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[3px]" aria-hidden="true" />
      <div className="fixed inset-0 flex items-start justify-center overflow-y-auto p-3 sm:items-center sm:p-6">
        <DialogPanel className="my-auto flex w-full max-w-[960px] flex-col text-ink">
          <section className="flex max-h-[calc(100dvh-24px)] min-h-0 flex-col overflow-hidden rounded-uber-lg border border-line bg-surface shadow-uber-lg sm:max-h-[calc(100dvh-48px)]">
            <div className="flex shrink-0 items-start justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-7">
              <div className="min-w-0">
                <DialogTitle className="mt-1 text-[21px] font-semibold tracking-[-0.035em] sm:text-[24px]">
                  {headings[step - 1]}
                </DialogTitle>
                <p className="mt-1 text-[13px] leading-5 text-ink3">{descriptions[step - 1]}</p>
              </div>
              <button
                type="button"
                aria-label="Close resume builder"
                onClick={onClose}
                className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-[22px] leading-none text-ink3 transition hover:bg-sunken"
              >
                ×
              </button>
            </div>

            <form onSubmit={submitResume} className="min-h-0 flex-1 overflow-y-auto">
              <div className="px-4 py-6 sm:px-8 sm:py-8">
                {step === 1 && (
                  <div className="space-y-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        ref={fileInput}
                        type="file"
                        accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,.pdf,.docx,.txt"
                        aria-label="Choose a resume file"
                        className="sr-only"
                        disabled={isImporting}
                        onChange={(event) => void importResumeFile(event)}
                      />
                      {(
                        [
                          ["upload", "Upload my resume", "PDF, DOCX, or text"],
                          ["fresh", "Start fresh", "Quick guided fill"],
                        ] as const
                      ).map(([sourceOption, label, hint]) => (
                        <button
                          key={sourceOption}
                          type="button"
                          disabled={isImporting}
                          aria-pressed={source === sourceOption}
                          onClick={() =>
                            sourceOption === "upload"
                              ? openResumeFilePicker()
                              : selectSource(sourceOption)
                          }
                          className={`min-h-[64px] cursor-pointer rounded-uber-md border px-3 py-2.5 text-left transition-colors ${
                            source === sourceOption
                              ? "border-uber-black bg-uber-black text-uber-white"
                              : "border-line bg-surface text-ink hover:bg-sunken"
                          }`}
                        >
                          <span className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className={`mt-0.5 grid size-4 shrink-0 place-items-center ${
                                source === sourceOption ? "text-uber-white" : "text-ink"
                              }`}
                            >
                              <svg
                                viewBox="0 0 20 20"
                                className="size-4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                {sourceOption === "upload" ? (
                                  <>
                                    <path d="M10 13V3m0 0L6.5 6.5M10 3l3.5 3.5" />
                                    <path d="M4 11v5h12v-5" />
                                  </>
                                ) : (
                                  <path d="m13.5 3.5 3 3L8 15l-4 1 1-4 8.5-8.5ZM12 5l3 3" />
                                )}
                              </svg>
                            </span>
                            <span className="min-w-0">
                              <span className="block text-[13px] font-semibold">{label}</span>
                              <span
                                className={`mt-0.5 block text-[11px] ${
                                  source === sourceOption ? "text-uber-white/75" : "text-ink3"
                                }`}
                              >
                                {hint}
                              </span>
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                    {isImporting && (
                      <p role="status" className="text-[12px] text-ink3">
                        {importStage || "Starting the resume reader"}. This can take a minute.
                      </p>
                    )}

                    {source === "upload" && (
                      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
                        <p className="text-[12px] text-ink3">
                          {uploadedFileName
                            ? `Ready to preview: ${uploadedFileName}`
                            : "Upload a PDF, DOCX, or text file to auto-fill and jump to preview."}
                        </p>
                        <Button
                          variant="outline"
                          type="button"
                          disabled={isImporting}
                          onClick={() => fileInput.current?.click()}
                        >
                          {isImporting ? "Importing…" : "Choose file"}
                        </Button>
                      </div>
                    )}

                    {source === "fresh" && (
                      <p className="border-y border-line py-3 text-[12px] text-ink3">
                        Start with a blank resume and add your details in the next step.
                      </p>
                    )}

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[12px] font-medium text-ink3">
                          Target job title
                          <select
                            value={professionChoice}
                            onChange={(event) => chooseProfession(event.target.value)}
                            className={FIELD_CLASS}
                          >
                            <option value="">Select a profession</option>
                            {PROFESSION_PRESETS.map((preset) => (
                              <option key={preset.id} value={preset.id}>
                                {preset.label}
                              </option>
                            ))}
                            <option value="other">Other (enter your own)</option>
                          </select>
                        </label>
                        {professionChoice === "other" && (
                          <Field
                            label="Custom target job title"
                            value={details.role}
                            onChange={(value) => update("role", value)}
                            placeholder="e.g. Data Analyst Intern"
                          />
                        )}
                      </div>
                      <Field
                        label="Preferred location"
                        value={details.location}
                        onChange={(value) => update("location", value)}
                        placeholder="City, state, or Remote"
                      />
                    </div>
                    <div>
                      <p className="text-[12px] font-medium text-ink">Experience level</p>
                      <div className="mt-1.5 flex flex-wrap gap-2">
                        {(["Fresher / Intern", "1 year", "2–4 years", "5+ years"] as const).map(
                          (level) => (
                            <button
                              key={level}
                              type="button"
                              aria-pressed={experienceLevel === level}
                              onClick={() => setExperienceLevel(level)}
                              className={`min-h-8 cursor-pointer rounded-uber-sm border px-3 text-[12px] font-medium transition-colors ${
                                experienceLevel === level
                                  ? "border-uber-black bg-uber-black text-uber-white"
                                  : "border-line bg-surface text-ink hover:bg-sunken"
                              }`}
                            >
                              {level}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                    <Button
                      variant="primary"
                      type="button"
                      disabled={isImporting}
                      className="w-full"
                      onClick={continueToDetails}
                    >
                      {importedCsv ? "Continue to preview" : "Continue to details"}{" "}
                      <span aria-hidden="true">→</span>
                    </Button>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Full name"
                        value={details.name}
                        onChange={(value) => update("name", value)}
                        placeholder="e.g. Alex Morgan"
                      />
                      <Field
                        label="Email"
                        type="email"
                        value={details.email}
                        onChange={(value) => update("email", value)}
                        placeholder="name@example.com"
                      />
                      <Field
                        label="Phone"
                        type="tel"
                        value={details.phone}
                        onChange={(value) => update("phone", value)}
                        placeholder="+1 (555) 123-4567"
                      />
                      <Field
                        label="LinkedIn"
                        value={details.linkedin}
                        onChange={(value) => update("linkedin", value)}
                        placeholder="linkedin.com/in/you"
                      />
                    </div>
                    <Field
                      label="Professional summary"
                      value={details.summary}
                      onChange={(value) => update("summary", value)}
                      placeholder="2–3 lines about your role, strengths, and impact"
                      multiline
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Most recent title"
                        value={details.experienceTitle}
                        onChange={(value) => update("experienceTitle", value)}
                        placeholder="e.g. Product Designer"
                      />
                      <Field
                        label="Company"
                        value={details.company}
                        onChange={(value) => update("company", value)}
                        placeholder="e.g. Acme Inc."
                      />
                      <Field
                        label="Dates"
                        value={details.dates}
                        onChange={(value) => update("dates", value)}
                        placeholder="e.g. Jan 2022 – Present"
                      />
                      <Field
                        label="Skills"
                        value={details.skills}
                        onChange={(value) => update("skills", value)}
                        placeholder="e.g. SQL, Tableau, stakeholder reporting"
                      />
                    </div>
                    <Field
                      label="One or two accomplishments"
                      value={details.highlights}
                      onChange={(value) => update("highlights", value)}
                      placeholder="e.g. Reduced reporting time 30% by automating weekly dashboards"
                      multiline
                    />
                    <Button
                      variant="primary"
                      type="button"
                      className="w-full"
                      onClick={() => {
                        clearError();
                        setStep(3);
                      }}
                    >
                      Continue to preview <span aria-hidden="true">→</span>
                    </Button>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <p className="text-[13px] leading-5 text-ink3">
                      Review what you’ve added. Your draft will be saved in this browser, and you
                      can keep editing it in the studio.
                    </p>
                    <div className="rounded-uber-md border border-line bg-sunken p-5 sm:p-6">
                      <p className="text-[20px] font-semibold tracking-[-0.03em]">
                        {details.name.trim() || "Your name"}
                      </p>
                      <p className="mt-1 text-[13px] text-ink3">
                        {details.role.trim() || details.experienceTitle.trim() || "Target role"}
                        {details.location.trim() ? ` · ${details.location.trim()}` : ""}
                      </p>
                      <p className="mt-1 text-[11px] text-ink3">{experienceLevel}</p>
                      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink3">
                        {[details.email, details.phone, details.linkedin]
                          .filter((value) => value.trim())
                          .map((value) => (
                            <span key={value}>{value.trim()}</span>
                          ))}
                      </div>
                      {details.summary.trim() && (
                        <div className="mt-5 border-t border-line pt-4">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink3">
                            Profile
                          </p>
                          <p className="mt-1.5 whitespace-pre-wrap text-[12px] leading-5 text-ink3">
                            {details.summary.trim()}
                          </p>
                        </div>
                      )}
                      {(details.experienceTitle || details.company || details.highlights) && (
                        <div className="mt-5 border-t border-line pt-4">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink3">
                            Experience
                          </p>
                          <p className="mt-1.5 text-[12px] font-semibold">
                            {details.experienceTitle.trim() || "Role"}
                            {details.company.trim() ? ` · ${details.company.trim()}` : ""}
                          </p>
                          {details.dates.trim() && (
                            <p className="mt-0.5 text-[11px] text-ink3">{details.dates.trim()}</p>
                          )}
                          {details.highlights.trim() && (
                            <p className="mt-1.5 whitespace-pre-wrap text-[12px] leading-5 text-ink3">
                              {details.highlights.trim()}
                            </p>
                          )}
                        </div>
                      )}
                      {details.skills.trim() && (
                        <div className="mt-5 border-t border-line pt-4">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink3">
                            Skills
                          </p>
                          <p className="mt-1.5 text-[12px] text-ink3">{details.skills.trim()}</p>
                        </div>
                      )}
                    </div>
                    {importedResume && (
                      <p className="text-[11px] text-ink3">
                        Imported {importedResume.jobs.length} experience{" "}
                        {importedResume.jobs.length === 1 ? "entry" : "entries"} and{" "}
                        {importedResume.skills.length} skills from {uploadedFileName}.
                      </p>
                    )}
                    <Button variant="primary" type="submit" className="w-full">
                      Build my resume <span aria-hidden="true">→</span>
                    </Button>
                  </div>
                )}
              </div>
            </form>
            {error && (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 sm:px-7">
                <p role="alert" className="text-[12px] font-medium text-uber-negative">
                  {error}
                </p>
              </div>
            )}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-7">
              <button
                type="button"
                onClick={() => {
                  clearError();
                  setStep((current) => {
                    if (current === 3 && importedCsv) return 1;
                    return Math.max(1, current - 1);
                  });
                }}
                disabled={step === 1}
                className="min-h-10 cursor-pointer rounded-uber-sm border border-line bg-surface px-4 text-[13px] font-medium text-ink3 transition-colors hover:bg-sunken disabled:cursor-not-allowed disabled:text-ink-disabled"
              >
                Back
              </button>
              <button
                type="button"
                onClick={saveAndOpenInStudio}
                className="cursor-pointer text-right text-[11px] text-ink3 underline-offset-2 hover:text-ink hover:underline sm:text-[12px]"
              >
                Switch to full Resume Studio anytime
              </button>
            </div>
          </section>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
