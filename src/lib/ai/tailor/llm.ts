export type LlmFn = (p: { system: string; user: string }) => Promise<string>;
export type ChatMessage = { role: "user" | "assistant"; content: string };
export type ChatLlmFn = (p: { system: string; messages: ChatMessage[] }) => Promise<string>;

export class LlmError extends Error {}

async function providerErrorMessage(res: Response, model: string): Promise<string> {
  const payload = (await res.json().catch(() => null)) as {
    error?: { code?: string | number; message?: string; status?: string };
  } | null;
  const detail = [payload?.error?.status, payload?.error?.code, payload?.error?.message]
    .filter((value) => value !== undefined && value !== "")
    .join(" ");
  return `LLM request failed (${res.status}) for model "${model}"${detail ? `: ${detail}` : ""}`;
}

type ClaudeOpts = {
  apiKey: string;
  model?: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  maxTokens?: number;
};

export function createClaudeChat(o: ClaudeOpts): ChatLlmFn {
  const {
    apiKey,
    model = "claude-sonnet-5-5",
    baseUrl = "https://api.anthropic.com",
    fetchImpl = fetch,
    maxTokens = 4000,
  } = o;
  return async ({ system, messages }) => {
    const res = await fetchImpl(`${baseUrl}/v1/messages`, {
      method: "POST",
      signal: AbortSignal.timeout(60_000),
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({ model, max_tokens: maxTokens, system, messages }),
    });
    if (!res.ok) throw new LlmError(await providerErrorMessage(res, model));
    const data = (await res.json()) as { content?: { type: string; text?: string }[] };
    const text = (data.content ?? [])
      .filter((b) => b.type === "text")
      .map((b) => b.text ?? "")
      .join("");
    if (!text) throw new LlmError("LLM returned no text");
    return text;
  };
}

export function createClaude(o: ClaudeOpts): LlmFn {
  const chat = createClaudeChat(o);
  return ({ system, user }) => chat({ system, messages: [{ role: "user", content: user }] });
}

/** Any OpenAI-compatible /chat/completions API (Groq, Gemini's OpenAI endpoint, OpenRouter, Ollama, ...). */
export function createOpenAICompatChat(o: {
  apiKey: string;
  model: string;
  baseUrl: string;
  fetchImpl?: typeof fetch;
  maxTokens?: number;
}): ChatLlmFn {
  const { apiKey, model, fetchImpl = fetch, maxTokens = 4000 } = o;
  const baseUrl = o.baseUrl.replace(/\/+$/, "");
  return async ({ system, messages }) => {
    const res = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(60_000),
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        messages: [{ role: "system", content: system }, ...messages],
      }),
    });
    if (!res.ok) throw new LlmError(await providerErrorMessage(res, model));
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? "";
    if (!text) throw new LlmError("LLM returned no text");
    return text;
  };
}

/** AI_PROVIDER=anthropic (default; ANTHROPIC_API_KEY) or openai-compatible (AI_API_KEY, AI_BASE_URL, AI_MODEL). */
export function createChatLlmFromEnv(
  env: Record<string, string | undefined> = process.env,
): ChatLlmFn {
  const provider = env.AI_PROVIDER ?? "anthropic";
  if (provider === "anthropic") {
    if (!env.ANTHROPIC_API_KEY) throw new LlmError("ANTHROPIC_API_KEY is not set");
    return createClaudeChat({ apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL });
  }
  if (provider === "openai-compatible") {
    const { AI_API_KEY: apiKey, AI_BASE_URL: baseUrl, AI_MODEL: model } = env;
    if (!apiKey || !baseUrl || !model)
      throw new LlmError("Set AI_API_KEY, AI_BASE_URL and AI_MODEL");
    return createOpenAICompatChat({ apiKey, baseUrl, model });
  }
  throw new LlmError(`Unknown AI_PROVIDER: ${provider}`);
}

export function createLlmFromEnv(env: Record<string, string | undefined> = process.env): LlmFn {
  const chat = createChatLlmFromEnv(env);
  return ({ system, user }) => chat({ system, messages: [{ role: "user", content: user }] });
}
