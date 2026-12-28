import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";

const FeedbackSchema = z
  .object({ rating: z.enum(["up", "down"]), note: z.string().trim().max(1_000).default("") })
  .strict();

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to send feedback." }, { status: 401 });
  const parsed = FeedbackSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Choose a rating and a short note." }, { status: 400 });

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("total_tailors_used")
    .eq("id", user.id)
    .maybeSingle();
  if ((profile?.total_tailors_used ?? 0) < 3) {
    return Response.json(
      { error: "Tailor feedback opens after three completed Tailor runs." },
      { status: 403 },
    );
  }

  const { error } = await supabase.from("tailor_feedback").upsert({
    user_id: user.id,
    rating: parsed.data.rating,
    note: parsed.data.note,
  });
  if (error) {
    console.error("Tailor feedback save failed", error);
    return Response.json({ error: "Could not save your feedback." }, { status: 500 });
  }
  return Response.json({ saved: true });
}
