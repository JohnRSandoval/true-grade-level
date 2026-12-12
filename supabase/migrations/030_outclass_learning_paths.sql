-- Personal preferences only. Learning evidence and rewards stay in their
-- existing ledgers, so editing or resuming a path never awards progress.
create table if not exists public.outclass_learning_paths (
  user_id uuid primary key references public.outclass_profiles (user_id) on delete cascade,
  target_node_id uuid not null references public.outclass_skill_nodes (id) on delete cascade,
  weekly_minutes smallint not null check (weekly_minutes in (20, 40, 60, 90)),
  started_at timestamptz not null default now()
);
create index if not exists outclass_learning_paths_target_idx
  on public.outclass_learning_paths (target_node_id);

alter table public.outclass_learning_paths enable row level security;
revoke all on public.outclass_learning_paths from public, anon, authenticated;
grant select on public.outclass_learning_paths to authenticated;
grant select, insert, update, delete on public.outclass_learning_paths to service_role;

-- As with progress events, children use a server-verified active learner ID.
-- A signed-in guardian never gets a direct grant on a child's preferences.
drop policy if exists outclass_learning_paths_read_own on public.outclass_learning_paths;
create policy outclass_learning_paths_read_own on public.outclass_learning_paths
  for select to authenticated using (user_id = (select auth.uid()));
