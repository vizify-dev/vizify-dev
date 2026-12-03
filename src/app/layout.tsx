import type { Metadata } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { geist, jetbrains } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vizify",
  description: "Live playground for CSSV: Comma-Separated Styled Values",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html lang="en" className={`${geist.variable} ${jetbrains.variable} h-full`}>
      <body className="min-h-full flex flex-col font-sans antialiased">{children}</body>
      {gaId && <GoogleAnalytics gaId={gaId} />}
    </html>
  );
}
