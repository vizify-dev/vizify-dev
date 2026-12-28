import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how Vizify handles local browser storage, optional cloud sync, cookies, account data and deletion choices for the resumes and projects you create.",
  alternates: { canonical: "https://www.vizify.dev/privacy" },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Vizify Privacy Policy",
    description:
      "Learn how Vizify handles local browser storage, optional cloud sync, cookies, account data and deletion choices for the resumes and projects you create.",
    url: "https://www.vizify.dev/privacy",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Vizify resume builder",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vizify Privacy Policy",
    description:
      "Learn how Vizify handles local browser storage, optional cloud sync, cookies, account data and deletion choices for the resumes and projects you create.",
    images: ["/og-image.jpg"],
  },
};

export default function Page() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="December 1, 2026"
      intro={
        <p>
          Vizify helps you build resumes and other documents from structured data. This policy
          explains what we collect, how we use it, and the choices you have.
        </p>
      }
      sections={[
        {
          title: "Information we collect",
          body: (
            <ul>
              <li>
                <strong>Account information:</strong> your name, email address and password (stored
                hashed by our authentication provider), or the basic profile returned by Google if
                you sign in with Google.
              </li>
              <li>
                <strong>Project content:</strong> the CSV, CSS and images (such as a resume photo)
                you create. Signed-out, this stays in your browser&apos;s local storage. Signed-in,
                projects are saved to your account and synced to cloud storage.
              </li>
              <li>
                <strong>Technical data:</strong> cookies needed to keep you signed in, and standard
                server logs such as IP address and request metadata.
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
              <li>To respond to support requests and to detect and prevent abuse.</li>
            </ul>
          ),
        },
        {
          title: "Sharing",
          body: (
            <>
              <p>We do not sell your personal information. We share it only with:</p>
              <ul>
                <li>
                  Service providers that run Vizify for us (authentication and database hosting,
                  cloud file storage, and application hosting), under their own privacy terms.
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
              We use cookies for authentication sessions and your browser&apos;s local storage to
              keep your work-in-progress and preferences. We do not use advertising cookies.
            </p>
          ),
        },
        {
          title: "Retention and deletion",
          body: (
            <p>
              We keep your account and projects until you delete them. Deleted projects are first
              marked as deleted and then removed from our systems. To delete your account and all
              associated data, email <a href="mailto:support@vizify.dev">support@vizify.dev</a>.
              Backups may persist for a limited time.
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
          title: "Your rights",
          body: (
            <p>
              Depending on where you live, you may have the right to access, correct, export or
              delete your personal information, and to object to or restrict certain processing.
              Contact us to exercise these rights.
            </p>
          ),
        },
        {
          title: "Children",
          body: (
            <p>
              Vizify is not directed to children under 13, and we do not knowingly collect their
              information.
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
