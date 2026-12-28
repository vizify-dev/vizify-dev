import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  currentUser: vi.fn(),
  createClient: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ currentUser: mocks.currentUser }));
vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient }));

import { POST } from "./route";

const projectId = "4fb0a962-1a3d-4dd1-8cea-a86539acd643";
const row = {
  id: "job-123",
  role: "Senior Frontend Engineer",
  company: "Northstar",
  job_url: "https://jobs.example.com/role/123",
  location: "Remote",
  job_description: "Build accessible product experiences with React and TypeScript.",
  match_score: 82,
  missing_skills: ["GraphQL"],
  resume_project_id: projectId,
  resume_version: "Northstar tailored resume",
  status: "saved",
  applied_on: null,
  next_step: "Tailor & apply",
  interview_round: null,
  interview_date: null,
  rejection_reason: null,
  follow_up_sent: 0,
  last_follow_up_at: null,
  next_follow_up_date: null,
  contact_name: "",
  notes: "",
  created_at: "2026-12-28T00:00:00.000Z",
  updated_at: "2026-12-28T00:00:00.000Z",
};

function request() {
  return new Request("http://localhost/api/tracker/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      role: row.role,
      company: row.company,
      jobUrl: row.job_url,
      location: row.location,
      jobDescription: row.job_description,
      matchScore: row.match_score,
      missingSkills: row.missing_skills,
      resumeProjectId: projectId,
      resumeVersion: row.resume_version,
    }),
  });
}

describe("POST /api/tracker/jobs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.currentUser.mockResolvedValue({ id: "user-1" });
    mocks.rpc.mockResolvedValue({ data: row.id, error: null });
    mocks.createClient.mockResolvedValue({
      from: () => {
        const query = {
          eq: () => query,
          is: () => query,
          maybeSingle: async () => ({ data: { id: projectId }, error: null }),
          single: async () => ({ data: row, error: null }),
        };
        return { select: () => query };
      },
      rpc: mocks.rpc,
    });
  });

  it("saves company, role, and resume version and returns the same record for duplicate saves", async () => {
    const first = await POST(request());
    const second = await POST(request());

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(await first.json()).toMatchObject({
      id: row.id,
      role: row.role,
      company: row.company,
      resumeProjectId: projectId,
      resumeVersion: row.resume_version,
    });
    expect(await second.json()).toMatchObject({ id: row.id, company: row.company });
    expect(mocks.rpc).toHaveBeenCalledTimes(2);
    expect(mocks.rpc.mock.calls[0]?.[0]).toBe("save_tracked_job");
    expect(mocks.rpc.mock.calls[0]?.[1]).toMatchObject({
      p_job_key: "https://jobs.example.com/role/123",
      p_role: row.role,
      p_company: row.company,
      p_resume_project_id: projectId,
      p_resume_version: row.resume_version,
    });
    expect(mocks.rpc.mock.calls[1]?.[1]).toMatchObject(mocks.rpc.mock.calls[0]?.[1]);
  });

  it("returns an error state when the database save fails", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: new Error("database unavailable") });
    const response = await POST(request());
    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toMatchObject({
      error: "Could not save this job to the tracker.",
    });
  });

  it("returns an upgrade state when the free tracker limit is reached", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    const response = await POST(request());
    expect(response.status).toBe(402);
    await expect(response.json()).resolves.toMatchObject({ code: "TRACKER_LIMIT" });
  });
});
