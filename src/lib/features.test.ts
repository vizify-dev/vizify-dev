import { afterEach, describe, expect, it, vi } from "vitest";

describe("experimental resume features", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("keeps AI Tailor and ATS Observer disabled by default", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_AI_TAILOR", "false");
    vi.stubEnv("NEXT_PUBLIC_FEATURE_ATS_OBSERVER", "false");

    const features = await import("./features");

    expect(features.AI_TAILOR_ENABLED).toBe(false);
    expect(features.ATS_OBSERVER_ENABLED).toBe(false);
  });

  it("enables AI Tailor only when its flag is true", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_AI_TAILOR", "true");
    vi.stubEnv("NEXT_PUBLIC_FEATURE_ATS_OBSERVER", "false");

    const features = await import("./features");

    expect(features.AI_TAILOR_ENABLED).toBe(true);
    expect(features.ATS_OBSERVER_ENABLED).toBe(false);
  });

  it("enables ATS Observer only when its flag is true", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_AI_TAILOR", "false");
    vi.stubEnv("NEXT_PUBLIC_FEATURE_ATS_OBSERVER", "true");

    const features = await import("./features");

    expect(features.AI_TAILOR_ENABLED).toBe(false);
    expect(features.ATS_OBSERVER_ENABLED).toBe(true);
  });
});
