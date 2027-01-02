import type { Metadata } from "next";
import PublicFeaturePage from "@/components/PublicFeaturePage";

const CANONICAL = "https://www.vizify.dev/ai-resume-tailor";
const DESCRIPTION =
  "Compare your resume with a job description, review evidence-based wording suggestions, and keep control of every change with Vizify AI Tailor.";

export const metadata: Metadata = {
  title: "AI Resume Tailor: Match Your Resume to a Job",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "AI Resume Tailor: Match Your Resume to a Job | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [{ url: "/images/vizify-logo-mark.png", width: 517, height: 517, alt: "Vizify logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Resume Tailor: Match Your Resume to a Job | Vizify",
    description: DESCRIPTION,
    images: ["/images/vizify-logo-mark.png"],
  },
};

export default function AiResumeTailorPage() {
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
        alt: "Vizify resume editor with the Tailor to job action",
        caption:
          "Open the tailoring workflow from your resume and compare it with a job description.",
      }}
      visualItems={[]}
      steps={[
        {
          title: "Choose a resume and job",
          body: "Select a resume and paste the role description so Vizify can compare their content.",
        },
        {
          title: "Review match details",
          body: "See relevant requirements and suggested wording grounded in information already in your resume.",
        },
        {
          title: "Approve edits yourself",
          body: "Review inline differences, then accept, reject, or edit each proposed change before saving.",
        },
      ]}
      checkTitle="Keep every suggestion reviewable"
      checks={[
        {
          title: "Job requirements compared",
          detail: "Review text matches between the job description and your resume.",
          status: "pass",
        },
        {
          title: "Suggested wording shown inline",
          detail: "Inspect proposed edits before choosing whether to apply them.",
          status: "pass",
        },
        {
          title: "Missing skills called out",
          detail: "A missing skill is a prompt for your review, not verified experience.",
          status: "review",
        },
        {
          title: "You choose the final wording",
          detail: "Accept, edit, or skip individual suggestions.",
          status: "pass",
        },
      ]}
      exampleTitle="Make a real skill easier to notice."
      exampleDescription="Use a job description to focus wording on relevant experience already present in your resume. Verify every suggestion before saving."
      beforeLabel="Before · broad wording"
      before={["Worked on reports for the team.", "Used spreadsheets as needed."]}
      afterLabel="After · review suggestion"
      after={[
        "Prepared recurring team reports in Excel.",
        "Keep only if this matches your experience.",
      ]}
      faqs={[
        {
          question: "Does AI tailoring invent experience?",
          answer:
            "Suggestions are grounded in information already in your resume. Review and edit every change before applying it.",
        },
        {
          question: "Does a match guarantee an ATS score or interview?",
          answer:
            "No. Matching helps you review text against a job description and cannot predict an employer's system or decision.",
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
