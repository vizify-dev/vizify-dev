// Production wiring (Next.js + Supabase). Not unit-tested: adjust imports to your existing server clients.
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { fetchJobPage } from "./job-fetch";
import { createLlmFromEnv, createChatLlmFromEnv } from "./llm";
import { chatTurn } from "./chat";
import { tailorResume } from "./tailor";
import type { TailorDeps } from "./handler";
import type { ChatDeps } from "./chat-handler";

const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });

export function prodDeps(): TailorDeps {
  const llm = createLlmFromEnv();
  return {
    async getUser() {
      const jar = await cookies();
      const sb = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: { getAll: () => jar.getAll(), setAll() {} },
        },
      );
      const { data } = await sb.auth.getUser(); // validates the JWT with Supabase
      return data.user ? { id: data.user.id } : null;
    },
    async loadProject(userId, id) {
      const { data } = await admin()
        .from("projects")
        .select("name,csv,css,theme_id")
        .eq("id", id)
        .eq("user_id", userId)
        .maybeSingle();
      return data;
    },
    async consumeCredit(userId) {
      const { data, error } = await admin().rpc("consume_ai_credit", { p_user: userId });
      if (error) throw error;
      return data as number | null;
    },
    async refundCredit(userId) {
      await admin().rpc("refund_ai_credit", { p_user: userId });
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
