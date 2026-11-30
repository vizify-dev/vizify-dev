import { notFound } from "next/navigation";
import SignIn from "@/components/SignIn";
import { AUTH_ENABLED } from "@/lib/features";

export default function Page() {
  // Accounts are behind a feature flag; without it the page (and its Supabase client) must not render.
  if (!AUTH_ENABLED) notFound();
  return <SignIn />;
}
