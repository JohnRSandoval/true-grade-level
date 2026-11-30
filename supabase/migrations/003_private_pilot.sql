-- Pilot attempts are private. Public share requests go through the server's
-- explicit snapshot lookup. Neither anonymous nor authenticated clients get direct table access.
do $$
declare
  legacy_policy record;
begin
  for legacy_policy in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public' and (tablename, policyname) in (
      ('calibrated_questions', 'Public read calibrated questions'),
      ('diagnostic_sessions', 'Public read diagnostic sessions'),
      ('diagnostic_sessions', 'Public insert diagnostic sessions'),
      ('diagnostic_responses', 'Public read diagnostic responses'),
      ('diagnostic_responses', 'Public insert diagnostic responses'),
      ('waitlist_signups', 'Public insert waitlist signups')
    )
  loop
    execute format(
      'alter policy %I on public.%I to service_role',
      legacy_policy.policyname, legacy_policy.tablename
    );
  end loop;
end $$;

revoke all on table public.calibrated_questions, public.diagnostic_sessions,
  public.diagnostic_responses, public.waitlist_signups from public, anon, authenticated;

create table public.pilot_attempts (
  id uuid primary key,
  owner_hash text not null,
  created_at timestamptz not null,
  completed_at timestamptz,
  version integer not null default 0,
  state jsonb not null,
  share_token text unique,
  public_snapshot jsonb,
  check ((share_token is null) = (public_snapshot is null))
);

create index pilot_attempts_owner_completed_idx
  on public.pilot_attempts (owner_hash, completed_at desc)
  where completed_at is not null;

alter table public.pilot_attempts enable row level security;
revoke all on table public.pilot_attempts from public, anon, authenticated;
grant select, insert, update, delete on table public.pilot_attempts to service_role;
grant select, insert, update, delete on table public.calibrated_questions,
  public.diagnostic_sessions, public.diagnostic_responses, public.waitlist_signups to service_role;
