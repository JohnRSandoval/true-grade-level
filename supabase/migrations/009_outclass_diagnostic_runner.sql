alter table public.outclass_diagnostic_sessions
  add column runner_revision integer not null default 0 check (runner_revision >= 0),
  add column runner_state jsonb not null default '{}'::jsonb check (jsonb_typeof(runner_state) = 'object');

create unique index outclass_diagnostic_active_duration_idx
  on public.outclass_diagnostic_sessions (user_id, duration_minutes)
  where status = 'in_progress' and runner_state @> '{"version":1}'::jsonb;

-- Seal the scored attempt and its progress event in one transaction. An obsolete
-- browser revision cannot award XP or overwrite responses from another tab.
create function public.outclass_complete_diagnostic(
  learner_id uuid,
  session_id uuid,
  expected_revision integer,
  final_state jsonb,
  final_responses jsonb,
  final_scores jsonb,
  skill_results jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  completed_duration smallint;
begin
  update public.outclass_diagnostic_sessions
  set status = 'completed',
      completed_at = now(),
      runner_revision = runner_revision + 1,
      runner_state = final_state,
      responses_json = final_responses,
      subject_scores_json = final_scores
  where id = session_id and user_id = learner_id
    and status = 'in_progress' and runner_revision = expected_revision
  returning duration_minutes into completed_duration;

  if not found then
    return false;
  end if;

  perform public.outclass_record_progress(
    learner_id,
    'diagnostic:' || session_id::text,
    'diagnostic',
    skill_results,
    jsonb_build_object('subject_scores', final_scores, 'duration_minutes', completed_duration)
  );

  return true;
end
$$;

revoke execute on function public.outclass_complete_diagnostic(uuid, uuid, integer, jsonb, jsonb, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.outclass_complete_diagnostic(uuid, uuid, integer, jsonb, jsonb, jsonb, jsonb)
  to service_role;
