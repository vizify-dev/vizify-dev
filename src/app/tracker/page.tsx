import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import TrackerBoard from "@/components/TrackerBoard";
import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";
import type { TrackedJob } from "@/lib/tracker-types";

export const metadata: Metadata = {
  title: "Job Tracker",
  alternates: { canonical: "https://www.vizify.dev/tracker" },
  robots: { index: false, follow: false },
};

export default function TrackerPage() {
  return (
    <Suspense fallback={<TrackerPageFallback />}>
      <TrackerPageContent />
    </Suspense>
  );
}

async function TrackerPageContent() {
  await connection();
  const user = await currentUser();
  if (!user) redirect("/sign-in?next=%2Ftracker&reason=sign_in_required");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tracked_jobs")
    .select(
      "id,role,company,job_url,location,job_description,match_score,missing_skills,resume_project_id,resume_version,status,applied_on,next_step,interview_round,interview_date,rejection_reason,follow_up_sent,last_follow_up_at,next_follow_up_date,contact_name,notes,created_at,updated_at",
    )
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });
  const initialError = error
    ? "Could not load your job tracker. Refresh the page to try again."
    : "";
  const jobs: TrackedJob[] = (data ?? []).map((row) => ({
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
    status: row.status as TrackedJob["status"],
    appliedOn: row.applied_on,
    nextStep: row.next_step,
    interviewRound: row.interview_round as TrackedJob["interviewRound"],
    interviewDate: row.interview_date,
    rejectionReason: row.rejection_reason as TrackedJob["rejectionReason"],
    followUpSent: row.follow_up_sent,
    lastFollowUpAt: row.last_follow_up_at,
    nextFollowUpDate: row.next_follow_up_date,
    contactName: row.contact_name,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
  return (
    <TrackerBoard initialJobs={jobs} initialError={initialError} isPro={user.plan === "pro"} />
  );
}

function TrackerPageFallback() {
  return (
    <main className="min-h-screen bg-[#f4f7f8]">
      <div className="h-16 border-b border-[#0b1220]/10 bg-[#eff7ff]" />
      <section className="mx-auto max-w-[1440px] px-5 py-9 sm:px-8 lg:px-10">
        <div className="h-3 w-40 animate-pulse rounded bg-[#d8e4e0]" />
        <div className="mt-4 h-9 w-64 animate-pulse rounded-lg bg-[#d8e4e0]" />
        <div className="mt-3 h-4 w-[min(32rem,100%)] animate-pulse rounded bg-[#e2ebe8]" />
        <div className="mt-8 grid gap-4 xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, index) => (
            <div
              key={index}
              className="h-64 animate-pulse rounded-2xl border border-[#d3dfdc] bg-white"
            />
          ))}
        </div>
      </section>
    </main>
  );
}
