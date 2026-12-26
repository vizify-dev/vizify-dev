export function guestProjectLimitSignInHref(returnTo: string): string {
  const params = new URLSearchParams({
    next: "/dashboard",
    returnTo,
    intent: "new-project",
    reason: "project_limit_reached",
  });
  return `/sign-in?${params.toString()}`;
}
