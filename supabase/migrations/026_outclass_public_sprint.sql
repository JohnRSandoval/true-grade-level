-- Anonymous sprints keep assigned questions and submitted choices private.
-- Public links resolve through the server to an explicitly shared summary.
create table public.outclass_sprint_attempts (
  id uuid primary key,
  owner_hash text not null check (owner_hash ~ '^[0-9a-f]{64}$'),
  schema_version smallint not null default 2 check (schema_version = 2),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  completed_at timestamptz,
  version integer not null default 0 check (version >= 0),
  state jsonb not null check (jsonb_typeof(state) = 'object'),
  result_json jsonb check (jsonb_typeof(result_json) = 'object'),
  share_token text unique check (share_token ~ '^sprint_[A-Za-z0-9_-]{32}$'),
  public_snapshot jsonb check (jsonb_typeof(public_snapshot) = 'object'),
  check ((completed_at is null) = (result_json is null)),
  check ((share_token is null) = (public_snapshot is null)),
  check (share_token is null or completed_at is not null)
);

create unique index outclass_sprint_one_open
  on public.outclass_sprint_attempts (owner_hash) where completed_at is null;
create index outclass_sprint_cohort_idx on public.outclass_sprint_attempts (created_at);

alter table public.outclass_sprint_attempts enable row level security;
revoke all on table public.outclass_sprint_attempts from public, anon, authenticated;
grant select, insert, update on table public.outclass_sprint_attempts to service_role;
