import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import StandaloneTailorPage from "@/components/simple-resume/StandaloneTailorPage";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";
import { listProjectsForUser, readProjectForUser } from "@/lib/project-server";
import { getEditorThemes } from "@/lib/editor-themes";
import { DEFAULT_RESUME_THEME_ID, resolveResumeThemeCss } from "@/lib/resume/resume";

export const metadata: Metadata = {
  title: "Resume Tailoring Workspace",
  description:
    "Signed-in workspace to compare a resume with a job description and review suggested changes before saving a tailored version.",
  alternates: { canonical: "/tailor" },
  robots: { index: false, follow: true },
};

type TailorPageProps = {
  searchParams: Promise<{ projectId?: string; jobId?: string }>;
};

export default function TailorPage({ searchParams }: TailorPageProps) {
  return (
    <Suspense fallback={<TailorPageFallback />}>
      <TailorPageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TailorPageContent({ searchParams }: TailorPageProps) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    redirect("/sign-in?next=%2Ftailor&returnTo=%2Ftailor&reason=tailor_requires_sign_in");
  }
  await connection();
  const user = await currentUser();
  const { projectId, jobId } = await searchParams;
  if (!user) {
    const params = new URLSearchParams({
      next:
        projectId || jobId
          ? `/tailor?${new URLSearchParams({ ...(projectId ? { projectId } : {}), ...(jobId ? { jobId } : {}) }).toString()}`
          : "/tailor",
      returnTo: "/tailor",
      reason: "tailor_requires_sign_in",
    });
    redirect(`/sign-in?${params.toString()}`);
  }

  const supabase = await createClient();
  const { data: trackedJob } = jobId
    ? await supabase
        .from("tracked_jobs")
        .select("role,company,location,job_url,job_description,resume_project_id")
        .eq("id", jobId)
        .eq("user_id", user.id)
        .maybeSingle()
    : { data: null };
  const resumeOptions = (await listProjectsForUser(user.id))
    .filter((item) => item.view === "resume")
    .map(({ id, name }) => ({ id, name }));
  const selectedProjectId = projectId ?? trackedJob?.resume_project_id ?? resumeOptions[0]?.id;
  const project = selectedProjectId ? await readProjectForUser(user.id, selectedProjectId) : null;
  const { resumeThemes } = await getEditorThemes();
  const fallbackCss = resolveResumeThemeCss(resumeThemes, DEFAULT_RESUME_THEME_ID, "");
  const resolvedProject =
    project?.view === "resume"
      ? { ...project, css: resolveResumeThemeCss(resumeThemes, project.themeId, project.css ?? "") }
      : null;

  return (
    <StandaloneTailorPage
      project={resolvedProject}
      fallbackCss={fallbackCss}
      resumeOptions={resumeOptions}
      initialJob={
        trackedJob
          ? {
              role: trackedJob.role,
              company: trackedJob.company,
              location: trackedJob.location,
              jobUrl: trackedJob.job_url,
              jobDescription: trackedJob.job_description,
            }
          : null
      }
    />
  );
}

function TailorPageFallback() {
  return (
    <main className="min-h-screen bg-[#f4f7f8]">
      <div className="h-16 border-b border-[#0b1220]/10 bg-[#eff7ff]" />
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="h-3 w-40 animate-pulse rounded bg-[#d8e4e0]" />
        <div className="mt-4 h-9 w-80 max-w-full animate-pulse rounded-lg bg-[#d8e4e0]" />
        <div className="mt-3 h-4 w-[min(38rem,100%)] animate-pulse rounded bg-[#e2ebe8]" />
        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(250px,.8fr)]">
          <div className="h-[460px] animate-pulse rounded-2xl border border-[#d3dfdc] bg-white" />
          <div className="space-y-4">
            <div className="h-36 animate-pulse rounded-2xl border border-[#d3dfdc] bg-white" />
            <div className="h-64 animate-pulse rounded-2xl border border-[#d3dfdc] bg-white" />
          </div>
        </div>
      </section>
    </main>
  );
}
