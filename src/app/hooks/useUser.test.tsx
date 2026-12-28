// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import type { User } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUser } from "./useUser";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  onAuthStateChange: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: mocks }),
}));

describe("useUser", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
    mocks.getUser.mockReset();
    mocks.onAuthStateChange.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not overwrite a signed-in auth event with a stale user lookup", async () => {
    let authCallback: ((event: string, session: { user: User } | null) => void) | undefined;
    let resolveGetUser: ((value: { data: { user: User | null } }) => void) | undefined;

    mocks.onAuthStateChange.mockImplementation((callback) => {
      authCallback = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    mocks.getUser.mockReturnValue(
      new Promise((resolve) => {
        resolveGetUser = resolve;
      }),
    );

    const user = { id: "signed-in-user" } as User;
    const { result } = renderHook(() => useUser());

    await act(async () => {
      authCallback?.("SIGNED_IN", { user });
    });
    expect(result.current).toEqual({ user, loading: false });

    await act(async () => {
      resolveGetUser?.({ data: { user: null } });
    });
    expect(result.current).toEqual({ user, loading: false });
  });

  it("validates the initial cached session before exposing its user", async () => {
    let authCallback: ((event: string, session: { user: User } | null) => void) | undefined;
    let resolveGetUser: ((value: { data: { user: User | null } }) => void) | undefined;

    mocks.onAuthStateChange.mockImplementation((callback) => {
      authCallback = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
    mocks.getUser.mockReturnValue(
      new Promise((resolve) => {
        resolveGetUser = resolve;
      }),
    );

    const staleUser = { id: "stale-user" } as User;
    const { result } = renderHook(() => useUser());

    await act(async () => {
      authCallback?.("INITIAL_SESSION", { user: staleUser });
    });
    expect(result.current).toEqual({ user: null, loading: true });

    await act(async () => {
      resolveGetUser?.({ data: { user: null } });
    });
    expect(result.current).toEqual({ user: null, loading: false });
  });

  it("uses a supplied user immediately without repeating the initial lookup", async () => {
    let authCallback: ((event: string, session: { user: User } | null) => void) | undefined;
    mocks.onAuthStateChange.mockImplementation((callback) => {
      authCallback = callback;
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });

    const user = { id: "already-loaded-user" } as User;
    const { result } = renderHook(() => useUser(user));

    expect(result.current).toEqual({ user, loading: false });
    expect(mocks.getUser).not.toHaveBeenCalled();

    await act(async () => {
      authCallback?.("SIGNED_OUT", null);
    });
    expect(result.current).toEqual({ user: null, loading: false });
  });
});
