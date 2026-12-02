create table public.outclass_lesson_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  source_node_id uuid not null references public.outclass_skill_nodes (id),
  target_node_id uuid not null references public.outclass_skill_nodes (id),
  widget public.outclass_widget not null,
  bank_item_id uuid references public.outclass_item_bank (id) on delete set null,
  payload_json jsonb not null check (jsonb_typeof(payload_json) = 'object'),
  state_json jsonb not null default '{}' check (jsonb_typeof(state_json) = 'object'),
  stage smallint not null default 1 check (stage between 1 and 5),
  version integer not null default 0 check (version >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  check (source_node_id <> target_node_id),
  check ((stage = 5) = (completed_at is not null))
);

create unique index outclass_lesson_runs_one_active
  on public.outclass_lesson_runs (user_id, source_node_id, target_node_id, widget)
  where stage < 5;
create index outclass_lesson_runs_recent
  on public.outclass_lesson_runs (user_id, source_node_id, target_node_id, widget, created_at desc);

alter table public.outclass_lesson_runs enable row level security;
revoke all on public.outclass_lesson_runs from public, anon, authenticated;
grant select, insert, update on public.outclass_lesson_runs to service_role;

-- The API evaluates the answer. Lock the run and learner in one transaction to apply
-- Bayesian knowledge tracing and the progress receipt against the latest mastery.
create function public.outclass_finish_lesson(
  learner_id uuid, run_id uuid, expected_version integer, passed boolean, feedback jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  run public.outclass_lesson_runs%rowtype;
  previous public.outclass_user_skill_states%rowtype;
  probability numeric;
  observed boolean;
  new_status public.outclass_mastery_status;
  transfer_results jsonb;
begin
  if passed is null or jsonb_typeof(feedback) is distinct from 'object' then
    raise exception 'Invalid lesson result' using errcode = '22023';
  end if;

  select * into run from public.outclass_lesson_runs
    where id = run_id and user_id = learner_id and stage = 4 and version = expected_version
    for update;
  if not found then return false; end if;

  transfer_results := run.state_json->'transfer_results';
  if jsonb_typeof(transfer_results) is distinct from 'array' then
    raise exception 'First transfer check is missing' using errcode = '22023';
  end if;
  if jsonb_array_length(transfer_results) <> 1
    or jsonb_typeof(transfer_results->0) is distinct from 'boolean'
  then raise exception 'First transfer check is missing' using errcode = '22023'; end if;

  insert into public.outclass_profiles (user_id) values (learner_id) on conflict do nothing;
  perform 1 from public.outclass_profiles where user_id = learner_id for update;
  select * into previous from public.outclass_user_skill_states
    where user_id = learner_id and skill_node_id = run.target_node_id;
  probability := coalesce(previous.mastery_prob, 0.35);

  foreach observed in array array[(transfer_results->>0)::boolean, passed] loop
    -- Binary BKT observation with 25% guessing, 10% slipping, and 10% learning.
    if observed then
      probability := (0.90 * probability)
        / (0.90 * probability + 0.25 * (1 - probability));
    else
      probability := (0.10 * probability)
        / (0.10 * probability + 0.75 * (1 - probability));
    end if;
    probability := probability + (1 - probability) * 0.10;
  end loop;

  if previous.status = 'mastered' then
    probability := greatest(previous.mastery_prob, probability);
    new_status := 'mastered';
  else
    new_status := case when probability >= 0.85 then 'mastered'
      when probability >= 0.35 then 'in_progress' else 'gap' end;
  end if;

  perform public.outclass_record_progress(
    learner_id, 'lesson:' || run.id::text, 'lesson',
    jsonb_build_array(jsonb_build_object(
      'skill_node_id', run.target_node_id, 'mastery_prob', probability,
      'irt_theta', coalesce(previous.irt_theta, 0), 'status', new_status
    )),
    jsonb_build_object('source_node_id', run.source_node_id, 'run_id', run.id, 'widget', run.widget)
  );

  update public.outclass_lesson_runs
    set stage = 5, version = version + 1, updated_at = now(), completed_at = now(),
      state_json = state_json || jsonb_build_object(
        'transfer_results', transfer_results || jsonb_build_array(passed), 'feedback', feedback,
        'mastery_prob', probability, 'mastery_status', new_status
      )
    where id = run.id;
  return true;
end
$$;

revoke execute on function public.outclass_finish_lesson(uuid, uuid, integer, boolean, jsonb)
  from public, anon, authenticated;
grant execute on function public.outclass_finish_lesson(uuid, uuid, integer, boolean, jsonb)
  to service_role;
