import { createChatLlmFromEnv } from "./llm";
import { chatTurn } from "./chat";
import { prodDeps } from "./deps";
import type { ChatDeps } from "./chat-handler";

export function prodChatDeps(): ChatDeps {
  const base = prodDeps();
  return {
    ...base,
    chat: (input) =>
      chatTurn(input, {
        llm: input.apiKey
          ? createChatLlmFromEnv({
              ...process.env,
              AI_PROVIDER: "anthropic",
              ANTHROPIC_API_KEY: input.apiKey,
            })
          : createChatLlmFromEnv(),
      }),
  };
}
