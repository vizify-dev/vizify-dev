import type { Metadata } from "next";
import PublicFeaturePage from "@/components/PublicFeaturePage";

const CANONICAL = "https://www.vizify.dev/job-board";
const DESCRIPTION =
  "Track saved roles and job applications in Vizify's Job Tracker Board with pipeline stages, interview notes, follow-ups, and linked resume versions.";

export const metadata: Metadata = {
  title: { absolute: "Job Board & Application Tracker | Vizify" },
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Job Board & Application Tracker | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [
      {
        url: "/images/job-tracker-board-current.png",
        width: 1440,
        height: 1000,
        alt: "Current Vizify Job Tracker Board empty state",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Job Board & Application Tracker | Vizify",
    description: DESCRIPTION,
    images: ["/images/job-tracker-board-current.png"],
  },
};

export default function JobBoardPage() {
  return (
    <PublicFeaturePage
      eyebrow="Job Tracker Board"
      title={
        <>
          Keep every application <em className="text-[#276EF1]">moving.</em>
        </>
      }
      description="Organize roles you have found, keep application details together, and follow each one through interviews and next steps. Vizify tracks your applications; it does not provide job listings."
      cta="Open Job Tracker Board"
      ctaHref="/tracker"
      note="Sign-in is required. Free accounts can track up to five jobs."
      visualTitle="Your application pipeline"
      visualSubtitle="A sample view of application tracking"
      image={{
        src: "/images/job-tracker-board-current.png",
        alt: "Vizify Job Tracker Board showing the pipeline and follow-ups tabs",
        caption: "The board organizes roles and applications you add; it does not list open jobs.",
      }}
      visualItems={[]}
      steps={[
        {
          title: "Add a role you found",
          body: "Record a role and its details after finding it elsewhere. Vizify does not provide job listings.",
        },
        {
          title: "Move it through your pipeline",
          body: "Track a role as Saved, Applied, Interview, Offer, or Rejected.",
        },
        {
          title: "Keep next steps together",
          body: "Add interview dates and notes, follow-ups, and a resume version linked to the application.",
        },
      ]}
      checkTitle="Keep application details together"
      checks={[
        {
          title: "Application stage",
          detail: "Saved, Applied, Interview, Offer, or Rejected.",
          status: "pass",
        },
        {
          title: "Role information and notes",
          detail: "Keep company, location, job link, notes, and next step with the role.",
          status: "pass",
        },
        {
          title: "Interviews and follow-ups",
          detail: "Record interview details and keep follow-up timing organized.",
          status: "pass",
        },
        {
          title: "Job listings",
          detail: "Bring roles you found elsewhere; there are no job listings in Vizify.",
          status: "review",
        },
      ]}
      exampleTitle="Keep the next step visible."
      exampleDescription="Move an application through its stages and attach the follow-up you need to remember."
      beforeLabel="Before · details scattered"
      before={[
        "Product Designer · Northstar",
        "Interview date in calendar",
        "Resume version in another folder",
      ]}
      afterLabel="After · tracked together"
      after={["Stage: Interview", "Next step: send follow-up", "Resume version linked"]}
      faqs={[
        {
          question: "Does Vizify provide job listings?",
          answer:
            "No. The Job Tracker Board organizes roles and applications you bring to Vizify; it is not a job search or listings service.",
        },
        {
          question: "What can I track on the board?",
          answer:
            "Track application stages, role details, next steps, interview notes, follow-ups, and a linked resume version.",
        },
        {
          question: "Do I need an account?",
          answer:
            "Yes. The Job Tracker Board requires sign-in. Free accounts can track up to five jobs.",
        },
      ]}
    />
  );
}
