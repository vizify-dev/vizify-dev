import type { Metadata } from "next";
import PublicFeaturePage from "@/components/PublicFeaturePage";

const CANONICAL = "https://www.vizify.dev/ats-resume-tailoring";
const DESCRIPTION =
  "Compare your resume with a job description, review AI suggestions based on your experience, and approve each edit before saving a tailored resume.";

export const metadata: Metadata = {
  title: { absolute: "ATS Resume Tailoring for Any Job | Vizify" },
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "ATS Resume Tailoring for Any Job | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [
      {
        url: "/images/ats-resume-tailoring-current.png",
        width: 1440,
        height: 1000,
        alt: "Current Vizify resume editor with the Tailor to job action",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ATS Resume Tailoring for Any Job | Vizify",
    description: DESCRIPTION,
    images: ["/images/ats-resume-tailoring-current.png"],
  },
};

export default function AtsResumeTailoringPage() {
  return (
    <PublicFeaturePage
      eyebrow="Resume tailoring with AI"
      title={
        <>
          Tailor your ATS resume to <em className="text-[#276EF1]">any job.</em>
        </>
      }
      description="Compare your resume with a job description, review suggested wording, and decide what belongs in your final version. Every proposed change stays visible for you to accept, edit, or skip."
      cta="Open AI Tailor"
      ctaHref="/tailor"
      note="AI Tailor requires sign-in and is available when enabled for the deployment. Free accounts include three uses per month."
      visualTitle="Resume and job match"
      visualSubtitle="Review suggestions before they change your resume"
      image={{
        src: "/images/ats-resume-tailoring-current.png",
        alt: "Vizify resume editor with the Tailor to job action and resume preview",
        caption:
          "Open the tailoring workflow from your resume and compare it with a job description.",
      }}
      visualItems={[]}
      steps={[
        {
          title: "Choose your resume and job",
          body: "Select a saved resume, then paste the job description you want to target.",
        },
        {
          title: "Review match and suggestions",
          body: "See matching and missing skills alongside suggested wording based on your resume.",
        },
        {
          title: "Approve edits yourself",
          body: "Inspect each inline suggestion. Accept, edit, or skip it before saving or exporting.",
        },
      ]}
      checkTitle="What you can review"
      checks={[
        {
          title: "Relevant job requirements",
          detail: "Compare wording from the job description with your resume.",
          status: "pass",
        },
        {
          title: "Suggested resume edits",
          detail: "Review proposed changes before applying them.",
          status: "pass",
        },
        {
          title: "Missing skills",
          detail: "Treat these as prompts to verify, never as automatic additions.",
          status: "review",
        },
        {
          title: "Final changes",
          detail: "Keep, edit, or skip each proposed change yourself.",
          status: "pass",
        },
      ]}
      exampleTitle="Clarify experience with evidence."
      exampleDescription="Tailoring can focus a real responsibility on the work a role describes. Confirm that every suggested detail is accurate before applying it."
      beforeLabel="Before · general"
      before={["Helped with monthly reports.", "Worked with spreadsheet data."]}
      afterLabel="After · verify first"
      after={["Prepared monthly reports in Excel.", "Use only if accurate to your work."]}
      faqs={[
        {
          question: "Does AI tailoring add experience I do not have?",
          answer:
            "Suggestions are based on your resume. Missing skills are shown for review and should not be presented as verified experience unless you confirm them.",
        },
        {
          question: "Does Vizify guarantee an ATS score or interview?",
          answer:
            "No. Matching and resume checks cannot predict how an employer's system or hiring team will respond.",
        },
        {
          question: "Do I need an account?",
          answer:
            "AI Tailor requires sign-in and is available when enabled for the deployment. Free accounts include three uses per month.",
        },
      ]}
    />
  );
}
