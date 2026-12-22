export const OAUTH_NEXT_COOKIE = "vizify_oauth_next";
export const OAUTH_RETURN_TO_COOKIE = "vizify_oauth_return_to";

export function decodeOAuthRedirectCookie(value: string | undefined): string | null {
  if (!value) return null;

  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}
