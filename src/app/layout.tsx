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
    default: "Vizify: build, tailor and track your resume",
    template: "%s | Vizify",
  },
  description:
    "Build an ATS-ready resume, tailor it to a job, and track applications with Vizify. Free to start.",
  metadataBase: new URL("https://www.vizify.dev"),
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "512x512" }],
  },
  openGraph: {
    type: "website",
    siteName: "Vizify",
    title: "Vizify: build, tailor and track your resume",
    description:
      "Build an ATS-ready resume, tailor it to a job, and track applications with Vizify. Free to start.",
    images: [
      {
        url: "/images/vizify-logo-mark.png",
        secureUrl: "https://www.vizify.dev/images/vizify-logo-mark.png",
        type: "image/png",
        width: 517,
        height: 517,
        alt: "Vizify logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Vizify: build, tailor and track your resume",
    description:
      "Build an ATS-ready resume, tailor it to a job, and track applications with Vizify. Free to start.",
    images: [
      {
        url: "https://www.vizify.dev/images/vizify-logo-mark.png",
        alt: "Vizify logo",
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
