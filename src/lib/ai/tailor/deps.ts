import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { fetchJobPage } from "./job-fetch";
import { createLlmFromEnv, createChatLlmFromEnv } from "./llm";
import { chatTurn } from "./chat";
import { tailorResume } from "./tailor";
import type { TailorDeps } from "./handler";
import type { ChatDeps } from "./chat-handler";

const admin = () =>
  createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

export function prodDeps(): TailorDeps {
  const llm = createLlmFromEnv();
  return {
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
    async consumeCredit(userId) {
      const { data, error } = await admin().rpc("consume_ai_credit", { p_user: userId });
      if (error) throw error;
      return data as number | null;
    },
    async refundCredit(userId) {
      const { error } = await admin().rpc("refund_ai_credit", { p_user: userId });
      if (error) throw error;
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
    tailor: (input) => tailorResume(input, { llm }),
  };
}

export function prodChatDeps(): ChatDeps {
  const base = prodDeps();
  const llm = createChatLlmFromEnv();
  return { ...base, chat: (input) => chatTurn(input, { llm }) };
}
