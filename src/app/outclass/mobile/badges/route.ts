import { getOutclassHost, getOutclassSession } from "@/lib/outclass/auth";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };
export async function GET() {
  const session = await getOutclassSession(await getOutclassHost());
  if (session.status !== "verified") return Response.json({ error: "Could not open this account." }, { headers, status: session.status === "signed-out" ? 401 : 503 });
  if (!session.learnerId) return Response.json({ error: "Open a learner profile to see its badges." }, { headers, status: 403 });
  const [definitions, owned, profile] = await Promise.all([
    session.database.from("outclass_achievements").select("id,title,description,rarity").order("title"),
    session.database.from("outclass_user_achievements").select("achievement_id,unlocked_at").eq("user_id", session.learnerId),
    session.database.from("outclass_profiles").select("xp").eq("user_id", session.learnerId).maybeSingle(),
  ]);
  if (definitions.error || owned.error || profile.error) return Response.json({ error: "Badges could not be loaded." }, { headers, status: 503 });
  const unlocked = new Map(owned.data.map(row => [row.achievement_id, row.unlocked_at]));
  return Response.json({ xp: profile.data?.xp ?? 0, badges: definitions.data.map(badge => ({ ...badge, unlockedAt: unlocked.get(badge.id) ?? null })) }, { headers });
}
