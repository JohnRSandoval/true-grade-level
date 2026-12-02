alter table public.outclass_profiles
  add column avg_days_to_mastery numeric check (avg_days_to_mastery >= 0);

alter table public.outclass_user_skill_states
  add column first_practiced_at timestamptz,
  add column mastered_at timestamptz,
  add column review_stage smallint not null default 0 check (review_stage between 0 and 3);

-- Existing mastered skills become reviewable without changing their mastery or XP.
update public.outclass_user_skill_states
set mastered_at = updated_at, next_review_at = coalesce(next_review_at, updated_at + interval '1 day')
where status = 'mastered';

create table public.outclass_progress_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  event_key text not null check (length(event_key) between 1 and 180),
  kind text not null check (kind in ('lesson', 'diagnostic', 'review')),
  occurred_at timestamptz not null default now(),
  context jsonb not null default '{}',
  xp_awarded integer not null check (xp_awarded >= 0),
  streak_days integer not null check (streak_days > 0),
  streak_advanced boolean not null,
  upgraded_skills jsonb not null default '[]',
  grade_up_subjects text[] not null default '{}',
  earned_achievements text[] not null default '{}',
  observed_mastery_seconds numeric[] not null default '{}',
  primary key (user_id, event_key)
);

create index outclass_progress_events_recent_idx on public.outclass_progress_events (user_id, occurred_at desc);
alter table public.outclass_progress_events enable row level security;
revoke all on public.outclass_progress_events from public, anon, authenticated;
grant select on public.outclass_progress_events to authenticated, service_role;
create policy outclass_progress_events_read_own on public.outclass_progress_events
  for select to authenticated using ((select auth.uid()) = user_id);

insert into public.outclass_achievements (id, title, description)
values
  ('first-bridge', 'First Bridge Built', 'Complete your first strength-to-gap lesson.'),
  ('cross-domain-transfer', 'Cross-Domain Transfer', 'Master a skill using a strength from a different subject.'),
  ('grade-leap', '+2 Grade Leap', 'Place at least two grade levels above your reported grade in a subject.'),
  ('polymath-explorer', 'Polymath Explorer', 'Map all six subjects.'),
  ('full-spectrum', '60-Min Ironman', 'Complete a 60-minute full-spectrum diagnostic.')
on conflict (id) do update set title = excluded.title, description = excluded.description;

-- Call after the server has scored the work. Serialize progress writes per learner so a retry,
-- stale review form, or a second tab cannot double-award a mastery transition.
create function public.outclass_record_progress(
  learner_id uuid, activity_key text, activity_kind text, results jsonb, activity_context jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  moment timestamptz := now();
  today date := (now() at time zone 'UTC')::date;
  profile public.outclass_profiles%rowtype;
  event public.outclass_progress_events%rowtype;
  prior_event public.outclass_progress_events%rowtype;
  previous public.outclass_user_skill_states%rowtype;
  skill public.outclass_skill_nodes%rowtype;
  result jsonb;
  probability numeric;
  next_theta numeric;
  next_status public.outclass_mastery_status;
  due_at timestamptz;
  first_practiced timestamptz;
  mastery_at timestamptz;
  stage smallint;
  new_mastery boolean;
  subject_peak numeric;
  day_streak integer;
  upgraded jsonb := '[]';
  grade_ups text[] := '{}';
  elapsed numeric[] := '{}';
  achievements text[];
  velocity numeric;
  average_days numeric;
  xp_change integer;
begin
  if activity_kind not in ('lesson', 'diagnostic', 'review')
    or activity_key is null or length(activity_key) not between 1 and 180
    or jsonb_typeof(results) is distinct from 'array'
    or jsonb_typeof(activity_context) is distinct from 'object'
  then raise exception 'Invalid Outclass activity' using errcode = '22023'; end if;
  if jsonb_array_length(results) > 126 or (activity_kind = 'review' and jsonb_array_length(results) <> 1)
  then raise exception 'Invalid Outclass skill outcomes' using errcode = '22023'; end if;

  insert into public.outclass_profiles (user_id) values (learner_id) on conflict do nothing;
  select * into strict profile from public.outclass_profiles where user_id = learner_id for update;
  select * into event from public.outclass_progress_events where user_id = learner_id and event_key = activity_key;
  if found then return to_jsonb(event); end if;

  for result in select value from jsonb_array_elements(results) loop
    select * into strict skill from public.outclass_skill_nodes where id = (result->>'skill_node_id')::uuid;
    select * into previous from public.outclass_user_skill_states where user_id = learner_id and skill_node_id = skill.id;
    first_practiced := coalesce(previous.first_practiced_at, previous.updated_at, moment);
    mastery_at := previous.mastered_at;
    due_at := previous.next_review_at;
    stage := coalesce(previous.review_stage, 0);

    if activity_kind = 'review' then
      if previous.status is distinct from 'mastered' or due_at is null or due_at > moment
        or due_at is distinct from (activity_context->>'expected_review_at')::timestamptz
        or jsonb_typeof(result->'passed') is distinct from 'boolean'
      then raise exception 'This review is no longer due' using errcode = '22023'; end if;
      probability := previous.mastery_prob;
      next_theta := previous.irt_theta;
      next_status := previous.status;
      stage := case when (result->>'passed')::boolean then least(3, stage + 1) else 0 end;
      due_at := moment + make_interval(days => (array[1, 3, 7, 21])[stage + 1]);
    else
      probability := (result->>'mastery_prob')::numeric;
      next_theta := (result->>'irt_theta')::numeric;
      next_status := (result->>'status')::public.outclass_mastery_status;
      if previous.status = 'mastered' then
        next_status := 'mastered';
        probability := greatest(probability, previous.mastery_prob);
      end if;
    end if;

    new_mastery := next_status = 'mastered' and previous.status is distinct from 'mastered';
    if new_mastery then
      select max(n.grade_equivalent) into subject_peak
        from public.outclass_user_skill_states st join public.outclass_skill_nodes n on n.id = st.skill_node_id
        where st.user_id = learner_id and st.status = 'mastered' and n.subject_id = skill.subject_id;
      if floor(skill.grade_equivalent) > floor(subject_peak) then
        grade_ups := array_append(grade_ups, skill.subject_id);
      end if;
      upgraded := upgraded || jsonb_build_array(jsonb_build_object(
        'id', skill.id, 'title', skill.title, 'subject', skill.subject_id, 'grade', skill.grade_equivalent
      ));
      if moment > first_practiced then
        elapsed := array_append(elapsed, extract(epoch from moment - first_practiced));
      end if;
      mastery_at := moment;
      due_at := moment + interval '1 day';
      stage := 0;
    end if;

    insert into public.outclass_user_skill_states (
      user_id, skill_node_id, mastery_prob, irt_theta, status, next_review_at,
      first_practiced_at, mastered_at, review_stage, updated_at
    ) values (
      learner_id, skill.id, probability, next_theta, next_status, due_at,
      first_practiced, mastery_at, stage, moment
    ) on conflict (user_id, skill_node_id) do update set
      mastery_prob = excluded.mastery_prob, irt_theta = excluded.irt_theta, status = excluded.status,
      next_review_at = excluded.next_review_at, first_practiced_at = excluded.first_practiced_at,
      mastered_at = excluded.mastered_at, review_stage = excluded.review_stage, updated_at = excluded.updated_at;
  end loop;

  if activity_kind = 'diagnostic' and jsonb_typeof(activity_context->'subject_scores') = 'object' then
    select * into prior_event from public.outclass_progress_events
      where user_id = learner_id and kind = 'diagnostic' order by occurred_at desc, event_key desc limit 1;
    grade_ups := grade_ups || array(
      select current_score.key
      from jsonb_each(activity_context->'subject_scores') as current_score
      where floor((current_score.value->>'grade_equivalent')::numeric)
        > floor((prior_event.context->'subject_scores'->current_score.key->>'grade_equivalent')::numeric)
    );
  end if;
  grade_ups := array(select distinct value from unnest(grade_ups) as t(value) order by value);

  day_streak := case
    when profile.last_active_date = today then greatest(profile.streak_days, 1)
    when profile.last_active_date = today - 1 then profile.streak_days + 1
    else 1 end;

  xp_change := case activity_kind when 'diagnostic' then 25 when 'lesson' then 10
    else case when (results->0->>'passed')::boolean then 5 else 2 end end
    + 10 * jsonb_array_length(upgraded);

  insert into public.outclass_progress_events (
    user_id, event_key, kind, context, xp_awarded, streak_days, streak_advanced,
    upgraded_skills, grade_up_subjects, observed_mastery_seconds
  ) values (
    learner_id, activity_key, activity_kind, activity_context, xp_change, day_streak,
    profile.last_active_date is distinct from today, upgraded, grade_ups, elapsed
  );

  with eligible(id, award) as (
    values
      ('first-map', activity_kind = 'diagnostic'),
      ('first-bridge', activity_kind = 'lesson'),
      ('first-review', activity_kind = 'review'),
      ('first-mastery', jsonb_array_length(upgraded) > 0),
      ('first-upgrade', cardinality(grade_ups) > 0),
      ('three-day-streak', day_streak >= 3),
      ('seven-day-streak', day_streak >= 7),
      ('five-skills', (select count(*) from public.outclass_user_skill_states
        where user_id = learner_id and status = 'mastered') >= 5),
      ('six-subjects', (select count(distinct n.subject_id) from public.outclass_user_skill_states st
        join public.outclass_skill_nodes n on n.id = st.skill_node_id
        where st.user_id = learner_id and st.status = 'mastered') = 6),
      ('cross-domain-transfer', activity_kind = 'lesson' and exists (
        select 1 from public.outclass_skill_nodes n, jsonb_array_elements(upgraded) as mastered(entry)
        where n.id::text = activity_context->>'source_node_id' and n.subject_id <> mastered.entry->>'subject'
      )),
      ('grade-leap', activity_kind = 'diagnostic' and profile.current_grade is not null and exists (
        select 1 from jsonb_each(case when jsonb_typeof(activity_context->'subject_scores') = 'object'
          then activity_context->'subject_scores' else '{}'::jsonb end) as scores
        where (scores.value->>'grade_equivalent')::numeric >= profile.current_grade + 2
      )),
      ('polymath-explorer', activity_kind = 'diagnostic' and (
        select count(*) from public.outclass_subjects
        where (activity_context->'subject_scores'->outclass_subjects.id->>'grade_equivalent') is not null
      ) = 6),
      ('full-spectrum', activity_kind = 'diagnostic' and activity_context->>'duration_minutes' = '60')
  ), awarded as (
    insert into public.outclass_user_achievements (user_id, achievement_id)
    select learner_id, definition.id from eligible join public.outclass_achievements definition using (id)
    where award on conflict do nothing returning achievement_id
  )
  select coalesce(array_agg(achievement_id order by achievement_id), '{}') into achievements from awarded;

  select coalesce(sum(jsonb_array_length(upgraded_skills)), 0) into velocity
    from public.outclass_progress_events where user_id = learner_id and occurred_at > moment - interval '7 days';
  select avg(seconds) / 86400 into average_days
    from public.outclass_progress_events e cross join lateral unnest(observed_mastery_seconds) as t(seconds)
    where e.user_id = learner_id and e.occurred_at > moment - interval '7 days';

  update public.outclass_profiles set xp = xp + xp_change, streak_days = day_streak,
    last_active_date = today, learning_velocity = velocity, avg_days_to_mastery = average_days
    where user_id = learner_id;

  update public.outclass_progress_events set earned_achievements = achievements
    where user_id = learner_id and event_key = activity_key returning * into event;
  return to_jsonb(event);
end
$$;

revoke execute on function public.outclass_record_progress(uuid, text, text, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.outclass_record_progress(uuid, text, text, jsonb, jsonb) to service_role;
