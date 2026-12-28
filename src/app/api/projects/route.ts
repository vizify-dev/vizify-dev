import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";
import { canUseTheme, PROJECT_LIMIT } from "@/lib/plans";
import { ProjectInput, toApi } from "@/lib/projects";
import { cssKey, csvKey, isS3Configured, photoKey, putCss, putCsv, putPhoto } from "@/lib/s3";

const COLS = "id,name,view,csv,theme_id,updated_at";

export async function GET(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const view = new URL(req.url).searchParams.get("view");
  const supabase = await createClient();
  let query = supabase
    .from("projects")
    .select(COLS)
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .order("updated_at", { ascending: false });
  if (view) query = query.eq("view", view);

  const { data, error } = await query;
  if (error) {
    console.error("GET /api/projects failed", error);
    return Response.json({ error: "Failed" }, { status: 500 });
  }
  const projects = data.map(toApi);
  if (new URL(req.url).searchParams.get("includeQuota") === "1") {
    const limit = PROJECT_LIMIT[user.plan];
    return Response.json({
      projects,
      projectLimit: Number.isFinite(limit) ? limit : null,
    });
  }
  return Response.json(projects);
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = ProjectInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    console.error("project create: invalid input", parsed.error.flatten());
    return Response.json({ error: "Invalid input" }, { status: 400 });
  }
  const input = parsed.data;

  if (!canUseTheme(user.plan, input.themeId))
    return Response.json({ error: "Premium theme" }, { status: 403 });
  if (
    input.photo !== undefined &&
    input.photo !== "" &&
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(input.photo)
  ) {
    return Response.json({ error: "Invalid photo" }, { status: 400 });
  }
  if (input.photo && !isS3Configured()) {
    return Response.json({ error: "Photo storage is unavailable without S3." }, { status: 503 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: user.id,
      name: input.name,
      view: input.view,
      csv: input.csv,
      css: input.css,
      theme_id: input.themeId ?? null,
    })
    .select(COLS)
    .single();

  if (error?.message.includes("project_limit_reached"))
    return Response.json({ error: "Project limit reached" }, { status: 403 });
  if (error) {
    console.error("project create: insert failed", error);
    return Response.json({ error: "Failed" }, { status: 500 });
  }
  if (!isS3Configured()) {
    return Response.json({ ...toApi(data), css: input.css }, { status: 201 });
  }
  const key = csvKey(user.id, data.id);
  try {
    const csvUpload = putCsv(key, input.csv);
    const uploads = [putCss(cssKey(key), input.css)];
    if (input.photo) {
      const base64 = input.photo.slice("data:image/jpeg;base64,".length);
      uploads.push(putPhoto(photoKey(key), Buffer.from(base64, "base64")));
    }
    await Promise.all(uploads);
    const etag = await csvUpload;
    const { data: saved, error: syncError } = await supabase
      .from("projects")
      .update({
        s3_key: key,
        s3_etag: etag,
        synced_at: new Date().toISOString(),
      })
      .eq("id", data.id)
      .eq("user_id", user.id)
      .select(COLS)
      .single();
    if (syncError) throw syncError;
    return Response.json(toApi(saved), { status: 201 });
  } catch (e) {
    console.error("project create: S3 write failed", e);
    const { error: cleanupError } = await supabase
      .from("projects")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("user_id", user.id);
    if (cleanupError) console.error("project create: cleanup failed", cleanupError);
    return Response.json({ error: "Could not save project files" }, { status: 502 });
  }
}
