"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, MotionConfig, motion, useScroll, useSpring } from "motion/react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Compass,
  Download,
  FileCheck2,
  GraduationCap,
  Layers,
  LayoutTemplate,
  Lock,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import Logo from "@/components/Logo";
import ResumeStartDialog from "@/components/ResumeStartDialog";
import TruMascot from "@/components/TruMascot";
import { VizifyTopBar, type VizifyView } from "@/components/VizifyTopBar";
import { SHORTLISTED_BLUEPRINTS } from "@/lib/resume/blueprints";
import { parseResume } from "@/lib/resume/form";
import { importResumeFile } from "@/lib/resume/import-file";
import {
  saveOriginalResumeDocument,
  saveOriginalResumeDocumentWhenReady,
} from "@/lib/resume/original-pdf-storage";
import { wakeResumeParser } from "@/lib/resume/resume-parser-client";
import { guestProjectLimitSignInHref } from "@/lib/guest-project-limit";
import { createGuestProject, GUEST_PROJECT_LIMIT, listGuestProjects } from "@/lib/storage";

type StartChoice = "build" | "tailor" | "practice";

interface VizifyHomeProps {
  startChoice: StartChoice | null;
  trackedCount: number;
  templateCount: number;
  starterTab: "resume" | "job";
  onNavigate: (view: VizifyView) => void;
  onOpenStartChooser: () => void;
  onStarterTabChange: (tab: "resume" | "job") => void;
  onStartStudio: (step?: number) => void;
  onPasteJobToStudio: (jobText: string) => void;
  onUploadResume: () => void;
  uploadDisabled: boolean;
}

function scrollToSection(id: string) {
  const element = document.getElementById(id);
  if (element) smoothScrollToElement(element);
}

export default function LaunchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [starterTab, setStarterTab] = useState<"resume" | "job">(() =>
    searchParams.get("tab") === "job" ? "job" : "resume",
  );
  const [resumeStartOpen, setResumeStartOpen] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => wakeResumeParser(), []);
  const openStart = () => setResumeStartOpen(true);
  const openTailorWithJob = (jobText: string) => {
    try {
      window.localStorage.setItem("vizify:tailor:jd", jobText);
      router.push("/tailor");
    } catch {
      setUploadError(
        "Your job description could not be saved in this browser. Check browser storage settings and try again.",
      );
    }
  };
  const openFilePicker = () => {
    if (uploading) return;
    setUploadError("");
    fileInput.current?.click();
  };
  const openStartPage = () => router.push("/start");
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
        name: `${resume.profile.name || "My"} Resume`,
        csv,
        css: "",
        themeId: imported.themeId,
        photo: "",
      });

      if (!project) {
        if (listGuestProjects().length >= GUEST_PROJECT_LIMIT) {
          router.push(guestProjectLimitSignInHref("/"));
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
  const navigate = (view: VizifyView) => {
    if (view === "templates") {
      router.push("/editor?panel=design");
      return;
    }
    if (view === "tracker") {
      router.push("/dashboard");
      return;
    }
    if (view === "home") {
      router.push("/");
      return;
    }
    if (view === "studio") {
      router.push("/editor");
      return;
    }
    if (view === "jobs") {
      router.push("/editor");
      return;
    }
    openStart();
  };

  return (
    <>
      <VizifyTopBar
        variant="landing"
        onNavigate={(view) => {
          if (view === "home") scrollToSection("start");
          else if (view === "board") router.push("/tracker");
          else router.push("/start");
        }}
        onHowItWorks={() => scrollToSection("how")}
        onStartResume={openStartPage}
      />
      <input
        ref={fileInput}
        type="file"
        accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,.pdf,.docx,.txt,.md"
        aria-label="Choose a resume file"
        className="sr-only"
        disabled={uploading}
        onChange={(event) => void importResume(event)}
      />
      {uploadError && (
        <p
          role="alert"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-white px-4 py-3 text-sm text-red-700 shadow-lg"
        >
          {uploadError}
        </p>
      )}
      <VizifyHome
        startChoice={null}
        trackedCount={0}
        templateCount={SHORTLISTED_BLUEPRINTS.length}
        starterTab={starterTab}
        onNavigate={navigate}
        onOpenStartChooser={openStartPage}
        onStarterTabChange={setStarterTab}
        onStartStudio={openStart}
        onPasteJobToStudio={openTailorWithJob}
        onUploadResume={openFilePicker}
        uploadDisabled={uploading}
      />
      {uploading && (
        <p
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-white px-4 py-3 text-sm text-[#334155] shadow-lg"
        >
          {uploadStage || "Starting the resume reader, this can take a minute."} This can take a
          minute.
        </p>
      )}
      <ResumeStartDialog open={resumeStartOpen} onClose={() => setResumeStartOpen(false)} />
    </>
  );
}

type TourKey = "resume" | "tailor" | "diff" | "track";
type ThemeKey = "plain" | "ledger" | "margin";
type RewriteRoleKey = "data" | "dev" | "marketing";

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

let activeScrollFrame: number | null = null;

function smoothScrollToElement(element: HTMLElement, offset = 64) {
  if (activeScrollFrame !== null) {
    window.cancelAnimationFrame(activeScrollFrame);
  }

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const target = Math.max(0, element.getBoundingClientRect().top + window.scrollY - offset);

  if (reduceMotion) {
    window.scrollTo({ top: target, behavior: "auto" });
    return;
  }

  const start = window.scrollY;
  const distance = target - start;
  const duration = Math.min(1100, Math.max(520, Math.abs(distance) * 0.45));
  const startedAt = performance.now();

  const interruptEvents = ["wheel", "touchstart", "keydown"] as const;
  const stop = () => {
    if (activeScrollFrame !== null) {
      window.cancelAnimationFrame(activeScrollFrame);
      activeScrollFrame = null;
    }
    interruptEvents.forEach((eventName) => {
      window.removeEventListener(eventName, stop);
    });
  };

  interruptEvents.forEach((eventName) => {
    window.addEventListener(eventName, stop, { passive: true });
  });

  const tick = (now: number) => {
    const elapsed = Math.min(1, (now - startedAt) / duration);
    const eased =
      elapsed < 0.5
        ? 16 * elapsed * elapsed * elapsed * elapsed * elapsed
        : 1 - Math.pow(-2 * elapsed + 2, 5) / 2;

    window.scrollTo({ top: start + distance * eased, behavior: "auto" });

    if (elapsed < 1) {
      activeScrollFrame = window.requestAnimationFrame(tick);
    } else {
      activeScrollFrame = null;
      interruptEvents.forEach((eventName) => {
        window.removeEventListener(eventName, stop);
      });
    }
  };

  activeScrollFrame = window.requestAnimationFrame(tick);
}

const HERO_ROTATING_LINES = [
  "Build with your own data.",
  "Preview while you edit.",
  "AI Tailor for job postings.",
  "Track applications.",
  "Export a resume you control.",
];

const CTA_ROTATING_LINES = ["Land the job.", "Apply with clarity.", "Stand out honestly."];

const ROLE_MARQUEE = [
  "Software Engineer",
  "Data Analyst",
  "Product Manager",
  "UX Designer",
  "Business Analyst",
  "Marketing Associate",
  "Finance Analyst",
  "Fresh Graduate",
  "Operations Lead",
  "Sales Executive",
  "HR Specialist",
  "Content Strategist",
];

const THEME_PREVIEWS: {
  id: ThemeKey;
  label: string;
  tagline: string;
  desc: string;
}[] = [
  {
    id: "plain",
    label: "Plain",
    tagline: "Minimal · zero distraction",
    desc: "Crisp single-column hierarchy built for strict corporate and campus ATS parsers.",
  },
  {
    id: "ledger",
    label: "Ledger",
    tagline: "Structured · editorial rules",
    desc: "Sharp hairline dividers and balanced section labels tailored for analyst, finance, and ops roles.",
  },
  {
    id: "margin",
    label: "Margin",
    tagline: "Modern · airy split header",
    desc: "Generous left-aligned rhythm with subtle accents for product, design, and tech teams.",
  },
];

const REWRITE_EXAMPLES: Record<
  RewriteRoleKey,
  {
    label: string;
    target: string;
    beforeScore: number;
    afterScore: number;
    before: string;
    after: string;
    matched: string[];
    flagged: string;
    note: string;
  }
> = {
  data: {
    label: "Data Analyst",
    target: "Target: Junior Data Analyst",
    beforeScore: 52,
    afterScore: 91,
    before: "Responsible for making weekly sales reports in spreadsheets for the team.",
    after:
      "Built weekly sales dashboards in SQL and Excel tracking 3 regional stores and reducing manual reporting.",
    matched: ["SQL", "Excel", "Dashboards"],
    flagged: "Tableau · confirm if true",
    note: "Kept only verified tools and the store count already in your draft.",
  },
  dev: {
    label: "Software Engineer",
    target: "Target: Frontend Engineer",
    beforeScore: 48,
    afterScore: 89,
    before: "Worked on fixing bugs and making pages load faster on the website.",
    after:
      "Resolved UI rendering bugs and trimmed bundle assets in React and TypeScript to speed up key page loads.",
    matched: ["React", "TypeScript", "Performance"],
    flagged: "GraphQL · confirm if true",
    note: "Sharpened the action verbs without inventing load-time percentages.",
  },
  marketing: {
    label: "Marketing",
    target: "Target: Growth Marketing Associate",
    beforeScore: 55,
    afterScore: 90,
    before: "Helped run social media posts and email newsletters every month.",
    after:
      "Planned monthly social campaigns and segmented email newsletters aligned with product launch calendars.",
    matched: ["Campaigns", "Email", "Segmentation"],
    flagged: "Google Ads · confirm if true",
    note: "Clarified scope and real keywords with zero fabricated click rates.",
  },
};

const ATS_CHECKS_INITIAL = [
  {
    id: "headings",
    label: "Standard section headings",
    detail: "Summary, Experience, Projects, Education, Skills",
    weight: 22,
    on: true,
  },
  {
    id: "order",
    label: "Clean reading order",
    detail: "Single logical flow that parsers read top-to-bottom",
    weight: 20,
    on: true,
  },
  {
    id: "verbs",
    label: "Action verbs & concrete facts",
    detail: "Replaces vague “Responsible for” filler lines",
    weight: 20,
    on: true,
  },
  {
    id: "keywords",
    label: "Job-matched keywords",
    detail: "Aligned honestly using Truth Lock receipts",
    weight: 22,
    on: true,
  },
  {
    id: "pdf",
    label: "Selectable PDF / TXT export",
    detail: "Real text layer — never flattened into an image",
    weight: 16,
    on: true,
  },
];

const TOUR_TABS: { id: TourKey; num: string; label: string }[] = [
  { id: "resume", num: "01", label: "Import" },
  { id: "tailor", num: "02", label: "Match" },
  { id: "diff", num: "03", label: "Diff" },
  { id: "track", num: "04", label: "Board" },
];

const FAQ_ITEMS = [
  {
    q: "Is Vizify really free to start?",
    a: "You can start editing a resume in your browser without an account. Vizify includes role-based starting points, live editing, customizable themes, and PDF or HTML export.",
  },
  {
    q: "When will I be asked to sign in?",
    a: "Basic local resume editing does not require an account. Sign-in is used for account features such as cloud projects.",
  },
  {
    q: "Why use Vizify instead of Google Docs?",
    a: "Google Docs is a general document editor. Vizify keeps resume content editable as structured CSV, lets you customize the design with themes or CSS, shows a live preview, and exports a PDF or HTML file.",
  },
  {
    q: "Can Vizify tailor my resume to a job posting?",
    a: "The optional AI Tailor compares your resume with a job posting and proposes edits for you to review. It requires sign-in and must be enabled in the deployment.",
  },
  {
    q: "Can I chat with AI about my resume?",
    a: "The optional AI Resume Chat can suggest resume edits for review. AI assistance requires sign-in and must be enabled in the deployment.",
  },
  {
    q: "Does Vizify include a job application tracker?",
    a: "The signed-in Job Tracker lets you keep application statuses and next steps together. Its route and account features must be available in the deployment.",
  },
  {
    q: "Can Vizify guarantee that my resume will pass an ATS?",
    a: "No. Resume checks can flag formatting and content issues, but no resume builder can guarantee how every employer's applicant tracking system will evaluate a resume.",
  },
  {
    q: "Are the table, board, card, ID card, and certificate views available?",
    a: "Those CSV-based views are implemented in Vizify but are off by default. A deployment can enable them with feature flags.",
  },
  {
    q: "Where is my resume stored?",
    a: "Guest resume drafts stay in your browser on this device. If you sign in and use cloud projects, those projects are saved to your account.",
  },
  {
    q: "Does Vizify write fake skills or numbers into my resume?",
    a: "Never. Truth Lock only rewords facts already inside your resume. Missing skills appear strictly as review suggestions and are never added unless you confirm them.",
  },
  {
    q: "What file formats can I import and export?",
    a: "You can import supported PDF, DOCX, TXT, or Markdown resumes. Export your resume as PDF, standalone HTML, or CSV.",
  },
  {
    q: "Does Vizify apply to jobs or send emails automatically?",
    a: "No. Vizify helps you prepare and export a resume. You choose where and when to apply.",
  },
];

const revealUp = {
  hidden: { opacity: 0, y: 20, filter: "blur(4px)" },
  show: (delay = 0) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.65, delay, ease: EASE_EDITORIAL },
  }),
};

export function VizifyHome({
  startChoice: _startChoice,
  trackedCount,
  templateCount,
  starterTab,
  onNavigate,
  onOpenStartChooser,
  onStarterTabChange,
  onStartStudio,
  onPasteJobToStudio,
  onUploadResume,
  uploadDisabled,
}: VizifyHomeProps) {
  void _startChoice;
  const [heroLineIdx, setHeroLineIdx] = useState(0);
  const [eyebrowIdx, setEyebrowIdx] = useState(0);
  const [ctaLineIdx, setCtaLineIdx] = useState(0);

  const [tourTab, setTourTab] = useState<TourKey>("resume");
  const [previewTheme, setPreviewTheme] = useState<ThemeKey>("ledger");
  const [rewriteRole, setRewriteRole] = useState<RewriteRoleKey>("data");
  const [atsChecks, setAtsChecks] = useState(ATS_CHECKS_INITIAL);

  const [jobPaste, setJobPaste] = useState("");
  const [jobError, setJobError] = useState("");
  const [scanModal, setScanModal] = useState<{
    mode: "resume" | "job";
    score: number;
    headline: string;
    lead: string;
    checks: { ok: boolean; text: string }[];
    jobText?: string;
  } | null>(null);

  const [openFaq, setOpenFaq] = useState<number>(0);
  const eyebrowPhrases = [
    "Resume · Tailor · Export · Track",
    "See every word changed before you export",
    "Truth Lock · never writes fake facts",
    "Free · no signup · private in your browser",
  ];

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const heroTimer = window.setInterval(() => {
      setHeroLineIdx((prev) => (prev + 1) % HERO_ROTATING_LINES.length);
    }, 3000);

    const eyebrowTimer = window.setInterval(() => {
      setEyebrowIdx((prev) => (prev + 1) % eyebrowPhrases.length);
    }, 3600);

    const ctaTimer = window.setInterval(() => {
      setCtaLineIdx((prev) => (prev + 1) % CTA_ROTATING_LINES.length);
    }, 3200);

    return () => {
      window.clearInterval(heroTimer);
      window.clearInterval(eyebrowTimer);
      window.clearInterval(ctaTimer);
    };
  }, [eyebrowPhrases.length]);

  const atsScore = atsChecks.reduce((sum, item) => sum + (item.on ? item.weight : 0), 0);

  const toggleAtsCheck = (id: string) => {
    setAtsChecks((prev) => prev.map((c) => (c.id === id ? { ...c, on: !c.on } : c)));
  };

  const handleScanJob = () => {
    const trimmed = jobPaste.trim();
    if (trimmed.length < 25) {
      setJobError("Paste a job posting first (at least 25 characters).");
      return;
    }
    if (trimmed.length > 12_000) {
      setJobError("Keep the job posting to 12,000 characters or fewer.");
      return;
    }
    setJobError("");
    setScanModal({
      mode: "job",
      score: 0,
      headline: "",
      lead: "Your job description is ready. Choose a resume in Tailor to see a real match.",
      checks: [],
      jobText: trimmed,
    });
  };

  const goJourneyStep = (target: VizifyView, studioStep?: number) => {
    if (target === "studio" && studioStep) {
      onStartStudio(studioStep);
      return;
    }
    onNavigate(target);
  };

  const activeRewrite = REWRITE_EXAMPLES[rewriteRole];
  const activeThemeMeta = THEME_PREVIEWS.find((t) => t.id === previewTheme) ?? THEME_PREVIEWS[1];

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip bg-[#F7F8FC] text-[#0B1220]">
        {/* Razor-thin scroll progress hairline */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: smoothProgress }}
          className="fixed left-0 right-0 top-0 z-50 h-[2.5px] origin-left bg-gradient-to-r from-[#06B6D4] via-[#2563EB] to-[#6366F1] pointer-events-none"
        />

        {/* =====================================================================
            1. LUMINOUS HERO + BRING IT WITH YOU STARTER CARD
            ===================================================================== */}
        <section className="viz-hero-mesh relative -mt-[68px] pt-[122px] pb-20 sm:pt-[138px] sm:pb-28 overflow-x-clip">
          <div className="relative mx-auto max-w-[1180px] px-5 sm:px-8">
            <div className="relative">
              <motion.button
                type="button"
                initial={{ opacity: 0, x: -24, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.25, ease: EASE_EDITORIAL }}
                whileHover={{ y: -6, scale: 1.03 }}
                onClick={onOpenStartChooser}
                style={{ "--card-rot": "-4deg" } as React.CSSProperties}
                className="viz-float-card viz-float-shadow hidden min-[1380px]:flex absolute -left-24 top-8 items-center gap-3 rounded-2xl border border-white/90 bg-white/90 px-4 py-3 text-left backdrop-blur-md hover:border-[#2563EB]/40 cursor-pointer"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EFF4FF] text-[#2563EB]">
                  <FileCheck2 className="h-5 w-5" />
                </span>
                <span className="leading-tight">
                  <strong className="block text-[13.5px] font-bold text-[#0B1220] tabular-nums">
                    ATS score 92
                  </strong>
                  <span className="text-[12px] text-[#526077]">Ready to send</span>
                </span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, x: -28, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.38, ease: EASE_EDITORIAL }}
                whileHover={{ y: -6, scale: 1.03 }}
                onClick={onOpenStartChooser}
                style={{ "--card-rot": "-2deg", animationDelay: "1.1s" } as React.CSSProperties}
                className="viz-float-card viz-float-shadow hidden min-[1380px]:flex absolute -left-28 top-[190px] items-center gap-3 rounded-2xl border border-white/90 bg-white/90 px-4 py-3 text-left backdrop-blur-md hover:border-[#2563EB]/40 cursor-pointer"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0B1220] text-[#7DD3FC]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <span className="leading-tight">
                  <strong className="block text-[13.5px] font-bold text-[#0B1220] tabular-nums">
                    83% job match
                  </strong>
                  <span className="text-[12px] text-[#526077]">Truth Lock verified</span>
                </span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, x: -20, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.5, ease: EASE_EDITORIAL }}
                whileHover={{ y: -6, scale: 1.03 }}
                onClick={onOpenStartChooser}
                style={{ "--card-rot": "3deg", animationDelay: "2.2s" } as React.CSSProperties}
                className="viz-float-card viz-float-shadow hidden min-[1380px]:flex absolute -left-20 bottom-1 items-center gap-3 rounded-2xl border border-white/90 bg-white/90 px-4 py-3 text-left backdrop-blur-md hover:border-[#2563EB]/40 cursor-pointer"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ECFEFF] text-[#0891B2]">
                  <LayoutTemplate className="h-5 w-5" />
                </span>
                <span className="leading-tight">
                  <strong className="block text-[13.5px] font-bold text-[#0B1220] tabular-nums">
                    {templateCount} role templates
                  </strong>
                  <span className="text-[12px] text-[#526077]">Plain, Ledger &amp; Margin</span>
                </span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, x: 24, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.3, ease: EASE_EDITORIAL }}
                whileHover={{ y: -6, scale: 1.03 }}
                onClick={onOpenStartChooser}
                style={{ "--card-rot": "4deg", animationDelay: "0.6s" } as React.CSSProperties}
                className="viz-float-card viz-float-shadow hidden min-[1380px]:flex absolute -right-24 top-10 items-center gap-3 rounded-2xl border border-white/90 bg-white/90 px-4 py-3 text-left backdrop-blur-md hover:border-[#2563EB]/40 cursor-pointer"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#0B1220] text-white">
                  <SlidersHorizontal className="h-4 w-4" />
                </span>
                <span className="leading-tight">
                  <strong className="block text-[13.5px] font-bold text-[#0B1220]">
                    Live preview
                  </strong>
                  <span className="text-[12px] text-[#526077]">Edit sections directly</span>
                </span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, x: 28, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.42, ease: EASE_EDITORIAL }}
                whileHover={{ y: -6, scale: 1.03 }}
                onClick={onOpenStartChooser}
                style={{ "--card-rot": "-2.5deg", animationDelay: "1.8s" } as React.CSSProperties}
                className="viz-float-card viz-float-shadow hidden min-[1380px]:flex absolute -right-28 top-[190px] items-center gap-3 rounded-2xl border border-white/90 bg-white/90 px-4 py-3 text-left backdrop-blur-md hover:border-[#2563EB]/40 cursor-pointer"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EEF2FF] text-[#4F46E5]">
                  <Download className="h-4 w-4" />
                </span>
                <span className="leading-tight">
                  <strong className="block text-[13.5px] font-bold text-[#0B1220]">
                    PDF, HTML &amp; TXT
                  </strong>
                  <span className="text-[12px] text-[#526077]">Clean one-click export</span>
                </span>
              </motion.button>

              <motion.button
                type="button"
                initial={{ opacity: 0, x: 20, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{ duration: 0.7, delay: 0.54, ease: EASE_EDITORIAL }}
                whileHover={{ y: -6, scale: 1.03 }}
                onClick={onOpenStartChooser}
                style={{ "--card-rot": "3deg", animationDelay: "2.6s" } as React.CSSProperties}
                className="viz-float-card viz-float-shadow hidden min-[1380px]:flex absolute -right-20 bottom-1 items-center gap-3 rounded-2xl border border-white/90 bg-white/90 px-4 py-3 text-left backdrop-blur-md hover:border-[#2563EB]/40 cursor-pointer"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ECFDF5] text-[#059669]">
                  <Send className="h-4 w-4" />
                </span>
                <span className="leading-tight">
                  <strong className="block text-[13.5px] font-bold text-[#0B1220]">
                    Day-7 follow-up
                  </strong>
                  <span className="text-[12px] text-[#526077]">Saved → Applied tracker</span>
                </span>
              </motion.button>

              {/* Center Editorial Stack */}
              <div className="mx-auto max-w-[740px] text-center">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                  className="inline-flex items-center gap-2 rounded-full border border-[#0B1220]/10 bg-white/90 px-4 py-1.5 text-[13px] font-semibold text-[#0B1220] shadow-xs backdrop-blur-sm"
                >
                  <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#2563EB] opacity-55" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-[#2563EB]" />
                  </span>
                  <span className="relative inline-flex h-[1.3em] items-center overflow-hidden">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.span
                        key={eyebrowPhrases[eyebrowIdx]}
                        initial={{ opacity: 0, y: 12, filter: "blur(3px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                        exit={{ opacity: 0, y: -12, filter: "blur(3px)" }}
                        transition={{ duration: 0.42, ease: EASE_EDITORIAL }}
                        className="whitespace-nowrap"
                      >
                        {eyebrowPhrases[eyebrowIdx]}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.08, ease: EASE_EDITORIAL }}
                  className="mt-6 text-[clamp(2rem,9vw,2.65rem)] font-normal leading-[1.08] tracking-[-0.032em] text-[#0B1220] text-balance sm:text-[clamp(2.5rem,4.5vw,3.75rem)]"
                  style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                >
                  <span className="block">Build your resume.</span>
                  <span className="relative mt-0.5 block min-h-[1em] overflow-visible py-1 -my-1">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.em
                        key={HERO_ROTATING_LINES[heroLineIdx]}
                        initial={{ opacity: 0, y: "52%", filter: "blur(7px)" }}
                        animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
                        exit={{ opacity: 0, y: "-52%", filter: "blur(7px)" }}
                        transition={{ duration: 0.58, ease: EASE_EDITORIAL }}
                        className="viz-brand-text-gradient inline-block max-w-full pr-1.5 text-[0.72em] font-normal italic leading-[1.12] sm:text-[0.78em]"
                      >
                        {HERO_ROTATING_LINES[heroLineIdx]}
                      </motion.em>
                    </AnimatePresence>
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.18, ease: EASE_EDITORIAL }}
                  className="mx-auto mt-3.5 max-w-[520px] text-[15px] leading-[1.6] text-[#475569] sm:text-base"
                >
                  Build and tailor your resume in your browser. Start with a template or your own
                  resume, preview edits live, and export a PDF or HTML file. Sign in to save
                  versions and track applications.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.28, ease: EASE_EDITORIAL }}
                  className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3"
                >
                  <motion.button
                    type="button"
                    whileHover={{ y: -2, scale: 1.015 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={onOpenStartChooser}
                    className="viz-btn-sheen group w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0B1220] px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-14px_rgba(11,18,32,0.55)] hover:bg-[#1E293B] transition-colors cursor-pointer"
                  >
                    <span>Start here</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => scrollToSection("how")}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-[#0B1220]/15 bg-white/95 px-7 py-3.5 text-[15px] font-semibold text-[#0B1220] hover:border-[#0B1220]/35 hover:bg-white transition-colors cursor-pointer"
                  >
                    <span>See how it works</span>
                  </motion.button>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.36 }}
                  className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-medium text-[#475569]"
                >
                  {["Free to start", "No signup needed", "Never writes fake facts"].map((item) => (
                    <span key={item} className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5 stroke-[2.5] text-[#2563EB]" />
                      <span>{item}</span>
                    </span>
                  ))}
                </motion.div>
              </div>
            </div>

            {/* Mobile / Tablet compact quick-card row */}
            <div className="mt-9 grid grid-cols-2 sm:grid-cols-3 gap-2.5 lg:hidden">
              {[
                {
                  label: "Build Resume",
                  sub: "Import or start fresh",
                  target: "studio" as VizifyView,
                  step: 1,
                },
                {
                  label: "Tailor to a Job",
                  sub: "Truth Lock rewrites",
                  target: "studio" as VizifyView,
                  step: 3,
                },
                {
                  label: `${templateCount} Templates`,
                  sub: "Role-ready layouts",
                  target: "templates" as VizifyView,
                },
                {
                  label: "Live Preview",
                  sub: "Edit sections directly",
                  target: "studio" as VizifyView,
                  step: 4,
                },
                {
                  label: "ATS & Export",
                  sub: "PDF, HTML & TXT",
                  target: "studio" as VizifyView,
                  step: 5,
                },
                { label: "Job Tracker", sub: "Saved → Applied", target: "tracker" as VizifyView },
              ].map((item, idx) => (
                <motion.button
                  key={item.label}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.25 + idx * 0.05, ease: EASE_EDITORIAL }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => goJourneyStep(item.target, item.step)}
                  className="rounded-xl border border-[#0B1220]/10 bg-white/95 px-3.5 py-2.5 text-left shadow-xs cursor-pointer"
                >
                  <strong className="block text-[13px] font-bold text-[#0B1220]">
                    {item.label}
                  </strong>
                  <span className="text-[11.5px] text-[#526077]">{item.sub}</span>
                </motion.button>
              ))}
            </div>

            {/* Main starter component: Bring it with you */}
            <motion.div
              id="start"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.15 }}
              variants={revealUp}
              custom={0.05}
              className="relative z-10 mx-auto mt-12 sm:mt-14 max-w-[760px] scroll-mt-24"
            >
              <div className="text-center">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                  Already have a resume or a job?
                </p>
                <h2
                  className="mt-2 text-[clamp(1.75rem,3.4vw,2.45rem)] font-medium leading-[1.1] tracking-[-0.025em] text-[#0B1220]"
                  style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                >
                  Bring it with you.
                </h2>
                <p className="mt-2 text-[15px] text-[#526077]">
                  Drop your resume or paste a job posting for an instant preview before opening
                  Studio.
                </p>
              </div>

              <div className="relative mt-6">
                <div className="relative rounded-[34px] border-[6px] border-[#0B1220] bg-white p-4 shadow-[0_20px_50px_-28px_rgba(11,18,32,0.4)] sm:p-8">
                  <div>
                    <div className="flex min-h-[72px] items-center gap-3 rounded-2xl bg-[#F3F5F9] px-4 py-2.5 sm:px-5">
                      <TruMascot className="h-12 w-11 shrink-0" />
                      <p className="text-[13.5px] leading-relaxed text-[#334155]">
                        {starterTab === "resume"
                          ? "Drop your resume and I’ll fill in what’s already there — you only fix what needs a quick look."
                          : "Paste a job posting and I’ll help tailor your resume to the role."}
                      </p>
                    </div>
                    <div
                      role="tablist"
                      aria-label="Ways to start"
                      className="relative mt-3 grid grid-cols-2 border-b border-[#DCE2EC]"
                    >
                      {(["resume", "job"] as const).map((tab) => {
                        const active = starterTab === tab;
                        return (
                          <button
                            key={tab}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => onStarterTabChange(tab)}
                            className={`relative z-10 px-3 py-3 text-left text-[14px] font-semibold transition-colors cursor-pointer ${
                              active ? "text-[#0B1220]" : "text-[#526077] hover:text-[#0B1220]"
                            }`}
                          >
                            {active ? (
                              <motion.span
                                layoutId="starterTabPill"
                                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                                className="absolute inset-x-0 bottom-0 h-0.5 bg-[#2563EB]"
                              />
                            ) : null}
                            {tab === "resume" ? "I have a resume" : "Paste job posting"}
                          </button>
                        );
                      })}
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      {starterTab === "resume" ? (
                        <motion.div
                          key="starter-resume"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                          className="mt-5"
                        >
                          <motion.button
                            type="button"
                            disabled={uploadDisabled}
                            whileHover={{ scale: 1.008 }}
                            whileTap={{ scale: 0.992 }}
                            onClick={onUploadResume}
                            className="group w-full rounded-2xl border border-dashed border-[#C9C5BB] bg-[#F7F6F2] px-5 py-8 text-center transition-colors hover:border-[#2563EB] hover:bg-[#F8FAFF] cursor-pointer"
                          >
                            <span className="mx-auto grid h-9 w-9 place-items-center text-[#0B1220] transition-transform duration-300 group-hover:-translate-y-1">
                              <Upload className="h-5 w-5" />
                            </span>
                            <strong className="mt-3 block text-[15.5px] font-bold text-[#0B1220]">
                              Choose a PDF, DOCX, TXT, or MD file
                            </strong>
                            <span className="mt-1 block text-[13px] text-[#526077]">
                              Fills in your sections automatically so you can check and go
                            </span>
                          </motion.button>
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[13.5px]">
                            <button
                              type="button"
                              onClick={onOpenStartChooser}
                              className="font-semibold text-[#0B1220] underline underline-offset-4 hover:text-[#2563EB] cursor-pointer"
                            >
                              Or start from scratch
                            </button>
                            <span className="text-[#526077]">No account needed</span>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="starter-job"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
                          className="mt-5"
                        >
                          <label
                            htmlFor="home-job-paste"
                            className="block text-[13.5px] font-bold text-[#0B1220]"
                          >
                            Paste job posting
                          </label>
                          <textarea
                            id="home-job-paste"
                            rows={5}
                            value={jobPaste}
                            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => {
                              setJobPaste(e.target.value);
                              if (jobError) setJobError("");
                            }}
                            placeholder="Paste the role, company, duties, and required skills here..."
                            className="mt-2 w-full rounded-xl border border-[#CBD5E1] bg-white p-3.5 text-[14.5px] text-[#0B1220] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none transition-colors"
                          />
                          {jobError ? (
                            <p className="mt-2 text-[13px] font-semibold text-[#DC2626]">
                              {jobError}
                            </p>
                          ) : null}
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={handleScanJob}
                              className="viz-btn-sheen rounded-full bg-[#0B1220] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
                            >
                              Prepare job match
                            </button>
                            <span className="text-[13px] text-[#526077]">
                              No demo score. Compare it with your resume in Tailor.
                            </span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* =====================================================================
            2. ARCHITECTURAL MIDNIGHT NUMBERS STRIP
            ===================================================================== */}
        <div className="border-y border-white/10 bg-[#0B1220] text-[#CBD5E1]">
          <div className="mx-auto grid max-w-[1180px] grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-white/10">
            {[
              { num: "60 sec", label: "to import and review your resume" },
              { num: "3", label: "single-column resume styles" },
              { num: "9 checks", label: "for ATS format readiness" },
              { num: "0", label: "fabricated facts allowed" },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_EDITORIAL }}
                className="flex flex-col gap-1 px-6 py-7 sm:px-8"
              >
                <strong
                  className="text-[30px] font-medium leading-none tracking-[-0.03em] text-[#7DD3FC] tabular-nums"
                  style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                >
                  {stat.num}
                </strong>
                <span className="text-[13.5px] leading-snug text-[#CBD5E1]/90">{stat.label}</span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* =====================================================================
            3. QUIET ROLE MARQUEE RIBBON
            ===================================================================== */}
        <div className="border-b border-[#0B1220]/[0.07] bg-white py-5 overflow-hidden">
          <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
            <div className="viz-marquee-wrap overflow-hidden">
              <div className="viz-marquee-track items-center gap-10">
                {[...ROLE_MARQUEE, ...ROLE_MARQUEE].map((role, idx) => (
                  <button
                    key={`${role}-${idx}`}
                    type="button"
                    onClick={() => onNavigate("templates")}
                    className="inline-flex shrink-0 items-center gap-2.5 text-[14px] font-medium text-[#526077] hover:text-[#2563EB] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]/45" />
                    <span>{role}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* =====================================================================
            4. PROBLEM VS SOLUTION (Quiet contrast editorial comparison)
            ===================================================================== */}
        <section className="py-24 sm:py-28">
          <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
              variants={revealUp}
              className="mx-auto max-w-[700px] text-center"
            >
              <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                Why switch
              </p>
              <h2
                className="mt-3 text-[clamp(2rem,4vw,3.1rem)] font-normal leading-[1.08] tracking-[-0.028em] text-[#0B1220] text-balance"
                style={{ fontFamily: '"Fraunces", Georgia, serif' }}
              >
                Tired of applying and hearing nothing?
                <span className="block italic text-[#64748B]">Make every resume fit the role.</span>
              </h2>
              <p className="mt-4 text-[16.5px] leading-[1.6] text-[#526077]">
                Generic resumes get filtered out fast. Vizify helps you tailor honestly, export
                cleanly, and keep every application organized in one calm place.
              </p>
            </motion.div>

            <div className="mt-14 grid gap-5 md:grid-cols-2">
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                className="rounded-[24px] border border-[#0B1220]/[0.08] bg-white p-8 sm:p-9 viz-card-shadow"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#94A3B8]">
                  Before
                </p>
                <h3
                  className="mt-1.5 text-[25px] font-medium text-[#0B1220]"
                  style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                >
                  Doing it alone
                </h3>
                <ul className="mt-6 space-y-4 text-[15px] leading-[1.5] text-[#526077]">
                  {[
                    "Send the same resume everywhere and hope the ATS reads it.",
                    "Rewrite bullets from scratch every time you spot a new job.",
                    "Fight broken spacing and fonts when exporting to PDF.",
                    "Lose track of which resume version you sent where.",
                    "Forget to follow up once a week has passed.",
                  ].map((line, idx) => (
                    <motion.li
                      key={line}
                      initial={{ opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.4, delay: 0.08 + idx * 0.05, ease: EASE_EDITORIAL }}
                      className="flex items-start gap-3"
                    >
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]/80" />
                      <span>{line}</span>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: 16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: 0.08, ease: EASE_EDITORIAL }}
                className="relative overflow-hidden rounded-[24px] bg-[#0B1220] p-8 sm:p-9 text-[#CBD5E1] shadow-2xl"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#2563EB]/25 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-20 -bottom-24 h-56 w-56 rounded-full bg-[#06B6D4]/15 blur-3xl"
                />
                <p className="relative text-[11px] font-bold uppercase tracking-[0.14em] text-[#7DD3FC]">
                  After
                </p>
                <h3
                  className="relative mt-1.5 text-[25px] font-medium text-white"
                  style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                >
                  With Vizify
                </h3>
                <ul className="relative mt-6 space-y-4 text-[15px] leading-[1.5]">
                  {[
                    {
                      bold: "Start in seconds.",
                      rest: `Import your old resume or pick from ${templateCount} clean templates.`,
                    },
                    {
                      bold: "Tailored to each role.",
                      rest: "Truth Lock rewrites only facts already in your resume.",
                    },
                    {
                      bold: "Instant ATS readability check.",
                      rest: "Fix weak verbs and missing structure before sending.",
                    },
                    {
                      bold: "Crisp exports anytime.",
                      rest: "Download PDF, standalone HTML, or plain TXT for free.",
                    },
                    {
                      bold: "Every application tracked.",
                      rest: "A calm follow-up draft is ready on day 7.",
                    },
                  ].map((item, idx) => (
                    <motion.li
                      key={item.bold}
                      initial={{ opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.4, delay: 0.12 + idx * 0.05, ease: EASE_EDITORIAL }}
                      className="flex items-start gap-3"
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#7DD3FC]" />
                      <span>
                        <strong className="font-semibold text-white">{item.bold}</strong>{" "}
                        {item.rest}
                      </span>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            5. INTERACTIVE TEMPLATE THEME SHOWCASE (Plain / Ledger / Margin)
            ===================================================================== */}
        <section id="themes" className="border-y border-[#0B1220]/[0.07] bg-white py-24 sm:py-28">
          <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <motion.div
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.25 }}
                variants={revealUp}
                className="min-w-0"
              >
                <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                  Templates &amp; design
                </p>
                <h2
                  className="mt-3 text-[clamp(2rem,3.8vw,2.9rem)] font-normal leading-[1.08] tracking-[-0.028em] text-[#0B1220]"
                  style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                >
                  Three clean styles.{" "}
                  <em className="italic text-[#2563EB]">
                    Keep your resume clear and ATS-friendly.
                  </em>
                </h2>
                <p className="mt-3.5 text-[16px] leading-[1.6] text-[#526077]">
                  Switch visual hierarchy in one click without breaking reading order or altering a
                  single fact.
                </p>

                <div className="mt-7 space-y-2.5">
                  {THEME_PREVIEWS.map((theme) => {
                    const active = previewTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => setPreviewTheme(theme.id)}
                        className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                          active
                            ? "border-[#0B1220] bg-[#0B1220] text-white shadow-lg"
                            : "border-[#0B1220]/10 bg-[#F7F8FC] text-[#0B1220] hover:border-[#2563EB]/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <strong
                            className="text-[18px] font-medium"
                            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                          >
                            {theme.label}
                          </strong>
                          <span
                            className={`text-[11.5px] font-semibold ${
                              active ? "text-[#7DD3FC]" : "text-[#64748B]"
                            }`}
                          >
                            {theme.tagline}
                          </span>
                        </div>
                        <p
                          className={`mt-1 text-[13.5px] leading-relaxed ${
                            active ? "text-[#CBD5E1]" : "text-[#526077]"
                          }`}
                        >
                          {theme.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => onStartStudio(1)}
                  className="viz-btn-sheen mt-7 inline-flex items-center gap-2 rounded-full bg-[#0B1220] px-6 py-3 text-[14px] font-semibold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
                >
                  <span>Build with my facts</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </motion.div>

              {/* Live Morphing Resume Sheet Mockup */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
                className="relative min-w-0"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-tr from-[#06B6D4]/15 via-[#2563EB]/10 to-[#6366F1]/18 blur-2xl"
                />
                <div className="relative rounded-[26px] border border-[#0B1220]/[0.09] bg-[#F7F8FC] p-5 sm:p-8 viz-card-shadow">
                  <div className="mb-4 flex items-center justify-between text-[12px] font-semibold text-[#64748B]">
                    <span>Live preview · {activeThemeMeta.label} theme</span>
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
                      ATS-friendly
                    </span>
                  </div>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={previewTheme}
                      initial={{ opacity: 0, y: 12, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.985 }}
                      transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
                      className="rounded-xl border border-[#0B1220]/10 bg-white p-6 sm:p-8 shadow-md min-h-[340px]"
                    >
                      {previewTheme === "plain" && (
                        <div>
                          <div className="text-center">
                            <h3 className="text-[20px] font-bold tracking-tight text-[#0B1220]">
                              Rohan Kulkarni
                            </h3>
                            <p className="mt-0.5 text-[12px] text-[#526077]">
                              rohan.k@email.com · Pune · +91 98200 00000
                            </p>
                          </div>
                          <div className="mt-5 space-y-4">
                            <div>
                              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B1220] border-b border-[#0B1220]/20 pb-1">
                                Summary
                              </h4>
                              <p className="mt-2 text-[12.5px] leading-relaxed text-[#475569]">
                                Detail-oriented Data Analyst experienced with SQL reporting, Excel
                                models, and dashboard automation for operations teams.
                              </p>
                            </div>
                            <div>
                              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B1220] border-b border-[#0B1220]/20 pb-1">
                                Experience
                              </h4>
                              <div className="mt-2 flex justify-between text-[12.5px] font-semibold text-[#0B1220]">
                                <span>Analyst Intern · FinBridge</span>
                                <span className="text-[#64748B] font-normal">2024 – 2025</span>
                              </div>
                              <ul className="mt-1.5 list-disc pl-4 space-y-1 text-[12px] text-[#475569]">
                                <li>Built weekly sales tracker covering 3 regional stores.</li>
                                <li>Cleaned 12,000+ monthly order rows using SQL queries.</li>
                              </ul>
                            </div>
                            <div>
                              <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#0B1220] border-b border-[#0B1220]/20 pb-1">
                                Skills
                              </h4>
                              <p className="mt-2 text-[12px] text-[#475569]">
                                SQL · Excel · Power BI · Data Cleaning · Python Basics
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      {previewTheme === "ledger" && (
                        <div>
                          <div className="flex items-end justify-between gap-4 border-b-2 border-[#0B1220] pb-3.5">
                            <div>
                              <h3
                                className="text-[23px] font-semibold leading-none text-[#0B1220]"
                                style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                              >
                                Rohan Kulkarni
                              </h3>
                              <p className="mt-1.5 text-[12px] font-medium text-[#2563EB]">
                                Data Analyst · Pune
                              </p>
                            </div>
                            <p className="text-right text-[11px] leading-snug text-[#64748B]">
                              rohan.k@email.com
                              <br />
                              linkedin.com/in/rohan
                            </p>
                          </div>
                          <div className="mt-4 divide-y divide-[#0B1220]/10">
                            <div className="grid grid-cols-[90px_1fr] gap-4 py-3">
                              <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                                Experience
                              </span>
                              <div>
                                <strong className="block text-[12.5px] text-[#0B1220]">
                                  Analyst Intern · FinBridge
                                </strong>
                                <p className="mt-1 text-[12px] leading-relaxed text-[#475569]">
                                  Automated weekly store reporting in SQL &amp; Excel, cutting
                                  manual formatting while improving review clarity.
                                </p>
                              </div>
                            </div>
                            <div className="grid grid-cols-[90px_1fr] gap-4 py-3">
                              <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                                Education
                              </span>
                              <div>
                                <strong className="block text-[12.5px] text-[#0B1220]">
                                  B.Sc. Statistics · Pune University
                                </strong>
                                <span className="text-[11.5px] text-[#64748B]">2022 – 2025</span>
                              </div>
                            </div>
                            <div className="grid grid-cols-[90px_1fr] gap-4 pt-3">
                              <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                                Skills
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {["SQL", "Excel", "Power BI", "Python"].map((s) => (
                                  <span
                                    key={s}
                                    className="rounded bg-[#F2F4FA] px-2 py-0.5 text-[11px] font-semibold text-[#334155]"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {previewTheme === "margin" && (
                        <div className="border-l-4 border-[#2563EB] pl-5">
                          <h3
                            className="text-[24px] font-normal tracking-tight text-[#0B1220]"
                            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                          >
                            Rohan Kulkarni
                          </h3>
                          <p className="mt-0.5 text-[12.5px] text-[#526077]">
                            Data Analyst · rohan.k@email.com · Pune
                          </p>
                          <div className="mt-5 space-y-4">
                            <div>
                              <span className="inline-block rounded-full bg-[#EFF4FF] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#2563EB]">
                                Profile
                              </span>
                              <p className="mt-2 text-[12.5px] leading-relaxed text-[#475569]">
                                Analytical problem solver turning messy spreadsheets into clear
                                weekly dashboards for fast-moving teams.
                              </p>
                            </div>
                            <div>
                              <span className="inline-block rounded-full bg-[#EFF4FF] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#2563EB]">
                                Highlights
                              </span>
                              <ul className="mt-2 space-y-1.5 text-[12px] text-[#334155]">
                                <li className="flex items-start gap-2">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                                  <span>
                                    Built weekly SQL sales dashboard for 3 regional stores.
                                  </span>
                                </li>
                                <li className="flex items-start gap-2">
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                                  <span>Standardized Excel intake sheets for faster review.</span>
                                </li>
                              </ul>
                            </div>
                            <div>
                              <span className="inline-block rounded-full bg-[#EFF4FF] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#2563EB]">
                                Toolkit
                              </span>
                              <p className="mt-2 text-[12px] font-medium text-[#334155]">
                                SQL · Power BI · Excel · Looker Studio · Python
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            6. INTERACTIVE 3-STEP SHOWCASE
            ===================================================================== */}
        <section id="how" className="py-24 sm:py-28">
          <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
              variants={revealUp}
              className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"
            >
              <div className="max-w-[580px]">
                <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                  How it works
                </p>
                <h2
                  className="mt-3 text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.08] tracking-[-0.028em] text-[#0B1220]"
                  style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                >
                  One calm flow. <em className="italic text-[#2563EB]">From import to offer.</em>
                </h2>
              </div>

              <div
                role="tablist"
                aria-label="Product workflow"
                className="inline-flex w-full sm:w-auto overflow-x-auto no-scrollbar rounded-full border border-[#0B1220]/10 bg-white p-1"
              >
                {TOUR_TABS.map((t) => {
                  const selected = tourTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setTourTab(t.id)}
                      className={`relative z-10 inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        selected ? "text-white" : "text-[#526077] hover:text-[#0B1220]"
                      }`}
                    >
                      {selected ? (
                        <motion.span
                          layoutId="tourActiveBg"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute inset-0 -z-10 rounded-full bg-[#0B1220]"
                        />
                      ) : null}
                      <span
                        className={`text-[11px] font-bold tabular-nums ${
                          selected ? "text-[#7DD3FC]" : "text-[#94A3B8]"
                        }`}
                      >
                        {t.num}
                      </span>
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              variants={revealUp}
              custom={0.08}
              className="mt-10 overflow-hidden rounded-[28px] border border-[#0B1220]/[0.09] bg-white p-6 sm:p-10 viz-card-shadow"
            >
              <AnimatePresence mode="wait" initial={false}>
                {tourTab === "resume" && (
                  <motion.div
                    key="tour-resume"
                    initial={{ opacity: 0, y: 14, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -14, filter: "blur(3px)" }}
                    transition={{ duration: 0.34, ease: EASE_EDITORIAL }}
                    className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center"
                  >
                    <div>
                      <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#059669]">
                        Step 01 · Import
                      </span>
                      <h3
                        className="mt-3 text-[clamp(1.7rem,3vw,2.35rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[#0B1220]"
                        style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                      >
                        Import first. Fix only what needs a look.
                      </h3>
                      <p className="mt-3 max-w-[46ch] text-[15.5px] leading-[1.6] text-[#526077]">
                        Upload a PDF, Word file, or LinkedIn text — or start blank one question at a
                        time. Everything auto-saves beside a live preview with zero placeholder
                        filler.
                      </p>
                      <ul className="mt-5 space-y-2.5 text-[14.5px] text-[#334155]">
                        {[
                          "Upload a PDF, Word file, or LinkedIn text.",
                          "Start blank one question at a time.",
                          "Everything auto-saves beside a live preview.",
                        ].map((li) => (
                          <li key={li} className="flex items-start gap-2.5">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                            <span>{li}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-7 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => onStartStudio(1)}
                          className="viz-btn-sheen rounded-full bg-[#0B1220] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
                        >
                          Start building
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate("templates")}
                          className="rounded-full border border-[#0B1220]/15 bg-white px-6 py-2.5 text-[14px] font-semibold text-[#0B1220] hover:border-[#0B1220]/35 cursor-pointer"
                        >
                          Browse templates →
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#0B1220]/[0.08] bg-[#F7F8FC] p-6">
                      <div className="flex items-center justify-between border-b border-[#0B1220]/[0.08] pb-3.5">
                        <div>
                          <div
                            className="text-[18px] font-semibold text-[#0B1220]"
                            style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                          >
                            Meera Nair
                          </div>
                          <div className="text-[12px] text-[#64748B]">Sample</div>
                        </div>
                        <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#059669] tabular-nums">
                          Sample
                        </span>
                      </div>
                      <div className="mt-4 space-y-2.5">
                        <div className="h-2.5 w-2/5 rounded-full bg-[#2563EB]/25" />
                        <div className="h-2 w-full rounded-full bg-[#0B1220]/[0.08]" />
                        <div className="h-2 w-11/12 rounded-full bg-[#0B1220]/[0.08]" />
                        <div className="h-2 w-4/5 rounded-full bg-[#0B1220]/[0.06]" />
                      </div>
                      <div className="mt-5 flex items-center justify-between border-t border-[#0B1220]/[0.08] pt-3.5 text-[11.5px] font-semibold text-[#64748B]">
                        <span>PDF · HTML · TXT</span>
                        <span className="text-[#059669]">Auto-saved locally</span>
                      </div>
                    </div>
                  </motion.div>
                )}

                {tourTab === "tailor" && (
                  <motion.div
                    key="tour-tailor"
                    initial={{ opacity: 0, y: 14, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -14, filter: "blur(3px)" }}
                    transition={{ duration: 0.34, ease: EASE_EDITORIAL }}
                    className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center"
                  >
                    <div>
                      <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#2563EB]">
                        Step 02 · Match
                      </span>
                      <h3
                        className="mt-3 text-[clamp(1.7rem,3vw,2.35rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[#0B1220]"
                        style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                      >
                        One honest match score.
                      </h3>
                      <p className="mt-3 max-w-[46ch] text-[15.5px] leading-[1.6] text-[#526077]">
                        Paste any job description. Vizify recognizes synonyms like PostgreSQL and
                        SQL, shows where the resume is strong behind it, and asks only when a
                        missing skill actually matters.
                      </p>
                      <ul className="mt-5 space-y-2.5 text-[14.5px] text-[#334155]">
                        {[
                          "Recognizes synonyms like PostgreSQL and SQL.",
                          "Shows where the resume is strong behind it.",
                          "Asks only when a missing skill actually matters.",
                        ].map((li) => (
                          <li key={li} className="flex items-start gap-2.5">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
                            <span>{li}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-7 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => onStartStudio(2)}
                          className="viz-btn-sheen rounded-full bg-[#0B1220] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
                        >
                          Paste a job
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3 rounded-2xl border border-[#0B1220]/[0.08] bg-[#F7F8FC] p-6">
                      <div className="flex items-center justify-between text-[12px] font-bold">
                        <span className="inline-flex items-center gap-1.5 text-[#2563EB]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Illustrative match
                        </span>
                        <span className="tabular-nums text-[#0B1220]">3 of 4 requirements</span>
                      </div>
                      <div className="space-y-2 pt-1 text-[13.5px] text-[#0B1220]">
                        <p>
                          Matched: <strong>SQL, Excel, Python</strong>
                        </p>
                        <p>
                          Missing: <strong>Tableau</strong> (never added unless confirmed)
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {tourTab === "diff" && (
                  <motion.div
                    key="tour-diff"
                    initial={{ opacity: 0, y: 14, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -14, filter: "blur(3px)" }}
                    transition={{ duration: 0.34, ease: EASE_EDITORIAL }}
                    className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center"
                  >
                    <div>
                      <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#2563EB]">
                        Step 03 · Diff
                      </span>
                      <h3
                        className="mt-3 text-[clamp(1.7rem,3vw,2.35rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[#0B1220]"
                        style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                      >
                        See every changed word in one box.
                      </h3>
                      <p className="mt-3 max-w-[46ch] text-[15.5px] leading-[1.6] text-[#526077]">
                        Review inline highlights between your draft and tailored wording. Accept all
                        verified edits in one click, check unverified lines first, or leave anything
                        out to never read it back into your PDF.
                      </p>
                      <div className="mt-7">
                        <button
                          type="button"
                          onClick={() => onStartStudio(2)}
                          className="viz-btn-sheen rounded-full bg-[#0B1220] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
                        >
                          Open diff review
                        </button>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-[#0B1220]/[0.08] bg-[#F7F8FC] p-6">
                      <p className="text-[13px] leading-6 text-[#526077] line-through">
                        Responsible for making weekly sales reports in spreadsheets for the team.
                      </p>
                      <p className="mt-3 rounded-xl bg-[#EFF4FF] px-4 py-3 text-[13px] leading-6 text-[#0B1220]">
                        Built weekly sales reports in{" "}
                        <strong className="text-[#2563EB]">SQL</strong> and{" "}
                        <strong className="text-[#2563EB]">Excel</strong>.
                      </p>
                    </div>
                  </motion.div>
                )}

                {tourTab === "track" && (
                  <motion.div
                    key="tour-track"
                    initial={{ opacity: 0, y: 14, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -14, filter: "blur(3px)" }}
                    transition={{ duration: 0.34, ease: EASE_EDITORIAL }}
                    className="grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center"
                  >
                    <div>
                      <span className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#059669]">
                        Step 04 · Board
                      </span>
                      <h3
                        className="mt-3 text-[clamp(1.7rem,3vw,2.35rem)] font-medium leading-[1.12] tracking-[-0.025em] text-[#0B1220]"
                        style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                      >
                        Move every application forward.
                      </h3>
                      <p className="mt-3 max-w-[46ch] text-[15.5px] leading-[1.6] text-[#526077]">
                        Track every saved role across five clear stages — Saved, Applied, Interview,
                        Offer and Rejected — with drag-and-drop, interview round notes, and day-7
                        follow-up reminders.
                      </p>
                      <ul className="mt-5 space-y-2.5 text-[14.5px] text-[#334155]">
                        {[
                          "Track every saved role across five clear stages.",
                          "Add interview round notes and follow-up reminders.",
                          "Move applications forward with drag-and-drop.",
                        ].map((li) => (
                          <li key={li} className="flex items-start gap-2.5">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                            <span>{li}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-7">
                        <button
                          type="button"
                          onClick={() => onNavigate("tracker")}
                          className="viz-btn-sheen rounded-full bg-[#0B1220] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
                        >
                          Open board{trackedCount > 0 ? ` (${trackedCount})` : ""}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5 rounded-2xl border border-[#0B1220]/[0.08] bg-[#F7F8FC] p-5">
                      {[
                        {
                          stage: "Saved",
                          badge: "bg-white text-[#475569] border border-[#0B1220]/10",
                          role: "Data Analyst",
                          company: "Northbeam Labs",
                        },
                        {
                          stage: "Applied",
                          badge: "bg-[#EFF4FF] text-[#2563EB]",
                          role: "Frontend Engineer",
                          company: "Helios Systems",
                        },
                        {
                          stage: "Interview",
                          badge: "bg-[#ECFDF5] text-[#059669]",
                          role: "Product Analyst",
                          company: "Cinder Works",
                        },
                        {
                          stage: "Offer",
                          badge: "bg-[#ECFDF5] text-[#059669]",
                          role: "Junior Developer",
                          company: "Riverbend Tech",
                        },
                      ].map((row) => (
                        <div
                          key={row.stage}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#0B1220]/[0.07] bg-white px-4 py-3.5"
                        >
                          <div>
                            <strong className="block text-[13.5px] font-bold text-[#0B1220]">
                              {row.role}
                            </strong>
                            <span className="text-[12px] text-[#526077]">{row.company}</span>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${row.badge}`}
                          >
                            {row.stage}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* =====================================================================
            7. INTERACTIVE ATS READINESS CHECKLIST (Midnight Architectural Band)
            ===================================================================== */}
        <section className="relative overflow-hidden bg-[#0B1220] py-24 sm:py-28 text-white">
          <div
            aria-hidden="true"
            className="viz-dark-grid pointer-events-none absolute inset-0 opacity-60"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/4 top-0 h-80 w-80 rounded-full bg-[#06B6D4]/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-1/4 bottom-0 h-80 w-80 rounded-full bg-[#6366F1]/20 blur-3xl"
          />

          <div className="relative mx-auto grid max-w-[1140px] gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
              variants={revealUp}
            >
              <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#7DD3FC]">
                ATS readiness
              </p>
              <h2
                className="mt-3 text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.08] tracking-[-0.028em] text-white"
                style={{ fontFamily: '"Fraunces", Georgia, serif' }}
              >
                Built to pass real screening software.
              </h2>
              <p className="mt-4 text-[16px] leading-[1.6] text-[#CBD5E1]/90">
                Toggle the checks on the right to see what recruiters&apos; parsers look for before
                a human ever opens your resume.
              </p>

              {/* Live Animated Score Ring */}
              <div className="mt-8 inline-flex items-center gap-5 rounded-2xl border border-white/12 bg-white/[0.04] p-5 backdrop-blur-sm">
                <div className="relative h-[88px] w-[88px] shrink-0">
                  <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90">
                    <circle
                      cx="44"
                      cy="44"
                      r="38"
                      fill="none"
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth="7"
                    />
                    <motion.circle
                      cx="44"
                      cy="44"
                      r="38"
                      fill="none"
                      stroke="#7DD3FC"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={238.76}
                      animate={{ strokeDashoffset: 238.76 * (1 - atsScore / 100) }}
                      transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                    />
                  </svg>
                  <span className="absolute inset-0 grid place-items-center text-[23px] font-bold text-white tabular-nums">
                    {atsScore}
                  </span>
                </div>
                <div>
                  <strong className="block text-[16px] font-semibold text-white">
                    {atsScore >= 85
                      ? "Ready to send"
                      : atsScore >= 60
                        ? "Getting stronger"
                        : "Needs structure"}
                  </strong>
                  <span className="text-[13px] text-[#94A3B8]">
                    Live sample ATS score out of 100
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
              className="space-y-3"
            >
              {atsChecks.map((check) => (
                <button
                  key={check.id}
                  type="button"
                  onClick={() => toggleAtsCheck(check.id)}
                  className={`flex w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left transition-all cursor-pointer ${
                    check.on
                      ? "border-[#7DD3FC]/35 bg-[#111B2E]/95"
                      : "border-white/10 bg-white/[0.03] opacity-70 hover:opacity-100"
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border transition-colors ${
                        check.on
                          ? "border-[#7DD3FC] bg-[#7DD3FC] text-[#0B1220]"
                          : "border-white/25 bg-transparent text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                    <div>
                      <strong className="block text-[15px] font-semibold text-white">
                        {check.label}
                      </strong>
                      <span className="text-[13px] text-[#94A3B8]">{check.detail}</span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-[12.5px] font-bold tabular-nums ${
                      check.on ? "text-[#7DD3FC]" : "text-[#64748B]"
                    }`}
                  >
                    +{check.weight}
                  </span>
                </button>
              ))}
            </motion.div>
          </div>
        </section>

        {/* =====================================================================
            8. INTERACTIVE TRUTH LOCK REWRITE PLAYGROUND
            ===================================================================== */}
        <section id="truth-lock" className="py-24 sm:py-28">
          <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
              variants={revealUp}
              className="mx-auto max-w-[680px] text-center"
            >
              <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                Truth Lock in action
              </p>
              <h2
                className="mt-3 text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.08] tracking-[-0.028em] text-[#0B1220]"
                style={{ fontFamily: '"Fraunces", Georgia, serif' }}
              >
                Stronger words. <em className="italic text-[#2563EB]">Zero made-up facts.</em>
              </h2>
              <p className="mt-3 text-[16px] text-[#526077]">
                Pick a role below to inspect how Vizify tightens a real bullet without ever
                inventing skills or numbers.
              </p>
            </motion.div>

            <div className="mt-8 flex justify-center">
              <div
                role="tablist"
                aria-label="Sample role rewrites"
                className="inline-flex rounded-full border border-[#0B1220]/10 bg-white p-1 shadow-xs"
              >
                {(["data", "dev", "marketing"] as RewriteRoleKey[]).map((key) => {
                  const active = rewriteRole === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setRewriteRole(key)}
                      className={`relative z-10 rounded-full px-4 sm:px-5 py-2 text-[13.5px] font-semibold transition-colors cursor-pointer ${
                        active ? "text-white" : "text-[#526077] hover:text-[#0B1220]"
                      }`}
                    >
                      {active ? (
                        <motion.span
                          layoutId="rewriteRolePill"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                          className="absolute inset-0 -z-10 rounded-full bg-[#0B1220]"
                        />
                      ) : null}
                      {REWRITE_EXAMPLES[key].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 rounded-[28px] border border-[#0B1220]/[0.09] bg-white p-6 sm:p-9 viz-card-shadow">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={rewriteRole}
                  initial={{ opacity: 0, y: 12, filter: "blur(3px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -12, filter: "blur(3px)" }}
                  transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#0B1220]/[0.08] pb-5">
                    <div>
                      <span className="text-[12px] font-bold text-[#2563EB]">
                        {activeRewrite.target}
                      </span>
                      <p className="mt-0.5 text-[13.5px] text-[#526077]">{activeRewrite.note}</p>
                    </div>
                    <div className="flex items-center gap-3 text-[13.5px] font-bold tabular-nums">
                      <span className="rounded-full bg-[#FEF2F2] px-3 py-1 text-[#B91C1C]">
                        Before {activeRewrite.beforeScore}
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#94A3B8]" />
                      <span className="rounded-full bg-[#ECFDF5] px-3 py-1 text-[#059669]">
                        After {activeRewrite.afterScore}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-5 md:grid-cols-2">
                    <div className="rounded-2xl border border-[#DC2626]/15 bg-[#FEF2F2]/50 p-5 sm:p-6">
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#B91C1C]">
                        Original bullet
                      </span>
                      <p className="mt-3 text-[16px] leading-[1.6] text-[#475569]">
                        “{activeRewrite.before}”
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#059669]/25 bg-[#ECFDF5]/55 p-5 sm:p-6">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#059669]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Truth Lock rewrite
                      </span>
                      <p className="mt-3 text-[16px] font-medium leading-[1.6] text-[#0B1220]">
                        “{activeRewrite.after}”
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {activeRewrite.matched.map((kw) => (
                        <span
                          key={kw}
                          className="rounded-full bg-[#EFF4FF] px-3 py-1 text-[12px] font-semibold text-[#2563EB]"
                        >
                          {kw} ✓
                        </span>
                      ))}
                      <span className="rounded-full bg-[#FEF3C7] px-3 py-1 text-[12px] font-semibold text-[#B45309]">
                        {activeRewrite.flagged}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartStudio(2)}
                      className="text-[13.5px] font-bold text-[#0B1220] hover:text-[#2563EB] transition-colors cursor-pointer"
                    >
                      Try with your own job →
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* =====================================================================
            9. WHO IT IS FOR (3-Card Editorial Bento)
            ===================================================================== */}
        <section className="border-t border-[#0B1220]/[0.07] bg-white py-24 sm:py-28">
          <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
              variants={revealUp}
              className="max-w-[600px]"
            >
              <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                Made for real applicants
              </p>
              <h2
                className="mt-3 text-[clamp(2rem,3.8vw,2.85rem)] font-normal leading-[1.08] tracking-[-0.028em] text-[#0B1220]"
                style={{ fontFamily: '"Fraunces", Georgia, serif' }}
              >
                Wherever you are in your search.
              </h2>
            </motion.div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                {
                  icon: GraduationCap,
                  title: "Freshers & students",
                  desc: "Turn academic projects, internships, and coursework into crisp bullets that read clearly to recruiters and ATS filters.",
                  cta: "Browse fresher templates →",
                  onClick: () => onNavigate("templates"),
                },
                {
                  icon: Compass,
                  title: "Career switchers",
                  desc: "Reframe transferable work toward your new target role honestly — Truth Lock keeps every single claim grounded.",
                  cta: "Tailor to a target role →",
                  onClick: () => onStartStudio(2),
                },
                {
                  icon: Layers,
                  title: "Active applicants",
                  desc: "Stop juggling random PDF copies. Track each tailored application and follow up right on day 7.",
                  cta: "Open Job Tracker →",
                  onClick: () => onNavigate("tracker"),
                },
              ].map((card, idx) => {
                const Icon = card.icon;
                return (
                  <motion.article
                    key={card.title}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, amount: 0.2 }}
                    variants={revealUp}
                    custom={idx * 0.08}
                    whileHover={{ y: -5 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    className="flex flex-col rounded-[24px] border border-[#0B1220]/[0.08] bg-[#F7F8FC] p-7 hover:border-[#2563EB]/35 hover:shadow-md transition-colors"
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#0B1220] text-[#7DD3FC]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3
                      className="mt-5 text-[23px] font-medium text-[#0B1220]"
                      style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                    >
                      {card.title}
                    </h3>
                    <p className="mt-2.5 flex-1 text-[14.5px] leading-[1.6] text-[#526077]">
                      {card.desc}
                    </p>
                    <button
                      type="button"
                      onClick={card.onClick}
                      className="mt-6 self-start text-[13.5px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      {card.cta}
                    </button>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* =====================================================================
            10. HONEST BY DESIGN (4 Minimalist Trust Rules)
            ===================================================================== */}
        <section id="trust" className="border-t border-[#0B1220]/[0.07] py-24 sm:py-28">
          <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
              variants={revealUp}
              className="mx-auto max-w-[580px] text-center"
            >
              <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                Built for trust
              </p>
              <h2
                className="mt-3 text-[clamp(2rem,4vw,3rem)] font-normal leading-[1.08] tracking-[-0.028em] text-[#0B1220]"
                style={{ fontFamily: '"Fraunces", Georgia, serif' }}
              >
                Honest by design.
              </h2>
              <p className="mt-3 text-[16.5px] text-[#526077]">
                Four simple rules shape every screen inside Vizify.
              </p>
            </motion.div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: ShieldCheck,
                  title: "Truth Lock",
                  desc: "Rewrites use only facts already inside your resume. Missing skills require your confirmation.",
                },
                {
                  icon: Send,
                  title: "You press send",
                  desc: "Vizify never auto-applies or emails recruiters. Review the draft and send it yourself.",
                },
                {
                  icon: Lock,
                  title: "Private by default",
                  desc: "Drafts, edits, and your tracker board stay saved locally in this browser.",
                },
                {
                  icon: Download,
                  title: "Free export",
                  desc: "Download crisp PDF, standalone HTML, or plain TXT files anytime with zero lock-in.",
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.article
                    key={item.title}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true, amount: 0.2 }}
                    variants={revealUp}
                    custom={idx * 0.08}
                    whileHover={{ y: -4 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    className="rounded-[22px] border border-[#0B1220]/[0.08] bg-white p-6 viz-card-shadow hover:border-[#2563EB]/30 transition-colors"
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EFF4FF] text-[#2563EB]">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <h3
                      className="mt-5 text-[20px] font-medium text-[#0B1220]"
                      style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                    >
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-[1.6] text-[#526077]">{item.desc}</p>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>

        {/* =====================================================================
            11. EDITORIAL FAQ (Clean hairline-ruled rows)
            ===================================================================== */}
        <section id="faq" className="border-t border-[#0B1220]/[0.07] bg-white py-24 sm:py-28">
          <div className="mx-auto grid max-w-[1140px] gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
              variants={revealUp}
            >
              <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#2563EB]">
                FAQ
              </p>
              <h2
                className="mt-3 text-[clamp(2rem,3.6vw,2.75rem)] font-normal leading-[1.1] tracking-[-0.028em] text-[#0B1220]"
                style={{ fontFamily: '"Fraunces", Georgia, serif' }}
              >
                Questions, answered plainly.
              </h2>
              <p className="mt-3 max-w-[36ch] text-[15.5px] leading-[1.6] text-[#526077]">
                No fine print or surprise paywalls. Everything important right here.
              </p>
            </motion.div>

            <div className="divide-y divide-[#0B1220]/10 border-y border-[#0B1220]/10">
              {FAQ_ITEMS.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? -1 : idx)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-[16px] font-semibold text-[#0B1220] transition-colors hover:text-[#2563EB] cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform duration-300 ${
                          open ? "rotate-180 text-[#2563EB]" : ""
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {open ? (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                          className="overflow-hidden"
                        >
                          <p className="pb-5 pr-8 text-[15px] leading-[1.65] text-[#526077]">
                            {item.a}
                          </p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* =====================================================================
            12. FINAL MIDNIGHT CTA (with rotating editorial line)
            ===================================================================== */}
        <section className="relative overflow-hidden bg-[#0B1220] py-24 sm:py-28 text-center text-white">
          <div
            aria-hidden="true"
            className="viz-orb-pulse pointer-events-none absolute left-1/2 top-0 h-80 w-[640px] rounded-full bg-[#2563EB]/24 blur-3xl"
          />
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.3 }}
            variants={revealUp}
            className="relative mx-auto max-w-[680px] px-5 sm:px-8"
          >
            <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#7DD3FC]">
              Free · No signup · Private in your browser
            </p>
            <h2
              className="mt-4 text-[clamp(2.25rem,4.9vw,3.9rem)] font-normal leading-[1.06] tracking-[-0.032em] text-white"
              style={{ fontFamily: '"Fraunces", Georgia, serif' }}
            >
              <span className="block">Build your resume.</span>
              <span className="relative block min-h-[1.22em] overflow-hidden pb-1">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.em
                    key={CTA_ROTATING_LINES[ctaLineIdx]}
                    initial={{ opacity: 0, y: "50%", filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: "-50%", filter: "blur(6px)" }}
                    transition={{ duration: 0.52, ease: EASE_EDITORIAL }}
                    className="inline-block italic text-[#7DD3FC]"
                  >
                    {CTA_ROTATING_LINES[ctaLineIdx]}
                  </motion.em>
                </AnimatePresence>
              </span>
            </h2>
            <p className="mx-auto mt-3 max-w-[460px] text-[16px] text-[#CBD5E1]/90">
              Import your resume, pick a template, or paste a job description. Ready in minutes.
            </p>
            <motion.button
              type="button"
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.985 }}
              onClick={onOpenStartChooser}
              className="group mt-8 inline-flex items-center gap-2 rounded-full bg-white px-8 py-4 text-[15px] font-bold text-[#0B1220] shadow-[0_14px_30px_-10px_rgba(125,211,252,0.3)] hover:bg-[#EFF4FF] transition-colors cursor-pointer"
            >
              <span>Start here</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </motion.button>
          </motion.div>
        </section>

        {/* =====================================================================
            13. QUIET MIDNIGHT FOOTER
            ===================================================================== */}
        <footer className="border-t border-white/10 bg-[#080E1A] py-14 text-[#94A3B8]">
          <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
              <div>
                <Logo onDark size="sm" />
                <p className="mt-3 max-w-[28ch] text-[14px] leading-relaxed text-[#94A3B8]">
                  Build an ATS-friendly resume, tailor it to real roles, and track every
                  application.
                </p>
                <ul
                  aria-label="Vizify social media"
                  className="mt-5 flex flex-wrap justify-start gap-2"
                >
                  {[
                    {
                      label: "YouTube",
                      href: "https://www.youtube.com/@VizifyDev",
                      mark: "youtube",
                    },
                    {
                      label: "Instagram",
                      href: "https://www.instagram.com/vizify.design/",
                      mark: "instagram",
                    },
                    {
                      label: "Facebook",
                      href: "https://www.facebook.com/profile.php?id=61598097478015",
                      mark: "facebook",
                    },
                    {
                      label: "WhatsApp",
                      href: "https://whatsapp.com/channel/0029VbEEdYG6WaKoY7phup1s",
                      mark: "whatsapp",
                    },
                    { label: "Telegram", href: "https://t.me/+UKgaur2aiAg4ZDY1", mark: "telegram" },
                    {
                      label: "GitHub",
                      href: "https://github.com/vizify-dev/vizify-dev",
                      mark: "github",
                    },
                    {
                      label: "LinkedIn",
                      href: "https://www.linkedin.com/company/vizify-%E2%80%93-career-platform/",
                      mark: "linkedin",
                    },
                    {
                      label: "Product Hunt",
                      href: "https://www.producthunt.com/products/vizify-2?launch=vizify-2",
                      mark: "producthunt",
                    },
                  ].map(({ label, href, mark }) => (
                    <li key={label}>
                      <a
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={label}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-300/15 bg-sky-300/5 text-[#60A5FA] transition-colors hover:border-sky-300/30 hover:bg-sky-300/10 hover:text-[#93C5FD]"
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          className="h-[18px] w-[18px] fill-current"
                        >
                          {mark === "youtube" ? (
                            <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z" />
                          ) : mark === "instagram" ? (
                            <>
                              <rect
                                x="3"
                                y="3"
                                width="18"
                                height="18"
                                rx="5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                              />
                              <circle
                                cx="12"
                                cy="12"
                                r="4"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                              />
                              <circle cx="17.6" cy="6.7" r="1.2" />
                            </>
                          ) : mark === "facebook" ? (
                            <path d="M13.8 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5H17V3.6c-.7-.1-1.5-.2-2.3-.2-2.3 0-3.9 1.4-3.9 4v2.5H8.2V13h2.6v8h3Z" />
                          ) : mark === "whatsapp" ? (
                            <>
                              <circle cx="12" cy="12" r="10" />
                              <path
                                d="m5.2 17.8-.8 3 3.1-.9a9 9 0 0 0 4.5 1.2 9.1 9.1 0 1 0-6.8-3.3Z"
                                fill="none"
                                stroke="white"
                                strokeWidth="1.2"
                              />
                              <path
                                d="M8.1 7.2c-.3-.4-.6-.4-.9-.4h-.7c-.2 0-.5.1-.8.4-.3.4-1.1 1.1-1.1 2.4s1.1 2.8 1.3 3c.2.2 2.1 3.3 5.1 4.5 2.5 1 3.1.8 3.6.7.5-.1 1.7-.7 1.9-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3l-2-.9c-.3-.1-.5-.1-.6.2-.2.3-.7 1-1 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.2-.5.1-.2 0-.4 0-.5l-.6-1.5Z"
                                fill="white"
                                transform="translate(3 2) scale(.75)"
                              />
                            </>
                          ) : mark === "telegram" ? (
                            <path d="m21.8 4.3-3.2 15c-.2 1.1-.8 1.4-1.6.9l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.8.4l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.2 13.5l-4.4-1.4c-1-.3-1-1 .2-1.5L20.2 4c.8-.3 1.8.2 1.6.3Z" />
                          ) : mark === "github" ? (
                            <>
                              <path d="M12 2.5a9.7 9.7 0 0 0-3.1 18.9c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.2-4.5-1.1-4.5-4.8 0-1.1.4-2 1-2.7-.1-.2-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.5.1 2.7.6.7 1 1.6 1 2.7 0 3.7-2.3 4.6-4.5 4.8.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.7 9.7 0 0 0 12 2.5Z" />
                            </>
                          ) : mark === "linkedin" ? (
                            <>
                              <rect x="2" y="2" width="20" height="20" rx="5" />
                              <path
                                d="M6.5 9h2.2v8H6.5zM7.6 7.9a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6ZM10.5 9h2.1v1.1h.1c.4-.7 1.3-1.3 2.6-1.3 2.7 0 3.2 1.7 3.2 3.9V17h-2.2v-3.8c0-.9 0-2.2-1.4-2.2s-1.7 1-1.7 2.1V17h-2.2z"
                                fill="white"
                              />
                            </>
                          ) : (
                            <>
                              <circle cx="12" cy="12" r="10" />
                              <path
                                d="M8 18V6h5.1a4.2 4.2 0 0 1 0 8.4h-2.3V18H8Zm2.8-6.1h2.1a1.7 1.7 0 1 0 0-3.4h-2.1v3.4Z"
                                fill="#080E1A"
                              />
                            </>
                          )}
                        </svg>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7DD3FC]">
                  Workspace
                </h4>
                <ul className="mt-3.5 space-y-2 text-[14px]">
                  <li>
                    <Link href="/ai-resume-tailor" className="hover:text-white transition-colors">
                      AI Resume Tailor
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/job-application-tracker"
                      className="hover:text-white transition-colors"
                    >
                      Job Application Tracker
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/templates/software-engineer"
                      className="hover:text-white transition-colors"
                    >
                      Software Engineer resume template
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/templates/data-analyst"
                      className="hover:text-white transition-colors"
                    >
                      Data Analyst resume template
                    </Link>
                  </li>
                  {[
                    { label: "Vizify Studio", view: "studio" as VizifyView },
                    { label: `${templateCount} Templates`, view: "templates" as VizifyView },
                    { label: "Job Tracker", view: "tracker" as VizifyView },
                  ].map((link) => (
                    <li key={link.label}>
                      <button
                        type="button"
                        onClick={() => onNavigate(link.view)}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7DD3FC]">
                  On this page
                </h4>
                <ul className="mt-3.5 space-y-2 text-[14px]">
                  {[
                    { label: "Templates", id: "themes" },
                    { label: "How it works", id: "how" },
                    { label: "Truth Lock demo", id: "truth-lock" },
                    { label: "FAQ", id: "faq" },
                  ].map((link) => (
                    <li key={link.id}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(link.id)}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#7DD3FC]">
                  Promise
                </h4>
                <ul className="mt-3.5 space-y-2 text-[14px] text-[#94A3B8]">
                  <li>Truth Lock verified</li>
                  <li>Free PDF / HTML / TXT</li>
                  <li>No signup required</li>
                </ul>
              </div>
            </div>

            <p className="mt-10 border-t border-white/10 pt-6 text-[12.5px] text-[#64748B]">
              © 2026 Vizify. Your resume drafts and tracker board stay saved locally in your
              browser.
            </p>
          </div>
        </footer>

        {/* =====================================================================
            JOB HANDOFF AND SAMPLE RESUME PREVIEW MODAL
            ===================================================================== */}
        <AnimatePresence>
          {scanModal ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1220]/55 p-4 backdrop-blur-xs"
              onClick={() => setScanModal(null)}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.97 }}
                transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-[540px] rounded-[24px] bg-[#F7F8FC] p-6 sm:p-7 shadow-2xl"
              >
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setScanModal(null)}
                  className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-[#0B1220]/10 bg-white text-[#526077] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
                <span className="inline-flex rounded-full bg-[#EFF4FF] px-3 py-1 text-[11.5px] font-bold text-[#2563EB]">
                  {scanModal.mode === "job" ? "Ready for real analysis" : "Sample result"}
                </span>
                <h3
                  className="mt-3 text-[26px] font-semibold text-[#0B1220]"
                  style={{ fontFamily: '"Fraunces", Georgia, serif' }}
                >
                  {scanModal.mode === "resume"
                    ? "Your resume scan preview"
                    : "Your job description is ready"}
                </h3>
                <p className="mt-1.5 text-[14.5px] leading-6 text-[#526077]">{scanModal.lead}</p>

                {scanModal.mode === "job" ? (
                  <div className="my-5 overflow-hidden rounded-2xl border border-[#D8E3E5] bg-white">
                    <div className="flex items-center justify-between gap-3 border-b border-[#E8EEF0] px-4 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#EAF5F3] text-[#0F6B68]">
                          <FileCheck2 className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#0B1220]">
                            Pasted job description
                          </p>
                          <p className="text-[11.5px] text-[#64748B]">Ready to compare</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-medium text-[#526077]">
                        {(scanModal.jobText ?? "").length.toLocaleString()} characters
                      </span>
                    </div>
                    <div className="max-h-32 overflow-y-auto px-4 py-3 text-[12.5px] leading-5 text-[#526077] whitespace-pre-wrap break-words">
                      {scanModal.jobText}
                    </div>
                    <div className="border-t border-[#E8EEF0] bg-[#F8FBFA] px-4 py-3 text-[12px] leading-5 text-[#35515A]">
                      Your JD will be carried into Tailor. Select or upload a resume there to
                      calculate the match.
                    </div>
                  </div>
                ) : (
                  <div className="my-5 flex items-center gap-4">
                    <div className="relative h-[80px] w-[80px] shrink-0">
                      <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                        <circle
                          cx="42"
                          cy="42"
                          r="36"
                          fill="none"
                          stroke="rgba(11,18,32,0.1)"
                          strokeWidth="8"
                        />
                        <motion.circle
                          cx="42"
                          cy="42"
                          r="36"
                          fill="none"
                          stroke="#2563EB"
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray="226.2"
                          initial={{ strokeDashoffset: 226.2 }}
                          animate={{ strokeDashoffset: 226.2 * (1 - scanModal.score / 100) }}
                          transition={{ duration: 0.9, delay: 0.12, ease: EASE_EDITORIAL }}
                        />
                      </svg>
                      <span className="absolute inset-0 grid place-items-center text-[21px] font-bold text-[#0B1220] tabular-nums">
                        {scanModal.score}
                      </span>
                    </div>
                    <div>
                      <strong className="block text-[15.5px] text-[#0B1220]">
                        {scanModal.headline}
                      </strong>
                      <span className="text-[13px] text-[#64748B]">
                        Illustrative check before opening Studio.
                      </span>
                    </div>
                  </div>
                )}
                {scanModal.mode === "resume" ? (
                  <ul className="space-y-2">
                    {scanModal.checks.map((ch, idx) => (
                      <motion.li
                        key={ch.text}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.3,
                          delay: 0.15 + idx * 0.06,
                          ease: EASE_EDITORIAL,
                        }}
                        className="flex items-start gap-2.5 rounded-xl border border-[#0B1220]/[0.08] bg-white px-3.5 py-2.5 text-[13.5px] text-[#334155]"
                      >
                        {ch.ok ? (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                        ) : (
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                        )}
                        <span>{ch.text}</span>
                      </motion.li>
                    ))}
                  </ul>
                ) : null}

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const mode = scanModal.mode;
                      setScanModal(null);
                      if (mode === "job") {
                        onPasteJobToStudio(scanModal.jobText ?? jobPaste);
                      } else {
                        onStartStudio(1);
                      }
                    }}
                    className="viz-btn-sheen inline-flex items-center gap-1.5 rounded-full bg-[#0B1220] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#1E293B] transition-colors cursor-pointer"
                  >
                    <span>
                      {scanModal.mode === "job" ? "Compare with a resume" : "Open Vizify Studio"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setScanModal(null)}
                    className="rounded-full border border-[#0B1220]/15 bg-white px-5 py-2.5 text-[14px] font-semibold text-[#0B1220] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
