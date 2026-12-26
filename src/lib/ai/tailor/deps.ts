import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { fetchJobPage } from "./job-fetch";
import { createLlmFromEnv } from "./llm";
import { tailorResume } from "./tailor";
import type { TailorDeps } from "./handler";
import { finishCreditSession, reserveCreditSession } from "@/lib/tailor/credits";

const admin = () =>
  createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

export function prodDeps(): TailorDeps {
  return {
    async reserveSession(userId, idempotencyKey) {
      return reserveCreditSession(userId, idempotencyKey);
    },
    async finishSession(userId, sessionId, succeeded) {
      return finishCreditSession(userId, sessionId, succeeded);
    },
    async getUser() {
      const sb = await createServerClient();
      const { data, error } = await sb.auth.getUser();
      if (error) throw error;
      return data.user ? { id: data.user.id } : null;
    },
    async loadProject(userId, id) {
      const { data, error } = await admin()
        .from("projects")
        .select("name,csv,css,theme_id")
        .eq("id", id)
        .eq("user_id", userId)
        .is("deleted_at", null)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    async saveVersion(userId, v) {
      const { data, error } = await admin()
        .from("projects")
        .insert({
          user_id: userId,
          name: v.name,
          view: "resume",
          csv: v.csv,
          css: v.css,
          theme_id: v.themeId,
        })
        .select("id,name")
        .single();
      if (error) throw error;
      return data;
    },
    fetchJob: (url) => fetchJobPage(url),
    tailor: (input) => tailorResume(input, { llm: createLlmFromEnv() }),
  };
}
