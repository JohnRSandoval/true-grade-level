import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, OutclassDiagnosticSession } from "./types";
import { diagnosticGrades } from "./dashboard";

type Session = Pick<OutclassDiagnosticSession, "subject_scores_json" | "completed_at">;

// Construct a current map without rewriting historical reports. Only actual
// measured grades participate, including kindergarten (0). Skips are neutral.
export function mergeMeasuredMaps(recent: Session, older: Session[]): Session {
  const merged = { ...recent.subject_scores_json };
  const grades = diagnosticGrades(recent);
  for (const session of older) {
    for (const [id, grade] of Object.entries(diagnosticGrades(session))) {
      if (grades[id] == null && grade != null) {
        grades[id] = grade;
        merged[id] = session.subject_scores_json[id];
      }
    }
  }
  return { completed_at: recent.completed_at, subject_scores_json: merged };
}

export async function latestMeasuredMap(db: SupabaseClient<Database>, learner: string, latest?: Session) {
  if (!latest) return;
  let map = latest;
  const size = 24;
  for (let offset = 0; Object.values(diagnosticGrades(map)).some(n => n == null); offset += size) {
    let data: Session[];
    try {
      const page = await db.from("outclass_diagnostic_sessions").select("completed_at,subject_scores_json")
        .eq("user_id", learner).eq("status", "completed").neq("duration_minutes", 3)
        .order("completed_at", { ascending: false }).order("id").range(offset, offset + size - 1);
      if (page.error) throw page.error;
      data = page.data;
    } catch {
      // Keep the newest successful pages. Database errors may include learner IDs.
      console.warn("Outclass could not load older assessments. Using available subject scores.");
      break;
    }
    map = mergeMeasuredMaps(map, data);
    if (data.length < size) break;
  }
  return map;
}
