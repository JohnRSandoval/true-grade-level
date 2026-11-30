-- Spiky Diagnostic — Week 1 & Week 2 Supabase Schema
-- Run in Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

-- 1. Authoritative 48-Item Calibrated Bank (optional mirror of src/data/questions.json)
create table if not exists public.calibrated_questions (
  id text primary key,
  domain text not null check (
    domain in (
      'quantitative_math',
      'systems_and_cs',
      'verbal_and_rhetoric',
      'scientific_reasoning'
    )
  ),
  tier text not null check (tier in ('middle_school', 'high_school', 'college')),
  grade_equivalent text not null,
  sub_skill text not null,
  irt_difficulty double precision not null,
  irt_discrimination double precision not null,
  target_seconds integer not null,
  prompt text not null,
  options jsonb not null,
  correct_index integer not null check (correct_index between 0 and 3),
  explanation text not null,
  transfer_hook text not null,
  created_at timestamptz not null default now()
);

-- 2. Diagnostic Sessions (Shareable Spiky Mastery Profiles)
create table if not exists public.diagnostic_sessions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null default 'Anonymous Learner',
  mode text not null check (mode in ('sprint_12', 'deep_48')),
  challenged_by_slug text null,
  total_questions integer not null,
  correct_count integer not null,
  duration_seconds integer not null,
  spikiness_index double precision not null,
  overall_score integer not null,
  archetype_id text not null,
  archetype_title text not null,
  archetype_summary text not null,
  top_domain text not null,
  gap_domain text not null,
  domain_scores jsonb not null,
  transfer_bridges jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_diagnostic_sessions_slug
  on public.diagnostic_sessions (slug);

create index if not exists idx_diagnostic_sessions_challenged_by
  on public.diagnostic_sessions (challenged_by_slug)
  where challenged_by_slug is not null;

create index if not exists idx_diagnostic_sessions_created_at
  on public.diagnostic_sessions (created_at desc);

-- 3. Per-Item Adaptive Responses (IRT Telemetry & Calibration)
create table if not exists public.diagnostic_responses (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.diagnostic_sessions(id) on delete cascade,
  question_id text not null,
  domain text not null,
  selected_index integer not null,
  is_correct boolean not null,
  response_ms integer not null,
  irt_difficulty double precision not null,
  irt_discrimination double precision not null,
  theta_before double precision not null,
  theta_after double precision not null,
  step_index integer not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_diagnostic_responses_session_id
  on public.diagnostic_responses (session_id);

create index if not exists idx_diagnostic_responses_question_id
  on public.diagnostic_responses (question_id);

-- 4. Email-Gated Waitlist for the Full Learning Engine
create table if not exists public.waitlist_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  display_name text null,
  role text not null default 'student' check (role in ('student', 'parent', 'educator', 'builder')),
  session_slug text null,
  top_domain text null,
  gap_domain text null,
  spikiness_index double precision null,
  source text not null default 'result_blueprint_gate',
  created_at timestamptz not null default now()
);

create index if not exists idx_waitlist_signups_created_at
  on public.waitlist_signups (created_at desc);

-- Row Level Security (RLS)
alter table public.calibrated_questions enable row level security;
alter table public.diagnostic_sessions enable row level security;
alter table public.diagnostic_responses enable row level security;
alter table public.waitlist_signups enable row level security;

-- Public read of calibrated questions (metadata)
create policy "Public read calibrated questions"
  on public.calibrated_questions
  for select
  using (true);

-- Public read of shared diagnostic results (needed for /r/[slug], OG cards, and friend overlays)
create policy "Public read diagnostic sessions"
  on public.diagnostic_sessions
  for select
  using (true);

-- Allow anonymous diagnostic completion inserts
create policy "Public insert diagnostic sessions"
  on public.diagnostic_sessions
  for insert
  with check (true);

-- Public read of responses for session breakdown
create policy "Public read diagnostic responses"
  on public.diagnostic_responses
  for select
  using (true);

-- Allow anonymous response inserts
create policy "Public insert diagnostic responses"
  on public.diagnostic_responses
  for insert
  with check (true);

-- Waitlist: allow anyone to sign up, NEVER allow public SELECT of emails
create policy "Public insert waitlist signups"
  on public.waitlist_signups
  for insert
  with check (true);
