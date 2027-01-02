import type { Metadata } from "next";
import { connection } from "next/server";
import Playground from "@/components/Playground";
import { getEditorThemes } from "@/lib/editor-themes";
import { loadResumeThemes } from "@/lib/resume/themes/load";
import { loadThemes } from "@/lib/table/themes/load";

export const metadata: Metadata = {
  title: "Online Resume Editor",
  description:
    "Edit resume content and design with a live preview, profession-focused starting points, customizable themes, and PDF export.",
  alternates: { canonical: "https://www.vizify.dev/editor" },
  openGraph: { url: "https://www.vizify.dev/editor" },
  robots: { index: false, follow: true },
};

// searchParams are read in the Server Component so Playground never needs
// useSearchParams() for guestProject / template — this removes the forced
// <Suspense> SSR skeleton flash on every /editor?guestProject=... refresh.
export default async function EditorPage({
  searchParams,
}: {
  searchParams: Promise<{
    guestProject?: string;
    template?: string;
    p?: string;
    guest?: string;
    profession?: string;
  }>;
}) {
  const { guestProject, template } = await searchParams;

  if (process.env.NODE_ENV === "development") {
    await connection();
    return (
      <Playground
        themes={loadThemes()}
        resumeThemes={loadResumeThemes()}
        initialGuestProjectId={guestProject ?? null}
        initialTemplate={template ?? null}
      />
    );
  }

  const { themes, resumeThemes } = await getEditorThemes();
  return (
    <Playground
      themes={themes}
      resumeThemes={resumeThemes}
      initialGuestProjectId={guestProject ?? null}
      initialTemplate={template ?? null}
    />
  );
}
