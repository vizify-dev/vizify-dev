import "server-only";

import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { LlmFn } from "@/lib/ai/tailor/llm";
import { analyzeJobPosting, JobAnalysisSchema, type JobAnalysis } from "@/lib/tailor/job-analysis";

const CACHE_VERSION = "job-analysis-claude-v1";
const inFlight = new Map<string, Promise<JobAnalysis>>();

function getCacheClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

function makeCacheKey(text: string, context: { title?: string; company?: string }) {
  const model = process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-5-6";
  const normalizedText = text.normalize("NFKC").replace(/\r\n?/g, "\n").trim();
  return createHash("sha256")
    .update(
      JSON.stringify([
        CACHE_VERSION,
        model,
        context.title?.trim() ?? "",
        context.company?.trim() ?? "",
        normalizedText,
      ]),
    )
    .digest("hex");
}

async function analyzeAndStore(
  cacheKey: string,
  text: string,
  context: { title?: string; company?: string },
  llm: LlmFn,
): Promise<JobAnalysis> {
  const client = getCacheClient();
  if (client) {
    try {
      const { data, error } = await client
        .from("tailor_job_analysis_cache")
        .select("analysis")
        .eq("cache_key", cacheKey)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        const cached = JobAnalysisSchema.safeParse(data.analysis);
        if (cached.success) return cached.data;
      }
    } catch (error) {
      if ((error as { code?: string } | null)?.code !== "PGRST205") {
        console.warn("Job analysis cache read failed; continuing without cache.", error);
      }
    }
  }

  const result = await analyzeJobPosting(text, context, llm);
  if (client) {
    try {
      const { error } = await client
        .from("tailor_job_analysis_cache")
        .upsert({ cache_key: cacheKey, analysis: result }, { onConflict: "cache_key" });
      if (error) throw error;
    } catch (error) {
      if ((error as { code?: string } | null)?.code !== "PGRST205") {
        console.warn("Job analysis cache write failed.", error);
      }
    }
  }
  return result;
}

export async function analyzeJobPostingWithCache(
  text: string,
  context: { title?: string; company?: string },
  llm: LlmFn,
): Promise<JobAnalysis> {
  const cacheKey = makeCacheKey(text, context);
  const pending = inFlight.get(cacheKey);
  if (pending) return pending;

  const task = analyzeAndStore(cacheKey, text, context, llm);
  inFlight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlight.delete(cacheKey);
  }
}
