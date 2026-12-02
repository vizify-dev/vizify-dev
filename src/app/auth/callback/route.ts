import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextUrl(path: string | null, origin: string): URL {
  const fallback = new URL("/", origin);
  if (!path) return fallback;

  try {
    const destination = new URL(path, origin);
    return destination.origin === origin ? destination : fallback;
  } catch {
    return fallback;
  }
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(safeNextUrl(searchParams.get("next"), origin));
}
