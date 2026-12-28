import { z } from "zod";
import { currentUser } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";

const FeedbackSchema = z
  .object({
    action: z.literal("feedback"),
    rating: z.enum(["up", "down"]),
    note: z.string().trim().max(500).default(""),
    theme: z.string().trim().max(120).default("default"),
    browser: z.string().trim().max(500).default("unknown"),
  })
  .strict();

const ClaimSchema = z.object({ action: z.literal("claim") }).strict();
const PromptActionSchema = z.object({ action: z.enum(["complete", "dismiss"]) }).strict();

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to save this preference." }, { status: 401 });
  const input = await request.json().catch(() => null);
  const claim = ClaimSchema.safeParse(input);
  const promptAction = PromptActionSchema.safeParse(input);
  const feedback = FeedbackSchema.safeParse(input);
  if (!claim.success && !promptAction.success && !feedback.success)
    return Response.json({ error: "The resume export request is invalid." }, { status: 400 });

  const supabase = await createClient();
  if (claim.success) {
    const { data, error } = await supabase.rpc("claim_resume_pdf_first_export", {
      p_user: user.id,
    });
    if (error) {
      console.error("Resume PDF first-export claim failed", error);
      return Response.json(
        { error: "Could not save the export prompt preference." },
        { status: 500 },
      );
    }
    return Response.json({ show: data === true });
  }
  if (promptAction.success) {
    const { error } = await supabase.rpc("resolve_resume_pdf_first_export_prompt", {
      p_user: user.id,
      p_action: promptAction.data.action,
    });
    if (error) {
      console.error("Resume PDF first-export prompt update failed", error);
      return Response.json(
        { error: "Could not save the export prompt preference." },
        { status: 500 },
      );
    }
    return Response.json({ saved: true });
  }
  if (!feedback.success)
    return Response.json({ error: "The resume export request is invalid." }, { status: 400 });

  const { error } = await supabase.rpc("save_resume_pdf_feedback", {
    p_user: user.id,
    p_rating: feedback.data.rating,
    p_note: feedback.data.note,
    p_theme: feedback.data.theme,
    p_browser: feedback.data.browser,
  });
  if (error) {
    console.error("Resume PDF feedback save failed", error);
    return Response.json({ error: "Could not save your feedback." }, { status: 500 });
  }
  return Response.json({ saved: true });
}
