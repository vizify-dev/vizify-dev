import { FREE_LIMITS } from "@/lib/plans";

export type TrackedJobStatus = "saved" | "applied" | "interviewing" | "offer" | "rejected";

export type TrackedJob = {
  id: string;
  role: string;
  company: string;
  jobUrl: string | null;
  location: string;
  jobDescription: string;
  matchScore: number;
  missingSkills: string[];
  resumeProjectId: string | null;
  resumeVersion: string;
  status: TrackedJobStatus;
  appliedOn: string | null;
  nextStep: string;
  interviewRound: "HR" | "Technical" | "Final" | null;
  interviewDate: string | null;
  rejectionReason: "No reply" | "Skills gap" | "Experience" | "Unknown" | null;
  followUpSent: number;
  lastFollowUpAt: string | null;
  nextFollowUpDate: string | null;
  contactName: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export const FREE_TRACKED_JOB_LIMIT = FREE_LIMITS.maxTrackedJobs;
