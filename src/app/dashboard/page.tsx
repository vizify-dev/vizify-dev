import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import Dashboard from "@/components/Dashboard";
import type { CloudProject } from "@/lib/cloud";
import { listProjectsForUser } from "@/lib/project-server";
import { DEFAULT_RESUME_THEME_ID } from "@/lib/resume/resume";
import { loadResumeThemes } from "@/lib/resume/themes/load";
import { currentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "My Resumes",
  alternates: { canonical: "https://www.vizify.dev/dashboard" },
  robots: { index: false, follow: false },
};

export const instant = false;

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  await connection();
  const { newProject, openGuestProject } = await searchParams;
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=%2Fdashboard&reason=sign_in_required");

  const resumeTheme = loadResumeThemes().find((theme) => theme.id === DEFAULT_RESUME_THEME_ID);
  let initialProjects: CloudProject[] | undefined;
  let initialLoadError = "";

  try {
    initialProjects = await listProjectsForUser(user.id);
  } catch (error) {
    initialProjects = [];
    initialLoadError = error instanceof Error ? error.message : "Could not load projects.";
  }

  return (
    <Dashboard
      defaultResumeCss={resumeTheme?.css ?? ""}
      defaultResumeThemeId={resumeTheme?.id ?? null}
      openNewProjectOnLoad={newProject === "1"}
      openGuestProjectId={typeof openGuestProject === "string" ? openGuestProject : null}
      initialUser={user.user}
      initialProjects={initialProjects}
      initialLoadError={initialLoadError}
    />
  );
}
