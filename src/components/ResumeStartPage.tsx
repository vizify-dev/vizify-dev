"use client";

import { Dialog, DialogPanel, DialogTitle } from "@headlessui/react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  ClipboardList,
  Code2,
  LayoutTemplate,
  Megaphone,
  Palette,
  Sparkles,
  Upload,
  CircleHelp,
} from "lucide-react";
import TruMascot from "@/components/TruMascot";
import { VizifyTopBar } from "@/components/VizifyTopBar";
import { useUser } from "@/app/hooks/useUser";
import { saveProject } from "@/lib/cloud";
import { createGuestProject, GUEST_PROJECT_LIMIT, listGuestProjects } from "@/lib/storage";
import { toCsv } from "@/lib/csv-serialize";
import { parseResume } from "@/lib/resume/form";
import { importResumeFile } from "@/lib/resume/import-file";
import {
  saveOriginalResumeDocument,
  saveOriginalResumeDocumentWhenReady,
} from "@/lib/resume/original-pdf-storage";
import { wakeResumeParser } from "@/lib/resume/resume-parser-client";
import { guestProjectLimitSignInHref } from "@/lib/guest-project-limit";

const TARGET_FIELDS = [
  {
    id: "software",
    label: "Software Engineer",
    role: "Software Engineer",
    startHref: "/editor?template=role-software-engineer",
    skills: "TypeScript · React · Node.js · Python · SQL · PostgreSQL",
    icon: Code2,
  },
  {
    id: "data",
    label: "Data / Analyst",
    role: "Data Analyst",
    startHref: "/editor?template=role-data-analyst",
    skills: "SQL · Python · Tableau · Power BI · Excel · PostgreSQL",
    icon: BarChart3,
  },
  {
    id: "product",
    label: "Product",
    role: "Product Manager",
    startHref: "/editor?template=role-product-manager",
    skills: "Product strategy · Roadmapping · Analytics · User research · Jira",
    icon: LayoutTemplate,
  },
  {
    id: "design",
    label: "Design",
    role: "Product Designer",
    startHref: "/editor?template=role-ui-ux-designer",
    skills: "Figma · User research · Prototyping · Design systems · Accessibility",
    icon: Palette,
  },
  {
    id: "marketing",
    label: "Marketing",
    role: "Marketing",
    startHref: "/editor?profession=growth",
    skills: "SEO · Content strategy · Google Analytics · Campaigns · A/B testing",
    icon: Megaphone,
  },
  {
    id: "finance",
    label: "Finance / Ops",
    role: "Finance / Operations",
    startHref: "/editor?template=role-finance-accounting",
    skills: "Excel · Forecasting · Financial modeling · Operations · SQL",
    icon: Calculator,
  },
  {
    id: "other",
    label: "Other",
    role: "",
    startHref: "/editor",
    skills: "Communication · Project management · Research · Problem solving",
    icon: CircleHelp,
  },
] as const;

const BLANK_RESUME_CSV = "section,title,subtitle,date,details\nName,,,,";

type StartMethod = "resume" | "linkedin";

export default function ResumeStartPage() {
  const router = useRouter();
  const { user, loading: userLoading } = useUser();
  const [selectedFieldId, setSelectedFieldId] =
    useState<(typeof TARGET_FIELDS)[number]["id"]>("software");
  const [startMethod, setStartMethod] = useState<StartMethod | null>(null);
  const [pastedText, setPastedText] = useState("");
  const [pasteError, setPasteError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState("");
  const [startError, setStartError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => wakeResumeParser(), []);
  const selectedField = TARGET_FIELDS.find((field) => field.id === selectedFieldId)!;

  async function importResume(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadError("");
    setUploading(true);
    setUploadStage("Preparing upload…");
    try {
      const imported = await importResumeFile(file, { onProgress: setUploadStage });
      const csv = imported.csv;
      const resume = parseResume(csv);
      const project = createGuestProject({
        name: `${resume.profile.name || selectedField.role || "My"} Resume`,
        csv,
        css: "",
        themeId: imported.themeId,
        photo: "",
      });

      if (!project) {
        if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
          router.push(guestProjectLimitSignInHref("/start"));
          return;
        }
        setUploadError(
          "Your draft could not be saved because browser storage is unavailable or full. Free up browser storage and try again.",
        );
        return;
      }

      if (imported.originalDocument) {
        const { sourceFile, previewFile, document } = imported.originalDocument;
        await saveOriginalResumeDocument(
          project.id,
          sourceFile,
          previewFile,
          document,
          sourceFile.name,
          csv,
        );
      } else if (imported.originalPdf) {
        await saveOriginalResumeDocument(
          project.id,
          imported.originalPdf,
          imported.originalPdf,
          null,
          imported.originalPdf.name,
          csv,
        );
      }
      saveOriginalResumeDocumentWhenReady(
        project.id,
        file.name,
        csv,
        imported.originalDocumentReady,
      );

      router.push(`/editor?guest=1&guestProject=${encodeURIComponent(project.id)}`);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "The resume file could not be imported.",
      );
    } finally {
      setUploading(false);
      setUploadStage("");
    }
  }

  function openFilePicker() {
    if (uploading) return;
    setUploadError("");
    fileInput.current?.click();
  }

  async function startFromScratch() {
    setStartError("");
    if (userLoading) return;
    if (user) {
      try {
        const project = await saveProject(
          undefined,
          "resume",
          BLANK_RESUME_CSV,
          "",
          "resume-plain",
          undefined,
          undefined,
          false,
          "Untitled Resume",
        );
        router.push(`/editor/${encodeURIComponent(project.id)}`);
      } catch (error) {
        setStartError(
          error instanceof Error
            ? error.message
            : "Your resume could not be created. Please try again.",
        );
      }
      return;
    }

    const project = createGuestProject({
      name: "Untitled Resume",
      csv: BLANK_RESUME_CSV,
      css: "",
      themeId: "resume-plain",
      photo: "",
    });

    if (!project) {
      const reachedLimit = listGuestProjects().length >= GUEST_PROJECT_LIMIT;
      if (reachedLimit) {
        router.push(guestProjectLimitSignInHref("/start"));
      } else {
        setStartError(
          "Your blank draft could not be saved. Browser storage may be unavailable or full.",
        );
      }
      return;
    }

    router.push(`/editor?guest=1&guestProject=${encodeURIComponent(project.id)}`);
  }

  function savePastedResume(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const resumeText = pastedText.trim();
    if (!resumeText) {
      setPasteError("Paste your resume text before continuing.");
      return;
    }

    const csv = toCsv([
      ["section", "title", "subtitle", "date", "details"],
      ...(selectedField.role ? [["Name", "", selectedField.role, "", ""]] : []),
      ["About Me", "", "", "", resumeText],
    ]);
    const project = createGuestProject({
      name: `${selectedField.role || "My"} Resume`,
      csv,
      css: "",
      themeId: "resume-plain",
      photo: "",
    });

    if (!project) {
      if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
        setStartMethod(null);
        setPastedText("");
        setPasteError("");
        router.push(guestProjectLimitSignInHref("/start"));
        return;
      }
      setPasteError("Your draft could not be saved. Browser storage may be unavailable or full.");
      return;
    }

    setStartMethod(null);
    setPastedText("");
    setPasteError("");
    router.push(`/editor?guest=1&guestProject=${encodeURIComponent(project.id)}`);
  }

  function closePasteDialog() {
    setStartMethod(null);
    setPastedText("");
    setPasteError("");
  }

  function chooseLinkedInPdf() {
    closePasteDialog();
    openFilePicker();
  }

  return (
    <main className="min-h-screen bg-[#F0F6F3] text-[#0B1220]">
      <VizifyTopBar
        activeView="resume"
        onNavigate={(view) => {
          if (view === "home") router.push("/");
          else if (view === "resume") router.push("/start");
          else router.push("/tracker");
        }}
      />

      <section className="relative overflow-hidden px-5 py-12 sm:px-8 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-220px] h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-gradient-to-r from-[#06B6D4]/15 via-[#2563EB]/15 to-[#6366F1]/15 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-[1120px] gap-10 lg:grid-cols-[1fr_0.78fr] lg:items-center">
          <div>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,.pdf,.docx,.txt"
              aria-label="Choose a resume file"
              className="sr-only"
              disabled={uploading}
              onChange={(event) => void importResume(event)}
            />
            <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
              Build my resume
            </p>
            <h1
              className="mt-4 text-[clamp(2.25rem,5vw,4rem)] font-normal leading-[1.02] tracking-[-0.04em] text-[#0B1220]"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              Start with the facts you already have.
            </h1>
            <p className="mt-5 max-w-[620px] text-[16px] leading-7 text-[#526077]">
              Upload a resume, choose a role template, or start fresh. Your draft stays private in
              this browser and every edit remains easy to review.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={uploading}
                onClick={openFilePicker}
                className="viz-btn-sheen inline-flex items-center gap-2 rounded-full bg-[#0B1220] px-6 py-3 text-[14px] font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                Upload my resume
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/editor?panel=design"
                className="inline-flex items-center gap-2 rounded-full border border-[#0B1220]/15 bg-white px-6 py-3 text-[14px] font-semibold text-[#0B1220] hover:border-[#0B1220]/35"
              >
                Browse templates
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <p className="mt-5 text-[12px] font-medium text-[#64748B]">
              No signup required · Private by default · Free to start
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[350px]">
            <div
              aria-hidden="true"
              className="absolute inset-10 rounded-full bg-[#2563EB]/15 blur-3xl"
            />
            <div className="relative rounded-[32px] border border-[#0B1220]/[0.08] bg-white p-7 shadow-[0_30px_70px_-35px_rgba(11,18,32,0.35)]">
              <div className="mx-auto max-w-[230px]">
                <TruMascot className="h-auto w-full" />
              </div>
              <p className="mt-2 text-center text-[13px] font-semibold text-[#526077]">
                Hi, I&apos;m Tru. I&apos;ll help you build a resume from facts you can prove.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24">
        <div className="mx-auto max-w-[1120px]">
          <div className="rounded-2xl border border-[#C5D8D1] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[#0B1220]">
                What field are you targeting?
              </h2>
              <p className="text-[14px] text-[#64748B]">Choose a profession to open its resume</p>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 sm:grid-cols-4">
              {TARGET_FIELDS.map((field) => {
                const Icon = field.icon;
                const selected = field.id === selectedFieldId;
                return (
                  <button
                    key={field.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setSelectedFieldId(field.id);
                      router.push(field.startHref);
                    }}
                    className={`inline-flex min-h-10 min-w-0 items-center gap-2 rounded-xl border px-3 text-left text-[14px] font-medium leading-tight transition-colors ${
                      selected
                        ? "border-[#245B6C] bg-[#245B6C] text-white"
                        : "border-[#D1DDD8] bg-[#F8FAF9] text-[#334155] hover:border-[#245B6C]/50"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {field.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 border-t border-[#E1EAE6] pt-3 text-[14px] leading-6 text-[#526077]">
              <span className="font-semibold text-[#0B1220]">
                Suggested skills for {selectedField.label}:
              </span>{" "}
              {selectedField.skills}
            </p>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <button
              type="button"
              disabled={uploading}
              onClick={openFilePicker}
              className="group min-h-[132px] rounded-2xl border border-[#245B6C] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-20px_rgba(11,18,32,0.4)] disabled:opacity-60"
            >
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#245B6C] text-white">
                <Upload className="h-4 w-4" />
              </span>
              <span className="mt-2 block text-[15px] font-semibold text-[#0B1220]">
                Upload existing resume
              </span>
              <span className="mt-1 block text-[12px] leading-5 text-[#64748B]">
                PDF, DOCX, or TXT. Paste text copied from Word or Docs below.
              </span>
            </button>

            <button
              type="button"
              onClick={startFromScratch}
              className="group min-h-[132px] cursor-pointer rounded-2xl border border-[#245B6C] bg-white p-5 text-left transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-20px_rgba(11,18,32,0.4)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B6C]"
            >
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#0B1220] text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="mt-2 block text-[17px] font-semibold text-[#0B1220]">
                Start from scratch
              </span>
              <span className="mt-1 block text-[14px] leading-5 text-[#64748B]">
                Open a clean page with name and role placeholders. Add everything else yourself.
              </span>
            </button>
          </div>
          {uploading && (
            <p role="status" className="mt-3 text-sm text-[#526077]">
              {uploadStage || "Starting the resume reader"}. This can take a minute.
            </p>
          )}
          {startError && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {startError}
            </p>
          )}

          <p className="mt-5 text-[13px] font-medium text-[#526077]">Other ways to start</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setStartMethod("resume")}
              className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#C5D8D1] bg-white px-3 py-2 text-left transition hover:border-[#245B6C]/60 hover:bg-[#F8FAF9]"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E8F0EC] text-[#245B6C]">
                <ClipboardList className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-[14px] font-semibold text-[#0B1220]">
                  Paste resume text
                </span>
                <span className="mt-0.5 block text-[13px] text-[#64748B]">
                  Copy-paste from Word or Docs
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStartMethod("linkedin")}
              className="flex min-h-[54px] items-center gap-3 rounded-xl border border-[#C5D8D1] bg-white px-3 py-2 text-left transition hover:border-[#245B6C]/60 hover:bg-[#F8FAF9]"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#E8F0EC] text-[#245B6C]">
                <span
                  aria-hidden="true"
                  className="text-[15px] font-extrabold leading-none tracking-[-0.08em] text-[#0A66C2]"
                >
                  in
                </span>
              </span>
              <span>
                <span className="block text-[14px] font-semibold text-[#0B1220]">
                  Import from LinkedIn
                </span>
                <span className="mt-0.5 block text-[13px] text-[#64748B]">
                  Paste your profile text or PDF
                </span>
              </span>
            </button>
          </div>
        </div>
        {uploadError && (
          <p role="alert" className="mx-auto mt-4 max-w-[1120px] text-sm text-red-700">
            {uploadError}
          </p>
        )}
      </section>

      <Dialog open={startMethod !== null} onClose={closePasteDialog} className="relative z-50">
        <div className="fixed inset-0 bg-black/55 backdrop-blur-[3px]" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center overflow-y-auto p-4">
          <DialogPanel className="max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#C5D8D1] bg-white p-6 shadow-2xl sm:p-8">
            <DialogTitle className="text-xl font-semibold tracking-[-0.03em] text-[#0B1220]">
              {startMethod === "linkedin" ? "Import from LinkedIn" : "Paste resume text"}
            </DialogTitle>
            <p className="mt-2 text-sm leading-6 text-[#526077]">
              Paste your {startMethod === "linkedin" ? "profile" : "resume"} text below. We’ll save
              it as an editable draft in this browser.
            </p>
            <form onSubmit={savePastedResume}>
              <label className="mt-4 block text-[13px] font-medium text-[#334155]">
                {startMethod === "linkedin" ? "LinkedIn profile text" : "Resume text"}
                <textarea
                  autoFocus
                  value={pastedText}
                  onChange={(event) => {
                    setPastedText(event.target.value);
                    setPasteError("");
                  }}
                  rows={10}
                  placeholder={
                    startMethod === "linkedin"
                      ? "Paste your LinkedIn About, Experience, Education, and Skills sections here…"
                      : "Paste your resume text here, including experience, education, and skills…"
                  }
                  className="mt-1.5 w-full resize-y rounded-xl border border-[#C5D8D1] bg-white p-3 text-sm leading-6 text-[#0B1220] outline-none focus:border-[#245B6C] focus:ring-2 focus:ring-[#245B6C]/15 sm:min-h-64"
                />
              </label>
              {pasteError && (
                <p role="alert" className="mt-2 text-[13px] text-red-700">
                  {pasteError}
                </p>
              )}
              {startMethod === "linkedin" && (
                <button
                  type="button"
                  onClick={chooseLinkedInPdf}
                  className="mt-3 text-[12px] font-semibold text-[#245B6C] underline underline-offset-2"
                >
                  Or upload a LinkedIn PDF
                </button>
              )}
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closePasteDialog}
                  className="rounded-full border border-[#0B1220]/15 px-4 py-2 text-[13px] font-semibold text-[#334155] hover:bg-[#F8FAF9]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-[#0B1220] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#1E293B]"
                >
                  Continue to editor
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </Dialog>
    </main>
  );
}
