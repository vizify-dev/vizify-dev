import { createChatLlmFromEnv } from "./llm";
import { chatTurn } from "./chat";
import { prodDeps } from "./deps";
import type { ChatDeps } from "./chat-handler";

export function prodChatDeps(): ChatDeps {
  const base = prodDeps();
  const llm = createChatLlmFromEnv();
  return { ...base, chat: (input) => chatTurn(input, { llm }) };
}
