import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/safe-next-path";
import {
  decodeOAuthRedirectCookie,
  OAUTH_NEXT_COOKIE,
  OAUTH_RETURN_TO_COOKIE,
} from "@/lib/oauth-redirect";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookies = new Map<string, string>(
    cookieHeader.split(";").map((part): [string, string] => {
      const separator = part.indexOf("=");
      return separator < 0
        ? [part.trim(), ""]
        : [part.slice(0, separator).trim(), part.slice(separator + 1).trim()];
    }),
  );
  const next =
    searchParams.get("next") ?? decodeOAuthRedirectCookie(cookies.get(OAUTH_NEXT_COOKIE));
  const returnTo =
    searchParams.get("returnTo") ?? decodeOAuthRedirectCookie(cookies.get(OAUTH_RETURN_TO_COOKIE));

  function clearRedirectCookies(response: NextResponse) {
    response.cookies.set(OAUTH_NEXT_COOKIE, "", { path: "/", maxAge: 0 });
    response.cookies.set(OAUTH_RETURN_TO_COOKIE, "", { path: "/", maxAge: 0 });
    return response;
  }

  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const signIn = new URL("/sign-in", origin);
      signIn.searchParams.set("error", "auth_callback_failed");
      signIn.searchParams.set("next", safeNextPath(next));
      if (returnTo) signIn.searchParams.set("returnTo", safeNextPath(returnTo));
      return clearRedirectCookies(NextResponse.redirect(signIn));
    }
  }
  const destination = new URL(safeNextPath(next), origin);
  destination.searchParams.set("guestDraft", "migrate");
  const response = NextResponse.redirect(destination);
  response.cookies.set("vizify_guest_draft_migration", "1", {
    path: "/",
    sameSite: "lax",
    maxAge: 300,
  });
  return clearRedirectCookies(response);
}
