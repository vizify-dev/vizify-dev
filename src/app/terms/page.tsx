import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Read Vizify terms for editing, previewing, exporting and sharing resumes and documents, including account, content and acceptable-use rules.",
  alternates: { canonical: "https://www.vizify.dev/terms" },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Vizify Terms of Service",
    description:
      "Read Vizify terms for editing, previewing, exporting and sharing resumes and documents, including account, content and acceptable-use rules.",
    url: "https://www.vizify.dev/terms",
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
    title: "Vizify Terms of Service",
    description:
      "Read Vizify terms for editing, previewing, exporting and sharing resumes and documents, including account, content and acceptable-use rules.",
    images: ["/og-image.jpg"],
  },
};

export default function Page() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="December 1, 2026"
      intro={
        <p>
          By accessing or using Vizify you agree to these terms. If you do not agree, do not use the
          service.
        </p>
      }
      sections={[
        {
          title: "The service",
          body: (
            <p>
              Vizify lets you edit CSV data and CSS and render the result as documents you can
              preview, export and share. We may add, change or remove features at any time.
            </p>
          ),
        },
        {
          title: "Accounts",
          body: (
            <p>
              You are responsible for your account credentials and for activity under your account.
              Provide accurate information and tell us promptly about any unauthorized use.
            </p>
          ),
        },
        {
          title: "Your content",
          body: (
            <>
              <p>
                You keep ownership of the data and designs you create. You grant Vizify a limited
                license to host, process, display and transmit your content solely to operate the
                service for you, including making shared projects available to people you give the
                link to.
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
              Anyone with a share link can view the shared project. Do not share content you want to
              keep private. You can stop sharing by deleting the project.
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
