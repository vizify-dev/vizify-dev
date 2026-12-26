import type { CloudProject } from "@/lib/cloud";
import { createClient } from "@/lib/supabase/server";
import { toApi } from "@/lib/projects";
import { cssKey, csvKey, getCsvIfExists, getCss, getPhoto, photoKey } from "@/lib/s3";

const COLS = "id,name,view,csv,css,theme_id,updated_at,s3_key,s3_etag";
const PROJECT_SUMMARY_COLS = "id,name,view,theme_id,updated_at";

export class ProjectReadError extends Error {
  constructor(
    message: string,
    readonly status: 500 | 502,
  ) {
    super(message);
    this.name = "ProjectReadError";
  }
}

export async function listProjectsForUser(userId: string): Promise<CloudProject[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(PROJECT_SUMMARY_COLS)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("project list: lookup failed", error);
    throw new ProjectReadError("Could not load projects", 500);
  }
  return data.map(toApi);
}

export async function readProjectForUser(
  userId: string,
  projectId: string,
): Promise<CloudProject | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .select(COLS)
    .eq("id", projectId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) {
    console.error("project: lookup failed", error);
    throw new ProjectReadError("Could not load project", 500);
  }
  if (!data) return null;

  // The project row keeps the current CSV/CSS as a fallback. Local and
  // preview deployments can therefore open saved projects without S3.
  if (!process.env.S3_BUCKET) {
    return {
      ...toApi(data),
      csv: data.csv,
      css: data.css,
      photo: null,
      etag: data.s3_etag,
    };
  }

  const key = data.s3_key ?? csvKey(userId, projectId);
  try {
    const [remoteCsv, remoteCss, photo] = await Promise.all([
      getCsvIfExists(key),
      getCss(cssKey(key)),
      getPhoto(photoKey(key)),
    ]);
    return {
      ...toApi(data),
      csv: remoteCsv?.text ?? data.csv,
      css: remoteCss ?? data.css,
      photo,
      etag: remoteCsv?.etag ?? data.s3_etag,
    };
  } catch (error) {
    console.error("project: S3 load failed", error);
    throw new ProjectReadError("Could not load project files", 502);
  }
}
