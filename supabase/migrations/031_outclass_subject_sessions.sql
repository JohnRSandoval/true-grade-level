-- Each learner may pause a mixed assessment and a focused assessment of
-- the same length independently. Existing sessions have no onlySubject key.
create unique index if not exists outclass_diagnostic_active_scope_idx
  on public.outclass_diagnostic_sessions (user_id, duration_minutes, (coalesce(runner_state->>'onlySubject', 'all')))
  where status = 'in_progress' and runner_state @> '{"version":1}'::jsonb;

-- Replace the old constraint only after the stronger scoped one is built.
drop index if exists public.outclass_diagnostic_active_duration_idx;
