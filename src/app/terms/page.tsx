import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: { absolute: "Terms of Service | Vizify" },
  description:
    "Read the terms for using Vizify's resume builder, ATS readiness tools, optional AI tailoring, exports, local drafts, accounts, and cloud projects.",
  alternates: { canonical: "https://www.vizify.dev/terms" },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Terms of Service | Vizify",
    description:
      "Read the terms for using Vizify's resume builder, ATS readiness tools, optional AI tailoring, exports, local drafts, accounts, and cloud projects.",
    url: "https://www.vizify.dev/terms",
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
    title: "Terms of Service | Vizify",
    description:
      "Read the terms for using Vizify's resume builder, ATS readiness tools, optional AI tailoring, exports, local drafts, accounts, and cloud projects.",
    images: ["/images/vizify-logo-mark.png"],
  },
};

export default function Page() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="Draft for review — January 2, 2027"
      intro={
        <p>
          <strong>Draft for owner and legal review.</strong> This working draft describes the
          current application features and should be reviewed and approved before publication as
          binding terms.
        </p>
      }
      sections={[
        {
          title: "The service",
          body: (
            <p>
              Vizify provides browser-based resume creation and editing, role-based templates, ATS
              readiness checks, PDF, HTML, TXT, and CSV exports, and optional account features such
              as cloud project sync, sharing, AI-assisted tailoring, and application tracking. AI
              and other optional features may be unavailable when disabled for a deployment.
            </p>
          ),
        },
        {
          title: "Accounts",
          body: (
            <p>
              Sign-in uses the authentication options shown in the app. You are responsible for
              access to your account and activity performed through it. Account features include
              cloud projects and the Job Tracker Board. AI Tailor requires an account and may be
              subject to usage limits shown in the app.
            </p>
          ),
        },
        {
          title: "Your content",
          body: (
            <>
              <p>
                You keep ownership of content you provide, subject to rights held by others. To
                operate the service, you allow Vizify and its service providers to store, process,
                display, and transmit that content for features you use, including cloud sync,
                document parsing, AI requests, and sharing.
              </p>
              <p>
                You are responsible for your content and confirm you have the rights to use it,
                including any personal data of others (for example in a CSV of names).
              </p>
            </>
          ),
        },
        {
          title: "Acceptable use",
          body: (
            <>
              <p>You agree not to:</p>
              <ul>
                <li>Break the law or infringe others&apos; rights.</li>
                <li>
                  Upload malware or content designed to harm viewers, including malicious scripts.
                </li>
                <li>Probe, overload or attempt to bypass the security or limits of the service.</li>
                <li>Use the service to send spam or to harass or deceive others.</li>
              </ul>
            </>
          ),
        },
        {
          title: "Sharing",
          body: (
            <p>
              Anyone with a share link may be able to view the shared project. Do not share content
              you want to keep private. Use the controls available in your account to manage shared
              projects; confirm link revocation behavior before relying on it.
            </p>
          ),
        },
        {
          title: "AI and ATS checks",
          body: (
            <p>
              AI output and ATS readiness checks are suggestions based on submitted content and
              available checks. Review all output yourself. Vizify does not guarantee that a resume
              will pass an employer’s applicant tracking system, receive an interview, or lead to a
              job offer.
            </p>
          ),
        },
        {
          title: "Our property",
          body: (
            <p>
              The Vizify software, themes and branding are owned by us or our licensors and are
              provided under the applicable licenses. These terms do not grant you rights in them
              beyond using the service.
            </p>
          ),
        },
        {
          title: "Termination",
          body: (
            <p>
              You may stop using Vizify and delete your account at any time. We may suspend or
              terminate access if you violate these terms or to protect the service.
            </p>
          ),
        },
        {
          title: "Disclaimer",
          body: (
            <p>
              Vizify is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without
              warranties of any kind. Keep your own backups of important data; we do not guarantee
              the service will be uninterrupted or error-free.
            </p>
          ),
        },
        {
          title: "Limitation of liability",
          body: (
            <p>
              To the fullest extent permitted by law, Vizify and its contributors are not liable for
              indirect, incidental or consequential damages, or for loss of data or profits, arising
              from your use of the service.
            </p>
          ),
        },
        {
          title: "Changes to these terms",
          body: (
            <p>
              We may update these terms. Continued use after changes take effect means you accept
              them. We will update the date above.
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
