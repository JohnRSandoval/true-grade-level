import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local",
  );
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const raw = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "src/data/questions.json"), "utf8"),
);

const rows = raw.questions.map((q) => ({
  id: q.id,
  domain: q.domain,
  tier: q.tier,
  grade_equivalent: q.gradeEquivalent,
  sub_skill: q.subSkill,
  irt_difficulty: q.irtDifficulty,
  irt_discrimination: q.irtDiscrimination,
  target_seconds: q.targetSeconds,
  prompt: q.prompt,
  options: q.options,
  correct_index: q.correctIndex,
  explanation: q.explanation,
  transfer_hook: q.transferHook,
}));

const { error } = await supabase
  .from("calibrated_questions")
  .upsert(rows, { onConflict: "id" });

if (error) {
  console.error("Failed to seed calibrated_questions:", error.message);
  process.exit(1);
}

const { count } = await supabase
  .from("calibrated_questions")
  .select("*", { count: "exact", head: true });

console.log(`Seeded ${rows.length} questions. Total rows in calibrated_questions: ${count}`);
