"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export function useUser(initialUser?: User) {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const [user, setUser] = useState<User | null>(initialUser ?? null);
  const [loading, setLoading] = useState(initialUser === undefined && supabaseConfigured);

  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = createClient();
    let active = true;
    let authStateRevision = 0;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      authStateRevision += 1;
      setUser(session?.user ?? null);
      setLoading(false);
    });
    if (initialUser === undefined) {
      void supabase.auth.getUser().then(({ data }) => {
        if (!active || authStateRevision > 0) return;
        setUser(data.user);
        setLoading(false);
      });
    }
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [initialUser, supabaseConfigured]);

  return { user, loading };
}
