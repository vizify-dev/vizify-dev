import { currentUser } from "@/lib/session";
import { getCreditBalance } from "@/lib/tailor/credits";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to check the Tailor quota." }, { status: 401 });
  try {
    const wallet = await getCreditBalance(user.id);
    return Response.json({ ...wallet, limit: 3, remaining: wallet.balance, unlimited: false });
  } catch (error) {
    console.error("Tailor quota lookup failed", error);
    return Response.json({ error: "Could not load the Tailor quota." }, { status: 503 });
  }
}
