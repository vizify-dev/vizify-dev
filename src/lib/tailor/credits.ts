import "server-only";
import { createClient as createAdminClient } from "@supabase/supabase-js";

function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase service credentials are not configured.");
  return createAdminClient(url, key, { auth: { persistSession: false } });
}

export type CreditReservation = {
  allowed: boolean;
  code?: string;
  sessionId?: string;
  balance: number;
  messagesRemaining?: number;
  created?: boolean;
  replay?: boolean;
  response?: Record<string, unknown>;
};

export async function getCreditBalance(userId: string) {
  const { data, error } = await admin()
    .from("profiles")
    .select("credit_balance,total_tailors_used")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return { balance: data?.credit_balance ?? 0, totalUsed: data?.total_tailors_used ?? 0 };
}

export async function reserveCreditSession(userId: string, key: string, ownKey = false) {
  const { data, error } = await admin().rpc("reserve_tailor_credit_session", {
    p_user: userId,
    p_idempotency_key: key,
    p_uses_own_key: ownKey,
  });
  if (error) throw error;
  return data as CreditReservation;
}

export async function finishCreditSession(userId: string, sessionId: string, succeeded: boolean) {
  const { data, error } = await admin().rpc("finish_tailor_credit_session", {
    p_user: userId,
    p_session: sessionId,
    p_succeeded: succeeded,
  });
  if (error) throw error;
  return data as number;
}

export async function reserveChatMessage(
  userId: string,
  sessionId: string,
  key: string,
  confirmExtra: boolean,
  ownKey: boolean,
  newSession: boolean,
) {
  const { data, error } = await admin().rpc("reserve_tailor_chat_message", {
    p_user: userId,
    p_session: sessionId,
    p_idempotency_key: key,
    p_confirm_extra_credit: confirmExtra,
    p_uses_own_key: ownKey,
    p_new_session: newSession,
  });
  if (error) throw error;
  return data as CreditReservation;
}

export async function completeChatMessage(
  userId: string,
  key: string,
  response: Record<string, unknown>,
) {
  const { error } = await admin().rpc("complete_tailor_chat_message", {
    p_user: userId,
    p_idempotency_key: key,
    p_response: response,
  });
  if (error) throw error;
}

export async function refundChatMessage(userId: string, key: string) {
  const { data, error } = await admin().rpc("refund_tailor_chat_message", {
    p_user: userId,
    p_idempotency_key: key,
  });
  if (error) throw error;
  return data as number;
}

export async function getCreditSession(userId: string, sessionId: string) {
  const { data, error } = await admin()
    .from("tailor_sessions")
    .select("id,status,message_allowance,messages_used")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.status === "refunded") return null;
  const wallet = await getCreditBalance(userId);
  return {
    sessionId: data.id,
    messagesRemaining: Math.max(0, data.message_allowance - data.messages_used),
    balance: wallet.balance,
  };
}
