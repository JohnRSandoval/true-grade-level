export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type OutclassSubjectId = "reading" | "writing" | "math" | "science" | "engineering" | "arts";
export type OutclassSkillTier = "elementary" | "middle_school" | "high_school" | "college";
export type OutclassSchoolStatus = OutclassSkillTier | "out_of_school";
export type OutclassPrimaryGoal = "accelerate" | "fill_gaps" | "career_skills" | "curiosity";
export type OutclassMasteryStatus = "unmapped" | "gap" | "in_progress" | "mastered";
export type OutclassDiagnosticStatus = "in_progress" | "completed" | "abandoned";
export type OutclassWidget = "visual_bridge" | "code_sandbox" | "studio_critique";
export type OutclassItemType = "mcq" | OutclassWidget;
export type OutclassDiagnosticDuration = 10 | 15 | 30 | 60;

export type OutclassProfile = {
  user_id: string;
  display_name: string | null;
  school_status: OutclassSchoolStatus | null;
  current_grade: number | null;
  primary_goal: OutclassPrimaryGoal | null;
  focus_subjects: OutclassSubjectId[];
  xp: number;
  streak_days: number;
  last_active_date: string | null;
  learning_velocity: number;
  avg_days_to_mastery: number | null;
  parent_email: string | null;
  imported_subject_priors: Json | null;
};

export type OutclassSubject = { id: OutclassSubjectId; title: string; sort_order: number };

export type OutclassSkillNode = {
  id: string;
  subject_id: OutclassSubjectId;
  slug: string;
  title: string;
  tier: OutclassSkillTier;
  grade_equivalent: number;
  irt_difficulty: number;
  prerequisite_ids: string[];
};

export type OutclassTransferEdge = {
  source_node_id: string;
  target_node_id: string;
  bridge_concept: string;
  recommended_widget: OutclassWidget;
};

export type OutclassUserSkillState = {
  user_id: string;
  skill_node_id: string;
  mastery_prob: number;
  irt_theta: number;
  status: OutclassMasteryStatus;
  next_review_at: string | null;
  first_practiced_at: string | null;
  mastered_at: string | null;
  review_stage: number;
  updated_at: string;
};

export type OutclassDiagnosticSession = {
  id: string;
  user_id: string;
  duration_minutes: OutclassDiagnosticDuration;
  status: OutclassDiagnosticStatus;
  started_at: string;
  completed_at: string | null;
  responses_json: Json[];
  subject_scores_json: { [key: string]: Json | undefined };
  runner_revision: number;
  runner_state: { [key: string]: Json | undefined };
};

export type OutclassItem = {
  id: string;
  skill_node_id: string;
  source_strength_node_id: string | null;
  item_type: OutclassItemType;
  difficulty: number;
  payload_json: { [key: string]: Json | undefined };
  is_ai_generated: boolean;
  generation_key: string | null;
  created_at: string;
};

export type OutclassAchievement = { id: string; title: string; description: string };

export type OutclassUserAchievement = {
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
};

export type OutclassProgressEvent = {
  user_id: string;
  event_key: string;
  kind: "lesson" | "diagnostic" | "review";
  occurred_at: string;
  context: Json;
  xp_awarded: number;
  streak_days: number;
  streak_advanced: boolean;
  upgraded_skills: Json;
  grade_up_subjects: OutclassSubjectId[];
  earned_achievements: string[];
  observed_mastery_seconds: number[];
};

type Table<Row, Required extends keyof Row, Relationships extends object[] = []> = {
  Row: Row;
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>;
  Update: Partial<Row>;
  Relationships: Relationships;
};

type Relationship<Name extends string, Column extends string, Relation extends string> = {
  foreignKeyName: Name;
  columns: [Column];
  isOneToOne: false;
  referencedRelation: Relation;
  referencedColumns: ["id"];
};

export type Database = {
  public: {
    Tables: {
      outclass_profiles: Table<OutclassProfile, "user_id">;
      outclass_subjects: Table<OutclassSubject, keyof OutclassSubject>;
      outclass_skill_nodes: Table<
        OutclassSkillNode,
        "subject_id" | "slug" | "title" | "tier" | "grade_equivalent" | "irt_difficulty",
        [Relationship<"outclass_skill_nodes_subject_id_fkey", "subject_id", "outclass_subjects">]
      >;
      outclass_transfer_edges: Table<OutclassTransferEdge, keyof OutclassTransferEdge, [
        Relationship<"outclass_transfer_edges_source_node_id_fkey", "source_node_id", "outclass_skill_nodes">,
        Relationship<"outclass_transfer_edges_target_node_id_fkey", "target_node_id", "outclass_skill_nodes">,
      ]>;
      outclass_user_skill_states: Table<OutclassUserSkillState, "user_id" | "skill_node_id", [
        Relationship<"outclass_user_skill_states_skill_node_id_fkey", "skill_node_id", "outclass_skill_nodes">,
      ]>;
      outclass_diagnostic_sessions: Table<OutclassDiagnosticSession, "user_id" | "duration_minutes">;
      outclass_item_bank: Table<OutclassItem, "skill_node_id" | "item_type" | "difficulty" | "payload_json", [
        Relationship<"outclass_item_bank_skill_node_id_fkey", "skill_node_id", "outclass_skill_nodes">,
        Relationship<"outclass_item_bank_source_strength_node_id_fkey", "source_strength_node_id", "outclass_skill_nodes">,
      ]>;
      outclass_achievements: Table<OutclassAchievement, keyof OutclassAchievement>;
      outclass_user_achievements: Table<OutclassUserAchievement, "user_id" | "achievement_id", [
        Relationship<"outclass_user_achievements_achievement_id_fkey", "achievement_id", "outclass_achievements">,
      ]>;
      outclass_progress_events: Table<OutclassProgressEvent, "user_id" | "event_key" | "kind" | "xp_awarded" | "streak_days" | "streak_advanced">;
    };
    Views: Record<never, never>;
    Functions: {
      outclass_take_generation_request: { Args: { learner_id: string }; Returns: boolean };
      outclass_claim_generation: { Args: { request_key: string; request_token: string }; Returns: boolean };
      outclass_release_generation: { Args: { request_key: string; request_token: string }; Returns: undefined };
      outclass_record_progress: {
        Args: { learner_id: string; activity_key: string; activity_kind: string; results: Json; activity_context: Json };
        Returns: Json;
      };
      outclass_complete_diagnostic: {
        Args: {
          learner_id: string;
          session_id: string;
          expected_revision: number;
          final_state: Json;
          final_responses: Json;
          final_scores: Json;
          skill_results: Json;
        };
        Returns: boolean;
      };
    };
    Enums: {
      outclass_school_status: OutclassSchoolStatus;
      outclass_primary_goal: OutclassPrimaryGoal;
      outclass_skill_tier: OutclassSkillTier;
      outclass_mastery_status: OutclassMasteryStatus;
      outclass_diagnostic_status: OutclassDiagnosticStatus;
      outclass_widget: OutclassWidget;
      outclass_item_type: OutclassItemType;
    };
    CompositeTypes: Record<never, never>;
  };
};
