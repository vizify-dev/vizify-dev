import { makeChatHandler } from "@/lib/ai/tailor/chat-handler";
import { prodChatDeps } from "@/lib/ai/tailor/deps";

export const maxDuration = 60;

export const POST = (req: Request) => makeChatHandler(prodChatDeps())(req);
