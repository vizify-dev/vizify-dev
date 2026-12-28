import type { Metadata } from "next";
import ResumeStartPage from "@/components/ResumeStartPage";

export const metadata: Metadata = {
  title: "Build Your Resume",
  description:
    "Upload your resume, choose a role template, or start fresh with Vizify's guided resume builder.",
  alternates: { canonical: "/start" },
  robots: { index: false, follow: true },
};

export default function StartPage() {
  return <ResumeStartPage />;
}
