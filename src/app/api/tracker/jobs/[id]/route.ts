import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";

const DATE = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const PatchSchema = z
  .object({
    status: z.enum(["saved", "applied", "interviewing", "offer", "rejected"]).optional(),
    interviewRound: z.enum(["HR", "Technical", "Final"]).nullable().optional(),
    interviewDate: DATE.nullable().optional(),
    rejectionReason: z
      .enum(["No reply", "Skills gap", "Experience", "Unknown"])
      .nullable()
      .optional(),
    nextFollowUpDate: DATE.nullable().optional(),
    contactName: z.string().trim().max(160).optional(),
    notes: z.string().max(4_000).optional(),
    action: z.enum(["mark_sent", "snooze"]).optional(),
    snoozeDays: z.number().int().min(1).max(30).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, "Choose a tracker update.")
  .refine(
    (value) => value.action !== "snooze" || value.snoozeDays !== undefined,
    "Choose how long to snooze.",
  );

function addDays(date: string, days: number) {
  const next = new Date(`${date}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to update your tracker." }, { status: 401 });
  const { id } = await params;
  const parsed = PatchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Choose a valid tracker update." }, { status: 400 });

  const supabase = await createClient();
  const { data: current, error: lookupError } = await supabase
    .from("tracked_jobs")
    .select(
      "status,applied_on,interview_round,interview_date,rejection_reason,follow_up_sent,last_follow_up_at,next_follow_up_date,next_step",
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (lookupError || !current)
    return Response.json({ error: "Could not find this tracker card." }, { status: 404 });

  const input = parsed.data;
  const update: Record<string, unknown> = {};
  const nextStatus = input.status ?? current.status;

  if (input.status && input.status !== current.status) {
    if (input.status === "saved") {
      update.applied_on = null;
      update.next_step = "Tailor & apply";
      update.next_follow_up_date = null;
    } else if (input.status === "applied") {
      const appliedOn = current.applied_on ?? todayUtc();
      update.applied_on = appliedOn;
      update.next_step = "Follow up in 7 days";
      update.next_follow_up_date = current.next_follow_up_date ?? addDays(appliedOn, 7);
    } else if (input.status === "interviewing") {
      if (!current.applied_on) update.applied_on = todayUtc();
      update.interview_round = null;
      update.interview_date = null;
      update.next_step = "Add interview details";
      update.next_follow_up_date = null;
    } else if (input.status === "offer") {
      if (!current.applied_on) update.applied_on = todayUtc();
      update.next_step = "Review offer";
      update.next_follow_up_date = null;
    } else {
      update.next_step = "Closed application";
      update.next_follow_up_date = null;
    }

    if (current.status === "interviewing" && input.status !== "interviewing") {
      update.interview_round = null;
      update.interview_date = null;
    }
    if (current.status === "rejected" && input.status !== "rejected")
      update.rejection_reason = null;
    if (input.status !== "rejected") update.rejection_reason = null;
  }

  if (input.interviewRound !== undefined) update.interview_round = input.interviewRound;
  if (input.interviewDate !== undefined) update.interview_date = input.interviewDate;
  if (input.rejectionReason !== undefined) update.rejection_reason = input.rejectionReason;
  if (input.nextFollowUpDate !== undefined) update.next_follow_up_date = input.nextFollowUpDate;
  if (input.contactName !== undefined) update.contact_name = input.contactName;
  if (input.notes !== undefined) update.notes = input.notes;

  if (nextStatus === "interviewing") {
    const round = input.interviewRound ?? current.interview_round;
    const date = input.interviewDate ?? current.interview_date;
    update.next_step = round && date ? `${round} round · ${date}` : "Add interview details";
    if (input.nextFollowUpDate === undefined)
      update.next_follow_up_date = date ? addDays(date, 1) : null;
  }

  if (input.action === "mark_sent") {
    const today = todayUtc();
    update.follow_up_sent = current.follow_up_sent + 1;
    update.last_follow_up_at = today;
    update.next_follow_up_date = addDays(today, 7);
    update.next_step = "Follow up again in 7 days";
  } else if (input.action === "snooze") {
    const date = addDays(current.next_follow_up_date ?? todayUtc(), input.snoozeDays!);
    update.next_follow_up_date = date;
    update.next_step = `Follow up on ${date}`;
  }

  const { data, error } = await supabase
    .from("tracked_jobs")
    .update({ ...update, ...(input.status ? { status: input.status } : {}) })
    .eq("id", id)
    .eq("user_id", user.id)
    .select(
      "id,status,applied_on,next_step,interview_round,interview_date,rejection_reason,follow_up_sent,last_follow_up_at,next_follow_up_date,contact_name,notes,updated_at",
    )
    .maybeSingle();
  if (error || !data)
    return Response.json({ error: "Could not update this tracker card." }, { status: 404 });
  return Response.json({
    id: data.id,
    status: data.status,
    appliedOn: data.applied_on,
    nextStep: data.next_step,
    interviewRound: data.interview_round,
    interviewDate: data.interview_date,
    rejectionReason: data.rejection_reason,
    followUpSent: data.follow_up_sent,
    lastFollowUpAt: data.last_follow_up_at,
    nextFollowUpDate: data.next_follow_up_date,
    contactName: data.contact_name,
    notes: data.notes,
    updatedAt: data.updated_at,
  });
}
