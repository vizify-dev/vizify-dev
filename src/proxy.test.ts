import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

describe("proxy OAuth fallback", () => {
  it("forwards root OAuth codes through the auth callback", async () => {
    const response = await proxy(
      new NextRequest("https://www.vizify.dev/?code=one-time-auth-code"),
    );

    expect(response.headers.get("location")).toBe(
      "https://www.vizify.dev/auth/callback?code=one-time-auth-code",
    );
  });
});
