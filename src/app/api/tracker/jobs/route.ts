import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";
import { FREE_TRACKED_JOB_LIMIT } from "@/lib/tracker-types";

const COLUMNS =
  "id,role,company,job_url,location,job_description,match_score,missing_skills,resume_project_id,resume_version,status,applied_on,next_step,interview_round,interview_date,rejection_reason,follow_up_sent,last_follow_up_at,next_follow_up_date,contact_name,notes,created_at,updated_at";

const toApi = (row: {
  id: string;
  role: string;
  company: string;
  job_url: string | null;
  location: string;
  job_description: string;
  match_score: number;
  missing_skills: unknown;
  resume_project_id: string | null;
  resume_version: string;
  status: string;
  applied_on: string | null;
  next_step: string;
  interview_round: "HR" | "Technical" | "Final" | null;
  interview_date: string | null;
  rejection_reason: "No reply" | "Skills gap" | "Experience" | "Unknown" | null;
  follow_up_sent: number;
  last_follow_up_at: string | null;
  next_follow_up_date: string | null;
  contact_name: string;
  notes: string;
  created_at: string;
  updated_at: string;
}) => ({
  id: row.id,
  role: row.role,
  company: row.company,
  jobUrl: row.job_url,
  location: row.location,
  jobDescription: row.job_description,
  matchScore: row.match_score,
  missingSkills: Array.isArray(row.missing_skills) ? row.missing_skills : [],
  resumeProjectId: row.resume_project_id,
  resumeVersion: row.resume_version,
  status: row.status,
  appliedOn: row.applied_on,
  nextStep: row.next_step,
  interviewRound: row.interview_round,
  interviewDate: row.interview_date,
  rejectionReason: row.rejection_reason,
  followUpSent: row.follow_up_sent,
  lastFollowUpAt: row.last_follow_up_at,
  nextFollowUpDate: row.next_follow_up_date,
  contactName: row.contact_name,
  notes: row.notes,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to open your tracker." }, { status: 401 });
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tracked_jobs")
    .select(COLUMNS)
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("Tracker jobs lookup failed", error);
    return Response.json({ error: "Could not load your tracker." }, { status: 500 });
  }
  return Response.json(data.map(toApi));
}

const SaveSchema = z
  .object({
    role: z.string().trim().min(1).max(160),
    company: z.string().trim().max(160).default(""),
    jobUrl: z.string().url().max(2_048).nullable().default(null),
    location: z.string().trim().max(160).default(""),
    jobDescription: z.string().trim().min(20).max(12_000),
    matchScore: z.number().int().min(0).max(100),
    missingSkills: z.array(z.string().trim().min(1).max(80)).max(20),
    resumeProjectId: z.string().uuid().nullable().default(null),
    resumeVersion: z.string().trim().max(100).default(""),
    status: z.enum(["saved", "applied", "interviewing", "offer", "rejected"]).optional(),
  })
  .strict();

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user)
    return Response.json({ error: "Sign in to save this job to your tracker." }, { status: 401 });
  const body = SaveSchema.safeParse(await request.json().catch(() => null));
  if (!body.success)
    return Response.json({ error: "The job tracker details are incomplete." }, { status: 400 });
  const input = body.data;
  const supabase = await createClient();
  if (input.resumeProjectId) {
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("id")
      .eq("id", input.resumeProjectId)
      .eq("user_id", user.id)
      .eq("view", "resume")
      .is("deleted_at", null)
      .maybeSingle();
    if (projectError || !project)
      return Response.json(
        { error: "The linked resume project could not be found." },
        { status: 404 },
      );
  }

  const keySource = input.jobUrl || `${input.role}\n${input.company}`;
  const jobKey = keySource.toLocaleLowerCase().replace(/\s+/g, " ").trim().slice(0, 2_000);
  const { data: savedId, error: saveError } = await supabase.rpc("save_tracked_job", {
    p_user: user.id,
    p_job_key: jobKey,
    p_role: input.role,
    p_company: input.company,
    p_job_url: input.jobUrl,
    p_location: input.location,
    p_job_description: input.jobDescription,
    p_match_score: input.matchScore,
    p_missing_skills: input.missingSkills,
    p_resume_project_id: input.resumeProjectId,
    p_resume_version: input.resumeVersion,
    p_status: input.status ?? null,
  });
  if (!saveError && !savedId) {
    return Response.json(
      {
        error: `Free accounts can track up to ${FREE_TRACKED_JOB_LIMIT} jobs. Upgrade for unlimited tracking.`,
        code: "TRACKER_LIMIT",
      },
      { status: 402 },
    );
  }
  if (saveError) {
    console.error("Tracker job save failed", saveError);
    return Response.json({ error: "Could not save this job to the tracker." }, { status: 500 });
  }
  const { data, error } = await supabase
    .from("tracked_jobs")
    .select(COLUMNS)
    .eq("id", savedId)
    .single();
  if (error) {
    console.error("Tracker job save failed", error);
    return Response.json({ error: "Could not save this job to the tracker." }, { status: 500 });
  }
  return Response.json(toApi(data), { status: 200 });
}
