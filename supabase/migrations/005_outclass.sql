create type public.outclass_school_status as enum ('middle_school', 'high_school', 'college', 'out_of_school');
create type public.outclass_primary_goal as enum ('accelerate', 'fill_gaps', 'career_skills', 'curiosity');
create type public.outclass_skill_tier as enum ('middle_school', 'high_school', 'college');
create type public.outclass_mastery_status as enum ('unmapped', 'gap', 'in_progress', 'mastered');
create type public.outclass_diagnostic_status as enum ('in_progress', 'completed', 'abandoned');
create type public.outclass_widget as enum ('visual_bridge', 'code_sandbox', 'studio_critique');
create type public.outclass_item_type as enum ('mcq', 'visual_bridge', 'code_sandbox', 'studio_critique');

create table public.outclass_subjects (
  id text primary key,
  title text not null,
  sort_order smallint not null unique check (sort_order > 0)
);

create table public.outclass_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  school_status public.outclass_school_status,
  current_grade smallint check (current_grade between 6 and 16),
  primary_goal public.outclass_primary_goal,
  focus_subjects text[] not null default '{}'
    check (focus_subjects <@ array['reading', 'writing', 'math', 'science', 'engineering', 'arts']::text[]),
  xp integer not null default 0 check (xp >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  last_active_date date,
  learning_velocity numeric not null default 0 check (learning_velocity >= 0),
  parent_email text
);

create table public.outclass_skill_nodes (
  id uuid primary key default gen_random_uuid(),
  subject_id text not null references public.outclass_subjects (id),
  slug text not null unique,
  title text not null,
  tier public.outclass_skill_tier not null,
  grade_equivalent numeric not null check (grade_equivalent between 6 and 16),
  irt_difficulty numeric not null,
  prerequisite_ids uuid[] not null default '{}'
    check (array_position(prerequisite_ids, null) is null and not (id = any (prerequisite_ids)))
);

create index outclass_skill_nodes_subject_idx on public.outclass_skill_nodes (subject_id, tier);

create table public.outclass_transfer_edges (
  source_node_id uuid not null references public.outclass_skill_nodes (id),
  target_node_id uuid not null references public.outclass_skill_nodes (id),
  bridge_concept text not null,
  recommended_widget public.outclass_widget not null,
  primary key (source_node_id, target_node_id),
  check (source_node_id <> target_node_id)
);

create index outclass_transfer_edges_target_idx on public.outclass_transfer_edges (target_node_id);

create table public.outclass_user_skill_states (
  user_id uuid not null references auth.users (id) on delete cascade,
  skill_node_id uuid not null references public.outclass_skill_nodes (id),
  mastery_prob numeric not null default 0 check (mastery_prob between 0 and 1),
  irt_theta numeric not null default 0,
  status public.outclass_mastery_status not null default 'unmapped',
  next_review_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, skill_node_id)
);

create index outclass_user_skill_states_review_idx
  on public.outclass_user_skill_states (user_id, next_review_at)
  where next_review_at is not null;

create index outclass_user_skill_states_node_idx on public.outclass_user_skill_states (skill_node_id);

create table public.outclass_diagnostic_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  duration_minutes smallint not null check (duration_minutes in (10, 15, 30, 60)),
  status public.outclass_diagnostic_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  completed_at timestamptz check (completed_at >= started_at),
  responses_json jsonb not null default '[]' check (jsonb_typeof(responses_json) = 'array'),
  subject_scores_json jsonb not null default '{}' check (jsonb_typeof(subject_scores_json) = 'object'),
  check (status <> 'completed' or completed_at is not null)
);

create index outclass_diagnostic_sessions_user_idx
  on public.outclass_diagnostic_sessions (user_id, started_at desc);

create table public.outclass_item_bank (
  id uuid primary key default gen_random_uuid(),
  skill_node_id uuid not null references public.outclass_skill_nodes (id),
  source_strength_node_id uuid references public.outclass_skill_nodes (id),
  item_type public.outclass_item_type not null,
  difficulty numeric not null,
  payload_json jsonb not null check (jsonb_typeof(payload_json) = 'object'),
  is_ai_generated boolean not null default false,
  created_at timestamptz not null default now()
);

create index outclass_item_bank_skill_idx on public.outclass_item_bank (skill_node_id, item_type, difficulty);
create index outclass_item_bank_strength_idx on public.outclass_item_bank (source_strength_node_id)
  where source_strength_node_id is not null;

create table public.outclass_achievements (
  id text primary key,
  title text not null,
  description text not null
);

create table public.outclass_user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null references public.outclass_achievements (id),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create index outclass_user_achievements_definition_idx on public.outclass_user_achievements (achievement_id);

alter table public.outclass_profiles enable row level security;
alter table public.outclass_subjects enable row level security;
alter table public.outclass_skill_nodes enable row level security;
alter table public.outclass_transfer_edges enable row level security;
alter table public.outclass_user_skill_states enable row level security;
alter table public.outclass_diagnostic_sessions enable row level security;
alter table public.outclass_item_bank enable row level security;
alter table public.outclass_achievements enable row level security;
alter table public.outclass_user_achievements enable row level security;

revoke all on table
  public.outclass_profiles, public.outclass_subjects, public.outclass_skill_nodes,
  public.outclass_transfer_edges, public.outclass_user_skill_states, public.outclass_diagnostic_sessions,
  public.outclass_item_bank, public.outclass_achievements, public.outclass_user_achievements
  from public, anon, authenticated;

grant select, insert, update, delete on table
  public.outclass_profiles, public.outclass_subjects, public.outclass_skill_nodes,
  public.outclass_transfer_edges, public.outclass_user_skill_states, public.outclass_diagnostic_sessions,
  public.outclass_item_bank, public.outclass_achievements, public.outclass_user_achievements
  to service_role;

grant select on table
  public.outclass_profiles, public.outclass_subjects, public.outclass_skill_nodes,
  public.outclass_transfer_edges, public.outclass_user_skill_states, public.outclass_diagnostic_sessions,
  public.outclass_achievements, public.outclass_user_achievements
  to authenticated;

-- Learners can edit their own onboarding fields. Scoring and unlocks use trusted server credentials.
grant insert (user_id, display_name, school_status, current_grade, primary_goal, focus_subjects, parent_email)
  on public.outclass_profiles to authenticated;
grant update (display_name, school_status, current_grade, primary_goal, focus_subjects, parent_email)
  on public.outclass_profiles to authenticated;

create policy outclass_profiles_read_own on public.outclass_profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy outclass_profiles_insert_own on public.outclass_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy outclass_profiles_update_own on public.outclass_profiles
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy outclass_skill_states_read_own on public.outclass_user_skill_states
  for select to authenticated using ((select auth.uid()) = user_id);
create policy outclass_diagnostic_sessions_read_own on public.outclass_diagnostic_sessions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy outclass_user_achievements_read_own on public.outclass_user_achievements
  for select to authenticated using ((select auth.uid()) = user_id);

create policy outclass_subjects_read on public.outclass_subjects
  for select to authenticated using (true);
create policy outclass_skill_nodes_read on public.outclass_skill_nodes
  for select to authenticated using (true);
create policy outclass_transfer_edges_read on public.outclass_transfer_edges
  for select to authenticated using (true);
create policy outclass_achievements_read on public.outclass_achievements
  for select to authenticated using (true);

-- Item payloads can contain answers and rubrics. The server selects and sanitizes items for clients.
