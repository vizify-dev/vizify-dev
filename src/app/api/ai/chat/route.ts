import { getChatSession, makeChatHandler } from "@/lib/ai/tailor/chat-handler";
import { prodChatDeps } from "@/lib/ai/tailor/chat-deps";

export const maxDuration = 60;

export const POST = (req: Request) => makeChatHandler(prodChatDeps())(req);
export const GET = (req: Request) => {
  const deps = prodChatDeps();
  return getChatSession(req, deps.getUser);
};
