export type LlmFn = (p: {
  system: string;
  user: string;
  jsonMode?: boolean;
  jsonSchema?: unknown;
}) => Promise<string>;
export type ChatMessage = { role: "user" | "assistant"; content: string };
export type ChatLlmFn = (p: {
  system: string;
  messages: ChatMessage[];
  jsonMode?: boolean;
  jsonSchema?: unknown;
}) => Promise<string>;

export class LlmError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "LlmError";
  }
}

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

function toClaudeJsonSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toClaudeJsonSchema);
  if (!value || typeof value !== "object") return value;
  const result: Record<string, unknown> = {};
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    if (
      [
        "maximum",
        "minimum",
        "exclusiveMaximum",
        "exclusiveMinimum",
        "multipleOf",
        "maxItems",
      ].includes(key)
    )
      continue;
    if (key === "minItems" && typeof child === "number" && child > 1) continue;
    result[key] = toClaudeJsonSchema(child);
  }
  return result;
}

export function createClaudeChat(o: ClaudeOpts): ChatLlmFn {
  const {
    apiKey,
    model = "claude-sonnet-5-6",
    baseUrl = "https://api.anthropic.com",
    fetchImpl = fetch,
    maxTokens = 8192,
  } = o;
  return async ({ system, messages, jsonMode, jsonSchema }) => {
    const requestSystem =
      jsonMode && !jsonSchema
        ? system + "\n\nReturn valid JSON only, without markdown fences or other text."
        : system;
    const body = JSON.stringify({
      model,
      max_tokens: maxTokens,
      system: requestSystem,
      messages,
      ...(jsonSchema
        ? {
            output_config: {
              format: { type: "json_schema", schema: toClaudeJsonSchema(jsonSchema) },
            },
          }
        : {}),
    });
    let lastError: LlmError | null = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      let response: Response;
      try {
        response = await fetchImpl(baseUrl.replace(/\/+$/, "") + "/v1/messages", {
          method: "POST",
          signal: AbortSignal.timeout(60_000),
          headers: {
            "content-type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2026-10-21",
          },
          body,
        });
      } catch (error) {
        lastError = new LlmError(
          "Claude request failed" + (error instanceof Error ? ": " + error.message : ""),
        );
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 800));
          continue;
        }
        throw lastError;
      }
      if (response.ok) {
        const data = (await response.json()) as {
          content?: { type: string; text?: string }[];
          stop_reason?: string;
        };
        if (data.stop_reason === "max_tokens") {
          throw new LlmError("Claude response was cut off at the output token limit.", 413);
        }
        const result = (data.content ?? [])
          .filter((block) => block.type === "text")
          .map((block) => block.text ?? "")
          .join("");
        if (!result) throw new LlmError("Claude returned no text");
        return result;
      }

      lastError = new LlmError(await providerErrorMessage(response, model), response.status);
      const retryable =
        response.status === 408 ||
        response.status === 429 ||
        [500, 502, 503, 504, 529].includes(response.status);
      if (!retryable || attempt === 1) throw lastError;
      const retryAfter = Number(response.headers.get("retry-after"));
      const waitMs =
        Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1_000, 2_000) : 800;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
    throw lastError ?? new LlmError("Claude request failed without a response.");
  };
}

export function createClaude(o: ClaudeOpts): LlmFn {
  const chat = createClaudeChat(o);
  return ({ system, user, jsonMode, jsonSchema }) =>
    chat({ system, messages: [{ role: "user", content: user }], jsonMode, jsonSchema });
}

/** Any OpenAI-compatible /chat/completions API (Groq, provider-compatible APIs, OpenRouter, Ollama, ...). */
export function createOpenAICompatChat(o: {
  apiKey: string;
  model: string;
  baseUrl: string;
  fetchImpl?: typeof fetch;
  maxTokens?: number;
}): ChatLlmFn {
  const { apiKey, model, fetchImpl = fetch, maxTokens = 4000 } = o;
  const baseUrl = o.baseUrl.replace(/\/+$/, "");
  return async ({ system, messages, jsonMode }) => {
    const res = await fetchImpl(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: AbortSignal.timeout(60_000),
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        messages: [{ role: "system", content: system }, ...messages],
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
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
  return ({ system, user, jsonMode, jsonSchema }) =>
    chat({ system, messages: [{ role: "user", content: user }], jsonMode, jsonSchema });
}

/** Native Anthropic Claude Messages API client with structured JSON output. */
export function createClaudeLlmFromEnv(
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): LlmFn {
  const apiKey = env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new LlmError("ANTHROPIC_API_KEY is not set");
  const chat = createClaudeChat({
    apiKey,
    model: env.ANTHROPIC_MODEL,
    fetchImpl,
  });
  return ({ system, user, jsonMode, jsonSchema }) =>
    chat({ system, messages: [{ role: "user", content: user }], jsonMode, jsonSchema });
}
