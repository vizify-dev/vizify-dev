import { describe, expect, it } from "vitest";
import { getReplyRateByResumeVersion } from "./tracker-reply-rate";
import type { TrackedJob } from "./tracker-types";

function job(
  status: TrackedJob["status"],
  appliedOn: string | null,
  rejectionReason: TrackedJob["rejectionReason"] = null,
): Pick<TrackedJob, "resumeVersion" | "status" | "appliedOn" | "rejectionReason"> {
  return { resumeVersion: "Master", status, appliedOn, rejectionReason };
}

describe("getReplyRateByResumeVersion", () => {
  it("excludes saved jobs that have not been applied to", () => {
    expect(getReplyRateByResumeVersion([job("saved", null), job("saved", "2026-12-01")])).toEqual(
      [],
    );
  });

  it("counts applied jobs in the denominator without calling them replies", () => {
    expect(getReplyRateByResumeVersion([job("applied", "2026-12-01")])).toEqual([
      { version: "Master", replies: 0, total: 1, rate: 0 },
    ]);
  });

  it("counts interview and offer stages as replies", () => {
    expect(getReplyRateByResumeVersion([job("interviewing", null), job("offer", null)])).toEqual([
      { version: "Master", replies: 2, total: 2, rate: 100 },
    ]);
  });

  it("counts a rejected applied job as a reply unless it was marked no reply", () => {
    expect(
      getReplyRateByResumeVersion([
        job("rejected", "2026-12-01", "Experience"),
        job("rejected", "2026-12-02", "No reply"),
      ]),
    ).toEqual([{ version: "Master", replies: 1, total: 2, rate: 50 }]);
  });
});
