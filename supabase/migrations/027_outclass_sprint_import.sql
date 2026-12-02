alter table public.outclass_profiles
  add column imported_result_slug uuid unique references public.outclass_sprint_attempts (id),
  add column imported_result_at timestamptz,
  add column imported_result_signup boolean not null default false,
  add constraint outclass_imported_result_consistent check (
    ((imported_result_slug is null) = (imported_result_at is null))
    and (not imported_result_signup or imported_result_slug is not null)
  );

alter table public.outclass_diagnostic_sessions
  drop constraint outclass_diagnostic_sessions_duration_minutes_check,
  add constraint outclass_diagnostic_sessions_duration_minutes_check
    check (duration_minutes in (10, 15, 30, 60) or (duration_minutes = 3 and status = 'completed'));

create unique index outclass_sprint_baseline_per_learner
  on public.outclass_diagnostic_sessions (user_id) where duration_minutes = 3;

-- Visitors cannot set the reserved funnel source through first-touch metadata.
create or replace function public.outclass_record_acquisition(learner_id uuid, first_touch jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  landing text := first_touch ->> 'landing_path';
  normalized jsonb := '{}'::jsonb;
  field text;
  label text;
begin
  if jsonb_typeof(first_touch -> 'landing_path') is distinct from 'string' or landing is null or length(landing) > 120 or
     landing !~ '^/outclass(/(onboarding|for-(homeschool|gifted|self-taught)|tools/(math-for-coding|esa-guide)|blog(/[a-z0-9-]+)?))?$' then
    return;
  end if;
  foreach field in array array['ref', 'utm_source', 'utm_medium', 'utm_campaign'] loop
    label := first_touch ->> field;
    if jsonb_typeof(first_touch -> field) = 'string' and label ~ '^[A-Za-z0-9][A-Za-z0-9_. ~-]{0,79}$'
      and lower(btrim(label)) <> '3min-check' then
      normalized := normalized || jsonb_build_object(field, label);
    end if;
  end loop;

  insert into public.outclass_profiles as profile (user_id, acquisition_source, acquisition_meta)
    values (
      learner_id,
      coalesce(normalized ->> 'utm_source', normalized ->> 'ref', 'direct'),
      normalized || jsonb_build_object('landing_path', landing)
    )
    on conflict (user_id) do update
      set acquisition_source = excluded.acquisition_source, acquisition_meta = excluded.acquisition_meta
      where profile.acquisition_meta is null and profile.parent_email is null;
end;
$$;

create function public.outclass_import_sprint(
  learner_id uuid, sprint_id uuid, sprint_owner text, school public.outclass_school_status,
  grade smallint, goal public.outclass_primary_goal, focus text[], from_signup boolean, signup_started_at timestamptz
)
returns text language plpgsql security definer set search_path = '' as $$
declare
  attempt public.outclass_sprint_attempts%rowtype;
  profile public.outclass_profiles%rowtype;
  account_created timestamptz;
  claimed_at timestamptz := now();
  is_signup boolean;
  scores jsonb;
begin
  -- Serialize competing imports from the browser and from different accounts.
  select account.created_at into account_created
    from auth.users as account where account.id = learner_id and account.email_confirmed_at is not null for update;
  if not found then return 'not_eligible'; end if;
  select * into attempt from public.outclass_sprint_attempts
    where id = sprint_id and owner_hash = sprint_owner and schema_version = 2
      and completed_at between created_at and claimed_at and result_json is not null
    for update;
  if not found then return 'unavailable'; end if;

  select * into profile from public.outclass_profiles where user_id = learner_id for update;
  if profile.imported_result_slug = sprint_id then return 'already_imported'; end if;
  if profile.imported_result_slug is not null or exists (
    select 1 from public.outclass_profiles as other where other.imported_result_slug = sprint_id
  ) then return 'claimed'; end if;
  if profile.account_role = 'guardian' or profile.parent_email is not null or profile.guardian_verified_at is not null
    or (profile.school_status is not null and profile.school_status not in ('high_school', 'college', 'out_of_school'))
    or exists (select 1 from public.outclass_guardian_requests as request
      where request.learner_id = outclass_import_sprint.learner_id and request.expires_at > claimed_at) then
    return 'not_eligible';
  end if;
  if profile.school_status is null and (
    school is null or goal is null or coalesce(cardinality(focus), 0) not between 1 and 3
    or (case school
      when 'high_school' then grade between 9 and 12
      when 'college' then grade between 13 and 18
      when 'out_of_school' then grade is null
      else false end) is not true
  ) then return 'not_eligible'; end if;

  if jsonb_typeof(attempt.result_json -> 'responses') is distinct from 'array'
    or jsonb_typeof(attempt.result_json -> 'subjects') is distinct from 'object' then
    return 'unavailable';
  end if;
  is_signup := coalesce(from_signup, false) and signup_started_at is not null and profile.school_status is null
    and account_created between greatest(attempt.completed_at, signup_started_at - interval '2 seconds') and claimed_at;

  select jsonb_object_agg(subject.id, jsonb_build_object(
    'grade_equivalent', estimate.value -> 'grade',
    'theta', case when jsonb_typeof(estimate.value -> 'score') = 'number'
      then ((estimate.value ->> 'score')::numeric - 50) / 20 else 0 end,
    'standard_error', 1.5,
    'observed_count', counts.observed, 'answered_count', counts.answered, 'correct_count', counts.correct
  )) into scores
  from public.outclass_subjects subject
  cross join lateral (select attempt.result_json -> 'subjects' -> subject.id as value) as estimate
  cross join lateral (
    select count(*) as observed,
      count(*) filter (where answer -> 'correct' in ('true'::jsonb, 'false'::jsonb)) as answered,
      count(*) filter (where answer -> 'correct' = 'true'::jsonb) as correct
    from jsonb_array_elements(attempt.result_json -> 'responses') as answer where answer ->> 'subject' = subject.id
  ) as counts
  where estimate.value is not null;

  insert into public.outclass_profiles as current_profile (
    user_id, school_status, current_grade, primary_goal, focus_subjects, acquisition_source, acquisition_meta,
    imported_result_slug, imported_result_at, imported_result_signup
  ) values (
    learner_id, coalesce(profile.school_status, school),
    case when profile.school_status is null then grade else profile.current_grade end,
    case when profile.school_status is null then goal else profile.primary_goal end,
    case when profile.school_status is null then focus else profile.focus_subjects end,
    case when is_signup then '3min-check' else profile.acquisition_source end,
    case when is_signup then jsonb_build_object('landing_path', '/outclass/onboarding', 'ref', '3min-check') else profile.acquisition_meta end,
    sprint_id, claimed_at, is_signup
  ) on conflict (user_id) do update set
    school_status = coalesce(current_profile.school_status, excluded.school_status),
    current_grade = case when current_profile.school_status is null then excluded.current_grade else current_profile.current_grade end,
    primary_goal = case when current_profile.school_status is null then excluded.primary_goal else current_profile.primary_goal end,
    focus_subjects = case when current_profile.school_status is null then focus else current_profile.focus_subjects end,
    acquisition_source = case when is_signup then excluded.acquisition_source else current_profile.acquisition_source end,
    acquisition_meta = case when is_signup then excluded.acquisition_meta else current_profile.acquisition_meta end,
    imported_result_slug = excluded.imported_result_slug,
    imported_result_at = excluded.imported_result_at,
    imported_result_signup = excluded.imported_result_signup;

  insert into public.outclass_diagnostic_sessions (
    user_id, duration_minutes, status, started_at, completed_at, responses_json, subject_scores_json
  ) values (
    learner_id, 3, 'completed', attempt.created_at, attempt.completed_at,
    attempt.result_json -> 'responses', coalesce(scores, '{}'::jsonb)
  );

  insert into public.outclass_user_skill_states (user_id, skill_node_id, mastery_prob, irt_theta, status, updated_at)
  select learner_id, node.id,
    case when answers.correct = 0 then 0.25 when answers.incorrect = 0 then 0.85 else 0.5 end,
    node.irt_difficulty,
    case when answers.correct = 0 then 'gap'::public.outclass_mastery_status
      when answers.incorrect = 0 then 'mastered'::public.outclass_mastery_status
      else 'in_progress'::public.outclass_mastery_status end,
    attempt.completed_at
  from public.outclass_skill_nodes as node
  join (
    select answer ->> 'skill_node_id' as skill,
      count(*) filter (where answer -> 'correct' = 'true'::jsonb) as correct,
      count(*) filter (where answer -> 'correct' = 'false'::jsonb) as incorrect
    from jsonb_array_elements(attempt.result_json -> 'responses') as answer
    where answer -> 'correct' in ('true'::jsonb, 'false'::jsonb)
    group by answer ->> 'skill_node_id'
  ) as answers on node.id = answers.skill::uuid
  on conflict (user_id, skill_node_id) do nothing;

  return 'imported';
end;
$$;

revoke execute on function public.outclass_import_sprint(uuid, uuid, text, public.outclass_school_status, smallint, public.outclass_primary_goal, text[], boolean, timestamptz)
  from public, anon, authenticated;
grant execute on function public.outclass_import_sprint(uuid, uuid, text, public.outclass_school_status, smallint, public.outclass_primary_goal, text[], boolean, timestamptz)
  to service_role;
