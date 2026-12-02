import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, OutclassWidget } from "../types";

export type LessonRunRow = {
  id: string;
  user_id: string;
  source_node_id: string;
  target_node_id: string;
  widget: OutclassWidget;
  bank_item_id: string | null;
  payload_json: Json;
  state_json: Json;
  stage: number;
  version: number;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

type RequiredRunFields = "user_id" | "source_node_id" | "target_node_id" | "widget" | "payload_json";

type LessonDatabase = {
  public: Omit<Database["public"], "Tables" | "Functions"> & {
    Tables: Database["public"]["Tables"] & {
      outclass_lesson_runs: {
        Row: LessonRunRow;
        Insert: Pick<LessonRunRow, RequiredRunFields> & Partial<Omit<LessonRunRow, RequiredRunFields>>;
        Update: Partial<LessonRunRow>;
        Relationships: [];
      };
    };
    Functions: Database["public"]["Functions"] & {
      outclass_finish_lesson: {
        Args: {
          learner_id: string;
          run_id: string;
          expected_version: number;
          passed: boolean;
          feedback: Json;
        };
        Returns: boolean;
      };
    };
  };
};

export function lessonDatabase(admin: SupabaseClient<Database>): SupabaseClient<LessonDatabase> {
  // Queries below use exactly the additions from migration 010.
  return admin as unknown as SupabaseClient<LessonDatabase>;
}
