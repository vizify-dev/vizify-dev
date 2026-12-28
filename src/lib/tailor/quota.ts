import "server-only";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { FREE_LIMITS, type Plan } from "@/lib/plans";

export const FREE_MONTHLY_TAILOR_LIMIT = FREE_LIMITS.monthlyTailors;

export type TailorQuota = {
  limit: number | null;
  used: number;
  remaining: number | null;
  unlimited: boolean;
  month: string;
  totalUsed: number;
};

export function currentQuotaMonth(date = new Date()): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase service credentials are not configured.");
  return createAdminClient(url, key, { auth: { persistSession: false } });
}

export async function getTailorQuota(userId: string, plan: Plan): Promise<TailorQuota> {
  const month = currentQuotaMonth();
  const { data, error } = await admin()
    .from("profiles")
    .select("tailor_month,monthly_tailors_used,total_tailors_used")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  const totalUsed = data?.total_tailors_used ?? 0;
  if (plan === "pro")
    return { limit: null, used: 0, remaining: null, unlimited: true, month, totalUsed };
  const used = data?.tailor_month === month ? (data.monthly_tailors_used ?? 0) : 0;
  return {
    limit: FREE_MONTHLY_TAILOR_LIMIT,
    used,
    remaining: Math.max(0, FREE_MONTHLY_TAILOR_LIMIT - used),
    unlimited: false,
    month,
    totalUsed,
  };
}

export async function consumeTailorQuota(userId: string, month = currentQuotaMonth()) {
  const { data, error } = await admin().rpc("consume_monthly_tailor", {
    p_user: userId,
    p_month: month,
    p_limit: FREE_MONTHLY_TAILOR_LIMIT,
  });
  if (error) throw error;
  return { allowed: data !== null, remaining: data as number | null };
}

export async function refundTailorQuota(userId: string, month: string) {
  const { error } = await admin().rpc("refund_monthly_tailor", { p_user: userId, p_month: month });
  if (error) throw error;
}
