import { makeApplyHandler } from "@/lib/ai/tailor/chat-handler";
import { prodDeps } from "@/lib/ai/tailor/deps";

export const POST = (req: Request) => makeApplyHandler(prodDeps())(req);
