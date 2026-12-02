create table public.outclass_studio_assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.outclass_lesson_runs(id) on delete cascade,
  stage smallint not null check (stage between 2 and 4),
  passed boolean not null default true check (passed),
  created_at timestamptz not null default now(),
  unique (user_id, lesson_id, stage)
);

alter table public.outclass_studio_assessments enable row level security;
revoke all on table public.outclass_studio_assessments from public, anon, authenticated;
grant select on table public.outclass_studio_assessments to service_role;

create function public.outclass_record_studio_pass(learner_id uuid, lesson_id uuid, stage_number smallint)
returns uuid
language sql
security definer
set search_path = ''
as $$
  insert into public.outclass_studio_assessments (user_id, lesson_id, stage)
    select run.user_id, run.id, run.stage
    from public.outclass_lesson_runs as run
    where run.user_id = $1 and run.id = $2 and run.stage = $3
      and run.widget = 'studio_critique' and $3 between 2 and 4
    for share
  on conflict on constraint outclass_studio_assessments_user_id_lesson_id_stage_key
    do update set passed = true
  returning id;
$$;

revoke all on function public.outclass_record_studio_pass(uuid, uuid, smallint)
  from public, anon, authenticated;
grant execute on function public.outclass_record_studio_pass(uuid, uuid, smallint) to service_role;
