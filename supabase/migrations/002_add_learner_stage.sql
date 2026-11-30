-- Add optional learner_stage column for "years ahead" viral flex, Wave 2 cohort stats, and COPPA routing
alter table public.diagnostic_sessions
  add column if not exists learner_stage text null
  check (
    learner_stage is null
    or learner_stage in ('middle_school', 'high_school', 'college', 'self_taught')
  );

create index if not exists idx_diagnostic_sessions_learner_stage
  on public.diagnostic_sessions (learner_stage)
  where learner_stage is not null;
