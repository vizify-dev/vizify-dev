import { makeTailorHandler } from "@/lib/ai/tailor/handler";
import { prodDeps } from "@/lib/ai/tailor/deps";

export const maxDuration = 60;

export const POST = (req: Request) => makeTailorHandler(prodDeps())(req);
