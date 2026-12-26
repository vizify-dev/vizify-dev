import { GoogleTagManager } from "@next/third-parties/google";
import { Analytics } from "@vercel/analytics/next";
import { fraunces, jetbrains, plusJakarta } from "@/lib/fonts";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
  themeColor: "#000000",
};

export const metadata: Metadata = {
  title: {
    default: "Free Resume Builder for Students and Job Seekers | Vizify",
    template: "%s · Vizify",
  },
  description:
    "Vizify is a free, browser-first resume builder. Start from a role template, edit your content and design, preview changes live, and export PDF or HTML.",
  metadataBase: new URL("https://www.vizify.dev"),
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/images/vizify-logo-mark.png",
  },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Free Resume Builder for Students and Job Seekers | Vizify",
    description:
      "Vizify is a free, browser-first resume builder. Start from a role template, edit your content and design, preview changes live, and export PDF or HTML.",
    images: [
      {
        url: "/og-image.jpg",
        secureUrl: "https://www.vizify.dev/og-image.jpg",
        type: "image/jpeg",
        width: 1200,
        height: 630,
        alt: "Vizify online resume builder",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Resume Builder for Students and Job Seekers | Vizify",
    description:
      "Vizify is a free, browser-first resume builder. Start from a role template, edit your content and design, preview changes live, and export PDF or HTML.",
    images: [
      {
        url: "https://www.vizify.dev/og-image.jpg",
        alt: "Vizify online resume builder",
      },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${plusJakarta.variable} ${jetbrains.variable} h-full`}
    >
      <body className="min-h-full flex flex-col font-sans antialiased">
        <GoogleTagManager gtmId="GTM-K6S7XKXC" />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
