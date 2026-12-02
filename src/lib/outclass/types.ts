import type { DailyBridgeGoal } from "./daily-goal";
import type { BadgeRarity } from "./badges";
import type { ItemFlagReason, ItemFlagTarget } from "./item-flags";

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
  daily_bridge_goal: DailyBridgeGoal;
  xp: number;
  streak_days: number;
  last_active_date: string | null;
  learning_velocity: number;
  avg_days_to_mastery: number | null;
  parent_email: string | null;
  guardian_verified_at: string | null;
  imported_subject_priors: Json | null;
  imported_result_slug: string | null;
  imported_result_at: string | null;
  imported_result_signup: boolean;
  acquisition_source: string | null;
  acquisition_meta: Json | null;
  showcase_badge_ids: string[] | null;
  account_role: "learner" | "guardian";
  guardian_pin_hash: string | null;
};

export type OutclassChildProfile = {
  id: string;
  guardian_user_id: string;
  display_name: string;
  avatar_color: "mint" | "lavender" | "blue" | "mango";
  school_status: OutclassSchoolStatus;
  current_grade: number;
  primary_goal: OutclassPrimaryGoal;
  focus_subjects: OutclassSubjectId[];
  daily_goal_target: DailyBridgeGoal;
  xp: number;
  streak_days: number;
  learning_velocity: number;
  under_13: boolean;
  created_at: string;
};

export type OutclassSubject = { id: string; title: string; sort_order: number };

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
  duration_minutes: OutclassDiagnosticDuration | 3;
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
  flag_count: number;
  disabled_at: string | null;
  disabled_event_id: string | null;
  is_selectable: boolean;
  created_at: string;
};

export type OutclassItemFlag = {
  id: string;
  user_id: string;
  learner_id: string;
  item_id: string;
  skill_node_id: string;
  context: ItemFlagTarget["context"];
  activity_id: string;
  lesson_stage: number | null;
  reason: ItemFlagReason;
  note: string | null;
  resolved_at: string | null;
  resolution_id: string | null;
  created_at: string;
};

export type OutclassAchievement = { id: string; title: string; description: string; rarity: BadgeRarity };

export type OutclassUserAchievement = {
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
};

export type OutclassProgressEvent = {
  user_id: string;
  event_key: string;
  kind: "lesson" | "diagnostic" | "review" | "quick_verify";
  occurred_at: string;
  context: Json;
  xp_awarded: number;
  daily_goal_bonus_xp: number;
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
      outclass_child_profiles: Table<OutclassChildProfile, "id" | "guardian_user_id" | "display_name" | "avatar_color"
        | "school_status" | "current_grade" | "primary_goal" | "focus_subjects" | "daily_goal_target" | "under_13">;
      outclass_guardian_requests: Table<{
        id: string;
        token_hash: string;
        learner_id: string | null;
        parent_email: string;
        requested_at: string;
        expires_at: string;
        approved_at: string | null;
      }, "id" | "token_hash" | "parent_email">;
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
      outclass_item_flags: Table<OutclassItemFlag, "item_id" | "context" | "activity_id" | "reason", [
        Relationship<"outclass_item_flags_item_id_fkey", "item_id", "outclass_item_bank">,
        Relationship<"outclass_item_flags_skill_node_id_fkey", "skill_node_id", "outclass_skill_nodes">,
      ]>;
      outclass_achievements: Table<OutclassAchievement, "id" | "title" | "description">;
      outclass_user_achievements: Table<OutclassUserAchievement, "user_id" | "achievement_id", [
        Relationship<"outclass_user_achievements_achievement_id_fkey", "achievement_id", "outclass_achievements">,
      ]>;
      outclass_progress_events: Table<OutclassProgressEvent, "user_id" | "event_key" | "kind" | "xp_awarded" | "streak_days" | "streak_advanced">;
      outclass_public_maps: Table<{
        user_id: string; slug: string; grades: Json; peak_delta: Json; velocity: number; published_at: string;
      }, "user_id" | "grades" | "velocity">;
    };
    Views: Record<never, never>;
    Functions: {
      outclass_import_sprint: {
        Args: {
          learner_id: string; sprint_id: string; sprint_owner: string;
          school: OutclassSchoolStatus | null; grade: number | null; goal: OutclassPrimaryGoal | null;
          focus: OutclassSubjectId[]; from_signup: boolean; signup_started_at: string | null;
        };
        Returns: string;
      };
      outclass_admin_overview: { Args: Record<never, never>; Returns: Json };
      outclass_admin_recent_users: {
        Args: { search_term: string; sort_column: string; sort_direction: string; page_number: number; page_size: number };
        Returns: Json;
      };
      outclass_admin_flag_queue: { Args: { page_number: number; page_size: number }; Returns: Json };
      outclass_admin_moderate_item: {
        Args: { reviewer: string; bank_item: string; moderation_action: "dismiss" | "disable" };
        Returns: Json;
      };
      outclass_get_family_context: { Args: { account_id: string; account_session: string }; Returns: Json };
      outclass_save_guardian_account: {
        Args: { guardian_id: string; account_session: string; pin_hash: string }; Returns: boolean;
      };
      outclass_save_child_profile: {
        Args: {
          guardian_id: string; account_session: string; child_id: string | null; name: string; avatar: string;
          grade: number; goal: OutclassPrimaryGoal; subjects: OutclassSubjectId[]; daily_target: DailyBridgeGoal;
          child_under_13: boolean; consent_available: boolean; draft_id: string | null;
        };
        Returns: string;
      };
      outclass_switch_family_child: {
        Args: { guardian_id: string; account_session: string; child_id: string }; Returns: boolean;
      };
      outclass_take_guardian_unlock_attempt: {
        Args: { guardian_id: string; account_session: string }; Returns: Json;
      };
      outclass_unlock_family_session: {
        Args: { guardian_id: string; account_session: string; token: string }; Returns: boolean;
      };
      outclass_request_guardian_consent: {
        Args: { request_id: string; request_hash: string; guardian_email: string; existing_learner: string | null };
        Returns: boolean;
      };
      outclass_approve_guardian_consent: {
        Args: { request_hash: string; guardian_user: string };
        Returns: boolean;
      };
      outclass_take_generation_request: { Args: { learner_id: string }; Returns: boolean };
      outclass_claim_generation: { Args: { request_key: string; request_token: string }; Returns: boolean };
      outclass_release_generation: { Args: { request_key: string; request_token: string }; Returns: undefined };
      outclass_report_item: {
        Args: {
          reporter_id: string;
          learner_id: string;
          bank_item: string;
          activity: string;
          report_context: OutclassItemFlag["context"];
          report_reason: ItemFlagReason;
          report_note?: string;
          report_stage?: number;
        };
        Returns: boolean;
      };
      outclass_store_lesson_item: {
        Args: {
          source_node: string;
          target_node: string;
          lesson_widget: OutclassWidget;
          lesson_payload: Json;
          ai_generated: boolean;
        };
        Returns: string | null;
      };
      outclass_daily_bridge_progress: { Args: Record<never, never>; Returns: { completed: number; bonus_xp: number }[] };
      outclass_daily_bridge_progress_for: { Args: { learner_id: string }; Returns: { completed: number; bonus_xp: number }[] };
      outclass_publish_map: {
        Args: { learner_id: string; skill_grades: Json; best_delta: Json; skills_per_week: number };
        Returns: string | null;
      };
      outclass_get_public_map: { Args: { snapshot_slug: string }; Returns: Json };
      outclass_set_showcase_badge: { Args: { learner_id: string; badge_id: string; pinned: boolean }; Returns: string[] };
      outclass_record_acquisition: { Args: { learner_id: string; first_touch: Json }; Returns: undefined };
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
