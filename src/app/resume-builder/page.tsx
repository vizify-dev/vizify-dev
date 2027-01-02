import type { Metadata } from "next";
import PublicFeaturePage from "@/components/PublicFeaturePage";

const CANONICAL = "https://www.vizify.dev/resume-builder";
const DESCRIPTION =
  "Build a resume in Vizify with role templates, guided editing, ATS-aware layouts, live preview, and PDF, HTML, TXT, or CSV export.";

export const metadata: Metadata = {
  title: "Free Resume Builder with ATS-Friendly Templates",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Free Resume Builder with ATS-Friendly Templates | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [
      {
        url: "/images/ats-resume-tailoring-current.png",
        width: 1440,
        height: 1000,
        alt: "Current Vizify resume editor and live resume preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Resume Builder with ATS-Friendly Templates | Vizify",
    description: DESCRIPTION,
    images: ["/images/ats-resume-tailoring-current.png"],
  },
};

export default function ResumeBuilderPage() {
  return (
    <PublicFeaturePage
      eyebrow="Resume Studio"
      title={
        <>
          Build a resume with a <em className="text-[#276EF1]">guided builder.</em>
        </>
      }
      description="Start from a role template, import an existing resume, or work through the guided editor. Shape your content and design, see a live preview, and export a file you can keep."
      cta="Start building a resume"
      ctaHref="/start"
      note="You can start and edit a resume in your browser without signing in."
      visualTitle="Resume Studio"
      visualSubtitle="Edit your draft and preview the result"
      image={{
        src: "/images/ats-resume-tailoring-current.png",
        alt: "Vizify resume builder with live preview and editing controls",
        caption: "Edit resume content and review the result in the live preview.",
      }}
      visualItems={[]}
      steps={[
        {
          title: "Start with your experience",
          body: "Import a supported file, choose a role template, or enter your details in the guided flow.",
        },
        {
          title: "Edit and preview",
          body: "Update sections, adjust a resume theme, and check the live preview as you work.",
        },
        {
          title: "Export your resume",
          body: "Download your resume as PDF, standalone HTML, TXT, or CSV.",
        },
      ]}
      checkTitle="Build and export your resume"
      checks={[
        {
          title: "Role-based starting points",
          detail: "Browse templates with role-focused section and skill guidance.",
          status: "pass",
        },
        {
          title: "Import existing content",
          detail: "PDF, DOCX, TXT, and Markdown import support is available.",
          status: "pass",
        },
        {
          title: "Live preview and themes",
          detail: "Review your resume as you edit and adjust its design.",
          status: "pass",
        },
        {
          title: "Export formats",
          detail: "Export PDF, standalone HTML, plain text, or CSV.",
          status: "pass",
        },
      ]}
      exampleTitle="Turn rough notes into readable sections."
      exampleDescription="Use the editor to organize information you provide. Review and correct every detail before exporting."
      beforeLabel="Before · rough notes"
      before={["support customers", "weekly reports", "excel"]}
      afterLabel="After · review and edit"
      after={["Supported customers", "Prepared weekly reports", "Used Excel for reporting"]}
      faqs={[
        {
          question: "Can I start without an account?",
          answer:
            "Yes. You can create and edit a resume in your browser without signing in. Account features such as cloud projects require sign-in.",
        },
        {
          question: "Can I import an existing resume?",
          answer:
            "Vizify supports PDF, DOCX, TXT, and Markdown imports. Original-layout parsing for PDF or DOCX can depend on the configured parser service.",
        },
        {
          question: "What can I export?",
          answer: "Resume exports include PDF, standalone HTML, plain TXT, and CSV.",
        },
      ]}
    />
  );
}
