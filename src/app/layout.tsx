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
    default: "Free Browser-First Resume Builder | Vizify",
    template: "%s · Vizify",
  },
  description:
    "Build a resume with guided editing, profession-specific starting points, customizable themes, live preview, CSV and CSS editing, and PDF or HTML export.",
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
    title: "Free Browser-First Resume Builder | Vizify",
    description:
      "Create a resume with guided editing, profession-specific starting points, customizable themes, live preview, CSV and CSS editing, and PDF or HTML export.",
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
    title: "Free Browser-First Resume Builder | Vizify",
    description:
      "Create a resume with guided editing, profession-specific starting points, customizable themes, live preview, CSV and CSS editing, and PDF or HTML export.",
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
