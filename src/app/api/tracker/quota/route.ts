import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";
import { FREE_TRACKED_JOB_LIMIT } from "@/lib/tracker-types";

export async function GET() {
  const user = await currentUser();
  if (!user)
    return Response.json({ error: "Sign in to check your tracker limit." }, { status: 401 });
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("tracked_jobs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (error)
    return Response.json({ error: "Could not check your tracker limit." }, { status: 503 });
  const used = count ?? 0;
  const unlimited = user.plan === "pro";
  return Response.json({
    limit: unlimited ? null : FREE_TRACKED_JOB_LIMIT,
    used,
    remaining: unlimited ? null : Math.max(0, FREE_TRACKED_JOB_LIMIT - used),
    unlimited,
  });
}
