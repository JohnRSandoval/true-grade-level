import type { NextRequest } from "next/server";
import { getOutclassAuthClient, getOutclassAuthOrigin, getOutclassHost } from "@/lib/outclass/auth";
import { isDailyBridgeGoal } from "@/lib/outclass/daily-goal";

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = await getOutclassAuthOrigin();
  if (!origin || new URL(origin).protocol !== request.nextUrl.protocol) {
    return reply({ error: "Invalid request origin." }, 403);
  }
  const supabase = await getOutclassAuthClient(await getOutclassHost());
  const auth = await supabase?.auth.getClaims();
  const userId = auth?.data?.claims.sub;
  if (!supabase || auth?.error || !userId) return reply({ error: "Sign in to change your daily goal." }, 401);

  const form = await request.formData().catch(() => null);
  const target = Number(form?.get("target"));
  if (!isDailyBridgeGoal(target)) return reply({ error: "Choose 1, 3, or 5 bridges." }, 400);

  const { error } = await supabase.from("outclass_profiles").update({ daily_bridge_goal: target })
    .eq("user_id", userId).select("daily_bridge_goal").single();
  if (error) return reply({ error: "Your daily goal couldn't be saved. Try again." }, 503);
  return reply({ target });
}
