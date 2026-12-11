-- Replace the 027 import function for future imports only. Existing skill
-- records, already-claimed sprints and prior diagnostics are left intact.
create or replace function public.outclass_import_sprint(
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

  -- Match diagnostic-mastery.ts with a neutral prior. Skips supply no
  -- evidence, and an untested prerequisite never earns a stored state.
  with sampled as (
    select node.id, node.subject_id, node.irt_difficulty, node.prerequisite_ids,
      count(*) filter (where answer -> 'correct' = 'true'::jsonb) as hits,
      count(*) filter (where answer -> 'correct' = 'false'::jsonb) as misses
    from jsonb_array_elements(attempt.result_json -> 'responses') as answer
    join public.outclass_skill_nodes node on node.id = (answer ->> 'skill_node_id')::uuid
      and node.subject_id = answer ->> 'subject'
    where answer -> 'correct' in ('true'::jsonb, 'false'::jsonb)
    group by node.id
  ), adjacent as (
    select skill.*,
      exists (select 1 from sampled child where child.subject_id = skill.subject_id
        and skill.id = any(child.prerequisite_ids) and child.misses = 0) as successor_passed,
      exists (select 1 from sampled child where child.subject_id = skill.subject_id
        and skill.id = any(child.prerequisite_ids) and child.hits = 0) as successor_missed,
      exists (select 1 from sampled foundation where foundation.subject_id = skill.subject_id
        and foundation.id = any(skill.prerequisite_ids)) as tested_foundation
    from sampled skill
  ), evidence as (
    select adjacent.*,
      power(0.92 / 0.25, hits::numeric) * power(0.08 / 0.75, misses::numeric)
        * case when successor_passed then 2 else 1 end as odds,
      misses = 0 and (hits >= 2 or successor_passed) as confirmed,
      misses >= 2 or (misses = 1 and hits = 0 and not successor_passed
        and (successor_missed or tested_foundation)) as located
    from adjacent
  ), measured as (
    select id, irt_difficulty, least(case when confirmed then 1 else 0.8 end, odds / (1 + odds)) as probability,
      case when confirmed and odds / (1 + odds) >= 0.85 then 'mastered'::public.outclass_mastery_status
        when located and odds / (1 + odds) < 0.4 then 'gap'::public.outclass_mastery_status
        else 'in_progress'::public.outclass_mastery_status end as skill_status
    from evidence
  )
  -- Set the first review here. Later progress sees these as existing masteries.
  insert into public.outclass_user_skill_states (
    user_id, skill_node_id, mastery_prob, irt_theta, status, updated_at, first_practiced_at, mastered_at, next_review_at
  )
  select learner_id, id, probability, irt_difficulty, skill_status, attempt.completed_at, attempt.completed_at,
    case when skill_status = 'mastered' then attempt.completed_at end,
    case when skill_status = 'mastered' then attempt.completed_at + interval '1 day' end
  from measured
  on conflict (user_id, skill_node_id) do nothing;

  return 'imported';
end;
$$;

revoke execute on function public.outclass_import_sprint(uuid, uuid, text, public.outclass_school_status, smallint, public.outclass_primary_goal, text[], boolean, timestamptz)
  from public, anon, authenticated;
grant execute on function public.outclass_import_sprint(uuid, uuid, text, public.outclass_school_status, smallint, public.outclass_primary_goal, text[], boolean, timestamptz)
  to service_role;
