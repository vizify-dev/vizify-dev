import type { TrackedJob, TrackedJobStatus } from "@/lib/tracker-types";

export type ReplyRateRow = {
  version: string;
  replies: number;
  total: number;
  rate: number;
};

type ReplyRateJob = Pick<TrackedJob, "resumeVersion" | "status" | "appliedOn" | "rejectionReason">;

function receivedReply(status: TrackedJobStatus, rejectionReason: TrackedJob["rejectionReason"]) {
  return (
    status === "interviewing" ||
    status === "offer" ||
    (status === "rejected" && rejectionReason !== "No reply")
  );
}

export function getReplyRateByResumeVersion(jobs: readonly ReplyRateJob[]): ReplyRateRow[] {
  const groups = new Map<string, { replies: number; total: number }>();
  for (const job of jobs) {
    const isApplied =
      Boolean(job.appliedOn) || job.status === "interviewing" || job.status === "offer";
    if (!isApplied || job.status === "saved") continue;
    const version = job.resumeVersion.trim() || "Unlabeled resume";
    const row = groups.get(version) ?? { replies: 0, total: 0 };
    row.total += 1;
    if (receivedReply(job.status, job.rejectionReason)) row.replies += 1;
    groups.set(version, row);
  }
  return [...groups.entries()].map(([version, value]) => ({
    version,
    ...value,
    rate: value.total ? Math.round((value.replies / value.total) * 100) : 0,
  }));
}
