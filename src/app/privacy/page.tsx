import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Draft privacy notice for browser-stored resume drafts, account projects, AI tailoring, analytics, and application tracking in Vizify.",
  alternates: { canonical: "https://www.vizify.dev/privacy" },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Privacy Policy | Vizify",
    description:
      "Draft privacy notice for browser-stored resume drafts, account projects, AI tailoring, analytics, and application tracking in Vizify.",
    url: "https://www.vizify.dev/privacy",
    images: [
      {
        url: "/images/vizify-logo-mark.png",
        width: 517,
        height: 517,
        alt: "Vizify logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy | Vizify",
    description:
      "Draft privacy notice for browser-stored resume drafts, account projects, AI tailoring, analytics, and application tracking in Vizify.",
    images: ["/images/vizify-logo-mark.png"],
  },
};

export default function Page() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="Draft for review — January 2, 2027"
      intro={
        <p>
          <strong>Draft for owner and legal review.</strong> This notice summarizes data flows
          visible in the current application code. Hosting, analytics tags, AI provider settings,
          and retention behavior should be confirmed before publication.
        </p>
      }
      sections={[
        {
          title: "Information we collect",
          body: (
            <ul>
              <li>
                <strong>Account information:</strong> email and authentication details managed by
                Supabase Auth, including the identity information returned when you choose Google
                sign-in.
              </li>
              <li>
                <strong>Resume and project content:</strong> resume data, design settings, images,
                and files you import. Guest projects are stored in browser local storage; original
                document records can also be kept in IndexedDB. Signed-in projects can sync to
                account storage. PDF and DOCX original-layout parsing can send the file to the
                resume-parser service configured for the deployment.
              </li>
              <li>
                <strong>Job and AI content:</strong> job details, job descriptions, resume text, and
                feedback you submit when using the Job Tracker Board, AI Tailor, or AI resume chat.
              </li>
              <li>
                <strong>Account activity:</strong> saved projects, tracker records, feature usage
                needed for account limits, and optional resume-export or tailoring feedback.
              </li>
              <li>
                <strong>Technical and analytics data:</strong> authentication cookies and events
                handled by Vercel Analytics and the configured Google Tag Manager container. The
                exact tags enabled in that container must be confirmed by the site operator.
              </li>
            </ul>
          ),
        },
        {
          title: "How we use it",
          body: (
            <ul>
              <li>To provide, secure and maintain Vizify and your account.</li>
              <li>To save, sync, duplicate and share your projects when you ask us to.</li>
              <li>To respond to support requests and protect the service.</li>
              <li>
                To compare resume and job text and return AI suggestions when you use an enabled AI
                feature.
              </li>
            </ul>
          ),
        },
        {
          title: "Sharing",
          body: (
            <>
              <p>
                Application data is handled by service providers used to run enabled features,
                including:
              </p>
              <ul>
                <li>
                  Supabase for authentication and account data, configured object storage for
                  project files, and the configured application host and analytics services.
                </li>
                <li>
                  The configured AI provider when you submit content to an enabled AI feature. The
                  current server implementation uses Anthropic as its default provider; review the
                  deployment configuration and provider terms before publication.
                </li>
                <li>
                  The configured resume-parser service for original-layout PDF or DOCX parsing when
                  that feature is used.
                </li>
                <li>
                  Anyone you choose to give a share link to. Anyone with a share link can view that
                  project.
                </li>
                <li>Authorities, when required by law or to protect rights and safety.</li>
              </ul>
            </>
          ),
        },
        {
          title: "Cookies and local storage",
          body: (
            <p>
              Authentication uses cookies. Guest projects and preferences use browser local storage;
              original-document data can use IndexedDB. Vercel Analytics and the Google Tag Manager
              container are also included in the application. Their exact cookie and consent
              behavior depends on the deployed tag configuration and needs review.
            </p>
          ),
        },
        {
          title: "Retention and deletion",
          body: (
            <p>
              Guest content remains in the browser until it is removed by the user or browser
              storage is cleared. Account projects and tracker records remain associated with the
              account until deleted or the account is closed. The code does not establish a complete
              retention schedule for provider logs or backups. Contact{" "}
              <a href="mailto:support@vizify.dev">support@vizify.dev</a> about account or data
              deletion; confirm the operational process before publishing this draft.
            </p>
          ),
        },
        {
          title: "Security",
          body: (
            <p>
              Data is encrypted in transit, and access to projects is restricted to their owner with
              row-level security. No system is perfectly secure, so we cannot guarantee absolute
              security.
            </p>
          ),
        },
        {
          title: "Privacy requests",
          body: (
            <p>
              For questions or requests about personal data, contact{" "}
              <a href="mailto:support@vizify.dev">support@vizify.dev</a>. This draft does not
              describe jurisdiction-specific rights or response timelines; those need legal review.
            </p>
          ),
        },
        {
          title: "Changes",
          body: (
            <p>
              We may update this policy. We will change the date above and, for material changes,
              notify you in the app or by email.
            </p>
          ),
        },
        {
          title: "Contact",
          body: (
            <p>
              Questions? Email <a href="mailto:support@vizify.dev">support@vizify.dev</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
