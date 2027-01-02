import type { Metadata } from "next";
import PublicFeaturePage from "@/components/PublicFeaturePage";

const CANONICAL = "https://www.vizify.dev/job-application-tracker";
const DESCRIPTION =
  "Keep job applications organized in Vizify with pipeline stages, role details, interview notes, follow-up dates, and links to tailored resumes.";

export const metadata: Metadata = {
  title: "Job Application Tracker: Organize Your Search",
  description: DESCRIPTION,
  alternates: { canonical: CANONICAL },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Job Application Tracker: Organize Your Search | Vizify",
    description: DESCRIPTION,
    url: CANONICAL,
    images: [
      {
        url: "/images/job-tracker-board-current.png",
        width: 1440,
        height: 1000,
        alt: "Vizify Job Tracker Board",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Job Application Tracker: Organize Your Search | Vizify",
    description: DESCRIPTION,
    images: ["/images/job-tracker-board-current.png"],
  },
};

export default function JobApplicationTrackerPage() {
  return (
    <PublicFeaturePage
      eyebrow="Job Tracker Board"
      title={
        <>
          Keep your job search <em className="text-[#276EF1]">organized.</em>
        </>
      }
      description="Save roles you found elsewhere, record application details, move opportunities through a pipeline, and keep interview and follow-up notes close to the work."
      cta="Open Job Tracker Board"
      ctaHref="/tracker"
      note="Sign-in is required. Free accounts can track up to five jobs. Vizify does not provide job listings."
      visualTitle="Your application pipeline"
      visualSubtitle="A sample view of application tracking"
      image={{
        src: "/images/job-tracker-board-current.png",
        alt: "Vizify Job Tracker Board showing pipeline and follow-ups",
        caption: "Track roles you add and keep their application details together.",
      }}
      visualItems={[]}
      steps={[
        { title: "Add a role", body: "Enter the details of a job you found and want to track." },
        {
          title: "Update its stage",
          body: "Move it between Saved, Applied, Interview, Offer, and Rejected.",
        },
        {
          title: "Record what comes next",
          body: "Keep notes, interview dates, follow-ups, and a resume version with the application.",
        },
      ]}
      checkTitle="Keep the details you need"
      checks={[
        {
          title: "Application stage",
          detail: "Track Saved, Applied, Interview, Offer, or Rejected.",
          status: "pass",
        },
        {
          title: "Role details and notes",
          detail: "Keep company, location, job link, notes, and next step together.",
          status: "pass",
        },
        {
          title: "Interview and follow-up details",
          detail: "Record interview rounds and dates and organize follow-ups.",
          status: "pass",
        },
        {
          title: "Job listings",
          detail: "Roles are added by you; Vizify is not a job listings service.",
          status: "review",
        },
      ]}
      exampleTitle="Remember where each application stands."
      exampleDescription="Use a stage and next step to keep your follow-up clear when you are managing several roles."
      beforeLabel="Before · easy to lose"
      before={[
        "Role saved somewhere",
        "Interview in a separate calendar",
        "No reminder for follow-up",
      ]}
      afterLabel="After · on the board"
      after={["Stage: Interview", "Next step: follow up", "Notes saved with the role"]}
      faqs={[
        {
          question: "Does the tracker include job listings?",
          answer:
            "No. The board helps organize roles and applications you bring to Vizify; it is not a job search service.",
        },
        {
          question: "How many jobs can I track?",
          answer: "Free accounts can track up to five jobs.",
        },
        {
          question: "Can I connect a resume to a role?",
          answer:
            "Yes. A resume version can be linked to an application, and you can continue to tailoring when it is available.",
        },
      ]}
    />
  );
}
