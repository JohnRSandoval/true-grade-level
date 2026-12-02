create table public.outclass_item_moderation_events (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null,
  reviewer_id uuid references auth.users (id) on delete set null,
  action text not null check (action in ('dismiss', 'disable')),
  resolved_count integer not null check (resolved_count >= 0),
  created_at timestamptz not null default now()
);

create index outclass_item_moderation_events_item_idx
  on public.outclass_item_moderation_events (item_id, created_at desc);
alter table public.outclass_item_moderation_events enable row level security;
revoke all on public.outclass_item_moderation_events from public, anon, authenticated;
grant select on public.outclass_item_moderation_events to service_role;

alter table public.outclass_item_bank
  add column disabled_at timestamptz,
  add column disabled_event_id uuid references public.outclass_item_moderation_events (id),
  add column is_selectable boolean generated always as (flag_count < 3 and disabled_at is null) stored,
  add constraint outclass_item_bank_disabled_event_check check ((disabled_at is null) = (disabled_event_id is null));

alter table public.outclass_item_flags
  add column resolved_at timestamptz,
  add column resolution_id uuid references public.outclass_item_moderation_events (id),
  add constraint outclass_item_flags_resolution_check check ((resolved_at is null) = (resolution_id is null));

create index outclass_item_flags_open_idx
  on public.outclass_item_flags (item_id, created_at desc, id) where resolved_at is null;

-- Use the same item row lock for flagging and moderation. A report on an
-- in-flight disabled item is recorded for audit without reopening its queue.
create function public.outclass_prepare_item_flag()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  select bank.disabled_event_id into new.resolution_id
    from public.outclass_item_bank bank where bank.id = new.item_id for no key update;
  if new.resolution_id is not null then new.resolved_at := now(); end if;
  return new;
end;
$$;

create trigger outclass_write_item_flag_resolution before insert on public.outclass_item_flags
  for each row execute function public.outclass_prepare_item_flag();
revoke execute on function public.outclass_prepare_item_flag() from public, anon, authenticated;

create or replace function public.outclass_validate_item_flag()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  bank_type public.outclass_item_type;
  was_shown boolean;
begin
  select bank.skill_node_id, bank.item_type into new.skill_node_id, bank_type
    from public.outclass_item_bank bank where bank.id = new.item_id;

  case new.context
    when 'diagnostic' then
      was_shown := bank_type = 'mcq' and exists (
        select 1 from public.outclass_diagnostic_sessions session
        where session.id = new.activity_id and session.user_id = new.learner_id
          and session.runner_state @> '{"version":1}'::jsonb
          and (session.runner_state->>'questionId' = new.item_id::text
            or session.responses_json @> jsonb_build_array(jsonb_build_object('item_id', new.item_id)))
      );
    when 'lesson' then
      was_shown := exists (
        select 1 from public.outclass_lesson_runs run
        where run.id = new.activity_id and run.user_id = new.learner_id
          and run.bank_item_id = new.item_id and new.lesson_stage between 1 and 4 and new.lesson_stage <= run.stage
      );
    when 'retention' then
      was_shown := new.skill_node_id = new.activity_id and exists (
        select 1 from public.outclass_user_skill_states skill
        where skill.user_id = new.learner_id and skill.skill_node_id = new.activity_id
          and skill.status = 'mastered' and skill.next_review_at <= now()
      ) and new.item_id = (
        select bank.id from public.outclass_item_bank bank
        where bank.skill_node_id = new.activity_id and bank.item_type = 'mcq'
          and not bank.is_ai_generated and bank.is_selectable
        order by bank.id limit 1
      );
    else
      was_shown := false;
  end case;

  if was_shown is distinct from true then
    raise exception 'Item not found in this activity' using errcode = 'P0002';
  end if;
  new.note := nullif(btrim(new.note), '');
  return new;
end;
$$;

create or replace function public.outclass_count_item_flag()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.resolved_at is null then
    update public.outclass_item_bank set flag_count = flag_count + 1 where id = new.item_id;
  elsif tg_op = 'DELETE' and old.resolved_at is null then
    update public.outclass_item_bank set flag_count = greatest(0, flag_count - 1) where id = old.item_id;
  end if;
  return null;
end;
$$;

create function public.outclass_admin_moderate_item(reviewer uuid, bank_item uuid, moderation_action text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  item public.outclass_item_bank%rowtype;
  event_id uuid;
  open_count integer;
  disabling boolean;
  moment timestamptz := now();
begin
  if reviewer is null or moderation_action is null or moderation_action not in ('dismiss', 'disable') then
    raise exception 'Invalid item moderation' using errcode = '22023';
  end if;

  select * into item from public.outclass_item_bank where id = bank_item for no key update;
  if not found then return null; end if;

  select count(*) into open_count from public.outclass_item_flags
    where item_id = bank_item and resolved_at is null;
  disabling := moderation_action = 'disable' and item.disabled_at is null;

  if open_count > 0 or disabling then
    insert into public.outclass_item_moderation_events (item_id, reviewer_id, action, resolved_count, created_at)
      values (bank_item, reviewer, moderation_action, open_count, moment)
      returning id into event_id;

    update public.outclass_item_flags
      set resolved_at = moment, resolution_id = event_id
      where item_id = bank_item and resolved_at is null;

    update public.outclass_item_bank
      set flag_count = 0,
        disabled_at = case when disabling then moment else item.disabled_at end,
        disabled_event_id = case when disabling then event_id else item.disabled_event_id end
      where id = bank_item;
  end if;

  return jsonb_build_object('itemId', bank_item, 'action', moderation_action,
    'resolvedCount', open_count, 'disabled', disabling or item.disabled_at is not null);
end;
$$;

-- Identical lesson payloads retain their bank identity and moderation state.
create or replace function public.outclass_store_lesson_item(
  source_node uuid, target_node uuid, lesson_widget public.outclass_widget, lesson_payload jsonb, ai_generated boolean
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  payload_key text := 'lesson-payload:' || source_node || ':' || target_node || ':' || lesson_widget || ':' || md5(lesson_payload::text);
  stored_id uuid;
  selectable boolean;
begin
  select bank.id, bank.is_selectable into stored_id, selectable from public.outclass_item_bank bank
    where bank.source_strength_node_id = source_node and bank.skill_node_id = target_node
      and bank.item_type = lesson_widget::text::public.outclass_item_type and bank.payload_json = lesson_payload
    order by bank.created_at, bank.id limit 1;
  if found then
    return case when selectable then stored_id end;
  end if;

  insert into public.outclass_item_bank (
    source_strength_node_id, skill_node_id, item_type, difficulty, payload_json, is_ai_generated, generation_key
  )
  select source_node, target_node, lesson_widget::text::public.outclass_item_type,
    target.irt_difficulty, lesson_payload, ai_generated, payload_key
  from public.outclass_skill_nodes target where target.id = target_node
  on conflict (generation_key) do nothing returning id into stored_id;
  if found then return stored_id; end if;

  select bank.id into stored_id from public.outclass_item_bank bank
    where bank.generation_key = payload_key and bank.payload_json = lesson_payload and bank.is_selectable;
  return stored_id;
end;
$$;

create index outclass_admin_diagnostic_activity_idx on public.outclass_diagnostic_sessions
  (user_id, greatest(started_at, completed_at) desc);
create index outclass_admin_lesson_activity_idx on public.outclass_lesson_runs (user_id, updated_at desc);
create index outclass_admin_weekly_progress_idx on public.outclass_progress_events (occurred_at desc);

-- Auth is shared with True Grade Level. Only Outclass profiles and explicit
-- Outclass consent invitations are in scope for this dashboard.
create view public.outclass_admin_roster as
  select profile.user_id as id, identity.auth_user_id as account_id,
    coalesce(profile.display_name, child.display_name) as display_name,
    case when child.id is null then account.email end as email,
    profile.account_role as role, child.id is not null as managed, profile.school_status,
    profile.current_grade as grade, profile.xp, profile.streak_days,
    profile.last_active_date::timestamp at time zone 'UTC' as profile_activity,
    case when profile.account_role = 'guardian' then account.last_sign_in_at end as guardian_activity,
    coalesce(child.created_at, account.created_at) as created_at,
    case
      when lower(profile.acquisition_source) <> 'direct' and profile.acquisition_source ~ '^[A-Za-z0-9][A-Za-z0-9_. ~-]{0,79}$'
        then lower(btrim(profile.acquisition_source))
      when profile.acquisition_meta->>'landing_path' ~ '^/outclass/(for-(homeschool|gifted|self-taught)|tools/(math-for-coding|esa-guide)|blog(/[a-z0-9-]+)?)$'
        then profile.acquisition_meta->>'landing_path'
      when profile.acquisition_source = 'direct' then 'direct'
      else 'unattributed'
    end as acquisition_source
  from public.outclass_profiles profile
    join public.outclass_learner_identities identity on identity.id = profile.user_id
    join auth.users account on account.id = identity.auth_user_id
    left join public.outclass_child_profiles child on child.id = profile.user_id
  where identity.id = identity.auth_user_id or child.id is not null
  union all
  select account.id, account.id, null, account.email, 'guardian', false, null, null,
    0, 0, null, account.last_sign_in_at, account.created_at, 'guardian invitation'
  from auth.users account
  where account.raw_user_meta_data @> '{"outclass_guardian_request":true}'::jsonb
    and exists (
      select 1 from public.outclass_guardian_requests invitation
      where invitation.parent_email = lower(account.email)
        and (invitation.approved_at is not null or invitation.expires_at > now())
    )
    and not exists (select 1 from public.outclass_profiles profile where profile.user_id = account.id);

create view public.outclass_admin_activity as
  select roster.*,
    greatest(roster.profile_activity, roster.guardian_activity,
      (select greatest(diag.started_at, diag.completed_at) from public.outclass_diagnostic_sessions diag
        where diag.user_id = roster.id order by greatest(diag.started_at, diag.completed_at) desc limit 1),
      (select lesson.updated_at from public.outclass_lesson_runs lesson
        where lesson.user_id = roster.id order by lesson.updated_at desc limit 1),
      (select progress.occurred_at from public.outclass_progress_events progress
        where progress.user_id = roster.id order by progress.occurred_at desc limit 1)) as last_active_at
  from public.outclass_admin_roster roster;

revoke all on public.outclass_admin_roster, public.outclass_admin_activity from public, anon, authenticated, service_role;

create function public.outclass_admin_overview()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with roster as materialized (select * from public.outclass_admin_activity),
  active as (
    select id, last_active_at from roster
    where role = 'learner' and last_active_at >= now() - interval '7 days'
  ),
  signup as (
    select account.id, account.acquisition_source, account.created_at
    from roster account where not account.managed
  ),
  completed_diagnostics as materialized (
    select item.user_id, item.duration_minutes, learner.account_id
    from public.outclass_diagnostic_sessions item join roster learner on learner.id = item.user_id
    where item.status = 'completed' and learner.role = 'learner'
  ),
  diagnostic_totals as (
    select count(*) as total, jsonb_build_object(
      '10', count(*) filter (where duration_minutes = 10),
      '15', count(*) filter (where duration_minutes = 15),
      '30', count(*) filter (where duration_minutes = 30),
      '60', count(*) filter (where duration_minutes = 60)
    ) as durations from completed_diagnostics
  ),
  acquired as (
    select signup.acquisition_source as source, count(*) as signups, count(converted.account_id) as completed
    from signup left join (select distinct account_id from completed_diagnostics) converted on converted.account_id = signup.id
    group by signup.acquisition_source
  ),
  velocity as (
    select coalesce(sum(case when jsonb_typeof(event.upgraded_skills) = 'array' then jsonb_array_length(event.upgraded_skills) end), 0)::numeric as upgraded
    from public.outclass_progress_events event join active on active.id = event.user_id
    where event.occurred_at >= now() - interval '7 days'
  )
  select jsonb_build_object(
    'totalUsers', (select count(*) from signup),
    'newUsers24h', (select count(*) from signup where created_at >= now() - interval '24 hours'),
    'managedLearners', (select count(*) from roster where managed),
    'dailyActiveLearners', (select count(*) from active where last_active_at >= now() - interval '24 hours'),
    'weeklyActiveLearners', (select count(*) from active),
    'diagnosticsCompleted', diagnostic_totals.total,
    'diagnosticsByDuration', diagnostic_totals.durations,
    'lessonsCompleted', (
      select count(*) from public.outclass_lesson_runs item join roster learner on learner.id = item.user_id
      where item.stage = 5 and learner.role = 'learner'
    ),
    'averageLearningVelocity', coalesce(round((select upgraded from velocity) / nullif((select count(*) from active), 0), 2), 0),
    'openFlaggedItems', (select count(distinct item_id) from public.outclass_item_flags where resolved_at is null),
    'acquisition', coalesce((
      select jsonb_agg(jsonb_build_object('source', source, 'signups', signups, 'completedDiagnostic', completed,
        'completionRate', completed::numeric / signups) order by signups desc, source)
      from acquired
    ), '[]'::jsonb)
  )
  from diagnostic_totals;
$$;

create function public.outclass_admin_recent_users(
  search_term text, sort_column text, sort_direction text, page_number integer, page_size integer
)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with query as (
    select lower(btrim(left(coalesce(search_term, ''), 254))) as term,
      greatest(1, least(10000, coalesce(page_number, 1))) as page,
      greatest(1, least(100, coalesce(page_size, 20))) as size,
      case when sort_column in ('diagnostics', 'mastery', 'xp', 'streak', 'name') then sort_column else 'last_active' end as sorting,
      sort_direction is not distinct from 'asc' as ascending
  ),
  matches as materialized (
    select member.id, member.display_name, member.email, member.role, member.managed,
      member.school_status, member.grade, member.xp, member.streak_days, member.last_active_at,
      (select count(*) from public.outclass_diagnostic_sessions diag
        where diag.user_id = member.id and diag.status = 'completed') as diagnostics,
      (select count(*) from public.outclass_user_skill_states skill
        where skill.user_id = member.id and skill.status = 'mastered') as mastery
    from public.outclass_admin_activity member cross join query
    where member.last_active_at is not null and (
      query.term = '' or strpos(lower(coalesce(member.display_name, '')), query.term) > 0
        or strpos(lower(coalesce(member.email, '')), query.term) > 0
    )
  ),
  ordered as (
    select matches.*, row_number() over (
      order by
        case when query.sorting = 'last_active' and query.ascending then last_active_at end asc,
        case when query.sorting = 'last_active' and not query.ascending then last_active_at end desc nulls last,
        case when query.sorting = 'name' and query.ascending then lower(coalesce(display_name, email, '')) end asc,
        case when query.sorting = 'name' and not query.ascending then lower(coalesce(display_name, email, '')) end desc,
        case when query.ascending then
          case query.sorting when 'diagnostics' then diagnostics when 'mastery' then mastery when 'xp' then xp when 'streak' then streak_days end
        end asc,
        case when not query.ascending then
          case query.sorting when 'diagnostics' then diagnostics when 'mastery' then mastery when 'xp' then xp when 'streak' then streak_days end
        end desc,
        last_active_at desc, id
    ) as position
    from matches cross join query
  ),
  windowed as (
    select * from ordered order by position
      limit (select size from query) offset (select (page - 1) * size from query)
  )
  select jsonb_build_object(
    'total', (select count(*) from matches), 'page', query.page, 'pageSize', query.size,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'displayName', display_name, 'email', email, 'role', role, 'managed', managed,
        'schoolStatus', school_status, 'grade', grade, 'diagnosticsCompleted', diagnostics, 'skillsMastered', mastery,
        'xp', xp, 'streakDays', streak_days, 'lastActiveAt', last_active_at
      ) order by position) from windowed
    ), '[]'::jsonb)
  )
  from query;
$$;

create function public.outclass_admin_flag_queue(page_number integer, page_size integer)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with query as (
    select greatest(1, least(10000, coalesce(page_number, 1))) as page,
      greatest(1, least(100, coalesce(page_size, 20))) as size
  ),
  open as materialized (
    select flag.item_id, count(*) as flag_count, max(flag.created_at) as latest
    from public.outclass_item_flags flag where flag.resolved_at is null group by flag.item_id
  ),
  windowed as (
    select * from open order by flag_count desc, latest desc, item_id
    limit (select size from query) offset (select (page - 1) * size from query)
  )
  select jsonb_build_object(
    'total', (select count(*) from open), 'page', query.page, 'pageSize', query.size,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'itemId', windowed.item_id, 'skillTitle', node.title, 'itemType', bank.item_type,
        'isAiGenerated', bank.is_ai_generated, 'flagCount', windowed.flag_count, 'latestReportedAt', windowed.latest,
        'promptSnippet', left(btrim(regexp_replace(coalesce(
          bank.payload_json->>'prompt',
          case
            when recent.lesson_stage = 2 then coalesce(
              bank.payload_json #>> '{bridge,widget,instructions}', bank.payload_json #>> '{bridge,widget,title}',
              bank.payload_json #>> '{bridge,concept}')
            when recent.lesson_stage in (3, 4) then bank.payload_json #>> array['transfer', (recent.lesson_stage - 3)::text, 'prompt']
          end,
          bank.payload_json #>> '{anchor,prompt}', 'Prompt unavailable'
        ), '[[:cntrl:][:space:]<>]+', ' ', 'g')), 180),
        'reasons', (select jsonb_agg(jsonb_build_object('reason', tally.reason, 'count', tally.count) order by tally.count desc, tally.reason)
          from (
            select reason, count(*) as count from public.outclass_item_flags
            where item_id = windowed.item_id and resolved_at is null group by reason
          ) tally)
      ) order by windowed.flag_count desc, windowed.latest desc, windowed.item_id)
      from windowed
        join public.outclass_item_bank bank on bank.id = windowed.item_id
        join public.outclass_skill_nodes node on node.id = bank.skill_node_id
        cross join lateral (select flag.lesson_stage from public.outclass_item_flags flag
          where flag.item_id = windowed.item_id and flag.resolved_at is null
          order by flag.created_at desc, flag.id limit 1) recent
    ), '[]'::jsonb)
  )
  from query;
$$;

revoke execute on function public.outclass_admin_overview(),
  public.outclass_admin_recent_users(text, text, text, integer, integer),
  public.outclass_admin_flag_queue(integer, integer),
  public.outclass_admin_moderate_item(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.outclass_admin_overview(),
  public.outclass_admin_recent_users(text, text, text, integer, integer),
  public.outclass_admin_flag_queue(integer, integer),
  public.outclass_admin_moderate_item(uuid, uuid, text) to service_role;
