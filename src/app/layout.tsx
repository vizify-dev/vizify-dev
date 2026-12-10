import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { geist, jetbrains, plusJakarta } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vizify — Your career deserves more than a resume",
  description:
    "Build, improve, and tailor your resume with Vizify's career workspace and structured CSV sync.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${plusJakarta.variable} ${jetbrains.variable} h-full`}
    >
      <body className="min-h-full flex flex-col font-sans antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
