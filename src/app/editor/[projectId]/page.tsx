import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import Playground from "@/components/Playground";
import { EditorShellSkeleton } from "@/components/editor/EditorShellSkeleton";
import { getEditorThemes } from "@/lib/editor-themes";
import { ProjectReadError, readProjectForUser } from "@/lib/project-server";
import { currentUser } from "@/lib/session";
import { isViewEnabled } from "@/lib/features";
import type { CloudProject } from "@/lib/cloud";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectId: string }>;
}): Promise<Metadata> {
  const { projectId } = await params;
  return {
    title: "Resume Project",
    alternates: {
      canonical: `https://www.vizify.dev/editor/${encodeURIComponent(projectId)}`,
    },
    robots: { index: false, follow: false },
  };
}

async function ProjectEditorContent({ params }: { params: Promise<{ projectId: string }> }) {
  await connection();
  const { projectId } = await params;
  const next = `/editor/${encodeURIComponent(projectId)}`;
  const user = await currentUser();
  if (!user) {
    redirect(`/sign-in?next=${encodeURIComponent(next)}&returnTo=%2Feditor&reason=auth_required`);
  }

  let initialProject: CloudProject | null = null;
  let initialProjectError = "";
  try {
    initialProject = await readProjectForUser(user.id, projectId);
  } catch (error) {
    if (!(error instanceof ProjectReadError)) throw error;
    initialProjectError = error.message;
  }
  if (initialProject && !isViewEnabled(initialProject.view)) {
    initialProjectError = "This project uses a view that is currently unavailable.";
    initialProject = null;
  }
  if (!initialProject && !initialProjectError) notFound();

  const { themes, resumeThemes } = await getEditorThemes();

  return (
    <Playground
      themes={themes}
      resumeThemes={resumeThemes}
      projectId={projectId}
      initialProject={initialProject ?? undefined}
      initialProjectError={initialProjectError}
    />
  );
}

export default function ProjectEditorPage({ params }: { params: Promise<{ projectId: string }> }) {
  return (
    <Suspense fallback={<EditorShellSkeleton immediate />}>
      <ProjectEditorContent params={params} />
    </Suspense>
  );
}
