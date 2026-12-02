alter table public.outclass_profiles
  add column if not exists account_role text not null default 'learner',
  add column if not exists guardian_pin_hash text;

alter table public.outclass_profiles
  drop constraint if exists outclass_profiles_account_role_check,
  add constraint outclass_profiles_account_role_check check (
    (account_role = 'learner' and guardian_pin_hash is null)
    or (account_role = 'guardian' and guardian_pin_hash is not null
      and school_status is null and parent_email is null)
  );

-- The parent PIN verifier must never come back in a learner's authenticated profile read.
revoke select on public.outclass_profiles from authenticated;
grant select (user_id, display_name, school_status, current_grade, primary_goal, focus_subjects, daily_bridge_goal,
  xp, streak_days, last_active_date, learning_velocity, avg_days_to_mastery, parent_email, guardian_verified_at,
  imported_subject_priors, acquisition_source, acquisition_meta, showcase_badge_ids, account_role)
  on public.outclass_profiles to authenticated;

create table if not exists public.outclass_learner_identities (
  id uuid primary key,
  auth_user_id uuid not null references auth.users (id) on delete cascade,
  unique (id, auth_user_id)
);
create index if not exists outclass_learner_identities_account_idx on public.outclass_learner_identities (auth_user_id);
alter table public.outclass_learner_identities enable row level security;
revoke all on public.outclass_learner_identities from public, anon, authenticated;
grant all on public.outclass_learner_identities to service_role;

create or replace function public.outclass_add_learner_identity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.outclass_learner_identities (id, auth_user_id) values (new.id, new.id);
  return new;
end;
$$;
revoke execute on function public.outclass_add_learner_identity() from public, anon, authenticated;

-- This runs before outclass_capture_signup_source when both auth triggers fire.
drop trigger if exists outclass_add_learner_identity on auth.users;
create trigger outclass_add_learner_identity after insert on auth.users
for each row execute function public.outclass_add_learner_identity();

insert into public.outclass_learner_identities (id, auth_user_id)
  select id, id from auth.users on conflict (id) do nothing;

-- Keep direct learner IDs and their RLS unchanged. The server authorizes child access separately.
do $$
declare
  learning_table text;
  foreign_key text;
begin
  foreach learning_table in array array[
    'outclass_profiles', 'outclass_user_skill_states', 'outclass_diagnostic_sessions',
    'outclass_user_achievements', 'outclass_progress_events', 'outclass_lesson_runs',
    'outclass_studio_assessments', 'outclass_generation_limits'
  ] loop
    foreign_key := learning_table || '_user_id_fkey';
    execute format('alter table public.%I drop constraint %I, add constraint %I foreign key (user_id)
      references public.outclass_learner_identities (id) on delete cascade', learning_table, foreign_key, foreign_key);
  end loop;
end;
$$;

alter table public.outclass_item_flags
  drop constraint if exists outclass_item_flags_learner_id_fkey,
  add constraint outclass_item_flags_learner_id_fkey foreign key (learner_id, user_id)
    references public.outclass_learner_identities (id, auth_user_id) on delete cascade;
drop policy if exists outclass_item_flags_read_own on public.outclass_item_flags;
create policy outclass_item_flags_read_own on public.outclass_item_flags
  for select to authenticated using (user_id = (select auth.uid()) and learner_id = user_id);

create table if not exists public.outclass_child_profiles (
  id uuid primary key references public.outclass_profiles (user_id) on delete cascade,
  guardian_user_id uuid not null references auth.users (id) on delete cascade,
  display_name text not null check (length(display_name) between 1 and 48),
  avatar_color text not null check (avatar_color in ('mint', 'lavender', 'blue', 'mango')),
  school_status public.outclass_school_status not null,
  current_grade smallint not null check (current_grade between 0 and 18),
  primary_goal public.outclass_primary_goal not null,
  focus_subjects text[] not null check (cardinality(focus_subjects) between 1 and 3
    and focus_subjects <@ array['reading', 'writing', 'math', 'science', 'engineering', 'arts']::text[]),
  daily_goal_target smallint not null check (daily_goal_target in (1, 3, 5)),
  xp integer not null default 0 check (xp >= 0),
  streak_days integer not null default 0 check (streak_days >= 0),
  learning_velocity numeric not null default 0 check (learning_velocity >= 0),
  under_13 boolean not null,
  created_at timestamptz not null default now(),
  foreign key (id, guardian_user_id) references public.outclass_learner_identities (id, auth_user_id) on delete cascade,
  check (id <> guardian_user_id)
);
create index if not exists outclass_child_profiles_guardian_idx on public.outclass_child_profiles (guardian_user_id);
alter table public.outclass_child_profiles enable row level security;
revoke all on public.outclass_child_profiles from public, anon, authenticated;
grant select on public.outclass_child_profiles to authenticated;
grant select, insert, update, delete on public.outclass_child_profiles to service_role;

-- Mode lives with the authenticated session, even if the browser deletes its UI state.
create table if not exists public.outclass_family_sessions (
  session_id uuid primary key references auth.sessions (id) on delete cascade,
  guardian_user_id uuid not null references auth.users (id) on delete cascade,
  active_learner_id uuid references public.outclass_child_profiles (id) on delete set null,
  lock_token uuid not null default gen_random_uuid()
);
create index if not exists outclass_family_sessions_guardian_idx on public.outclass_family_sessions (guardian_user_id);
alter table public.outclass_family_sessions enable row level security;
revoke all on public.outclass_family_sessions from public, anon, authenticated;

create table if not exists public.outclass_guardian_unlock_limits (
  guardian_user_id uuid primary key references auth.users (id) on delete cascade,
  window_started_at timestamptz not null,
  attempts smallint not null check (attempts between 1 and 5)
);
alter table public.outclass_guardian_unlock_limits enable row level security;
revoke all on public.outclass_guardian_unlock_limits from public, anon, authenticated;

create or replace function public.outclass_has_unlocked_guardian_session()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.sessions s where s.user_id = (select auth.uid())
      and s.id::text = (select auth.jwt() ->> 'session_id')
      and not exists (select 1 from public.outclass_family_sessions f where f.session_id = s.id)
  );
$$;
revoke execute on function public.outclass_has_unlocked_guardian_session() from public, anon, authenticated;
grant execute on function public.outclass_has_unlocked_guardian_session() to authenticated;

drop policy if exists outclass_child_profiles_read_own on public.outclass_child_profiles;
create policy outclass_child_profiles_read_own on public.outclass_child_profiles for select to authenticated
using (guardian_user_id = (select auth.uid()) and (select public.outclass_has_unlocked_guardian_session()));

create or replace function public.outclass_sync_child_profile()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.outclass_child_profiles set display_name = new.display_name, school_status = new.school_status,
    current_grade = new.current_grade, primary_goal = new.primary_goal, focus_subjects = new.focus_subjects,
    daily_goal_target = new.daily_bridge_goal, xp = new.xp, streak_days = new.streak_days,
    learning_velocity = new.learning_velocity
    where id = new.user_id;
  return new;
end;
$$;
revoke execute on function public.outclass_sync_child_profile() from public, anon, authenticated;

drop trigger if exists outclass_sync_child_profile on public.outclass_profiles;
create trigger outclass_sync_child_profile
after update of display_name, school_status, current_grade, primary_goal, focus_subjects, daily_bridge_goal,
  xp, streak_days, learning_velocity on public.outclass_profiles
for each row execute function public.outclass_sync_child_profile();

create or replace function public.outclass_get_family_context(account_id uuid, account_session uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'mode', case when p.account_role = 'guardian' and f.session_id is not null then 'child'
      when p.account_role = 'guardian' then 'guardian' else 'learner' end,
    'learner_id', case when p.account_role = 'guardian' then child.id else s.user_id end,
    'school_status', p.school_status, 'parent_email', p.parent_email,
    'guardian_verified_at', p.guardian_verified_at
  )
  from auth.sessions s
  left join public.outclass_profiles p on p.user_id = s.user_id
  left join public.outclass_family_sessions f on f.session_id = s.id and f.guardian_user_id = s.user_id
  left join public.outclass_child_profiles child on child.id = f.active_learner_id and child.guardian_user_id = s.user_id
  where s.id = account_session and s.user_id = account_id;
$$;

create or replace function public.outclass_save_guardian_account(guardian_id uuid, account_session uuid, pin_hash text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if pin_hash is null or pin_hash !~ '^scrypt:[0-9a-f]{32}:[0-9a-f]{64}$' or not exists (
    select 1 from auth.sessions s join auth.users u on u.id = s.user_id
    where s.id = account_session and u.id = guardian_id and u.email_confirmed_at is not null
  ) then return false; end if;

  insert into public.outclass_profiles as p (user_id, account_role, guardian_pin_hash)
    values (guardian_id, 'guardian', pin_hash)
    on conflict (user_id) do update set account_role = excluded.account_role, guardian_pin_hash = excluded.guardian_pin_hash
    where p.account_role = 'learner' and p.school_status is null and p.parent_email is null;
  return found;
end;
$$;

create or replace function public.outclass_save_child_profile(
  guardian_id uuid, account_session uuid, child_id uuid, name text, avatar text, grade integer,
  goal public.outclass_primary_goal, subjects text[], daily_target integer, child_under_13 boolean, consent_available boolean,
  draft_id uuid
) returns text language plpgsql security definer set search_path = '' as $$
declare
  parent_email text;
  learner uuid := coalesce(child_id, draft_id);
  school public.outclass_school_status;
  previous public.outclass_child_profiles%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended(guardian_id::text, 2));
  select lower(u.email) into parent_email
    from auth.sessions s join auth.users u on u.id = s.user_id
    join public.outclass_profiles p on p.user_id = u.id
    where s.id = account_session and u.id = guardian_id and u.email_confirmed_at is not null
      and p.account_role = 'guardian'
      and not exists (select 1 from public.outclass_family_sessions f where f.session_id = s.id);
  if parent_email is null then return 'locked'; end if;

  if child_id is not null then
    select * into previous from public.outclass_child_profiles where id = child_id and guardian_user_id = guardian_id;
    if not found then return 'missing'; end if;
  elsif learner is null then
    return 'missing';
  elsif exists (select 1 from public.outclass_child_profiles where id = learner and guardian_user_id = guardian_id) then
    return learner::text;
  elsif (select count(*) from public.outclass_child_profiles where guardian_user_id = guardian_id) >= 3 then
    return 'limit';
  end if;

  if (child_under_13 or grade <= 8) and not consent_available and
    (previous.id is null or not (previous.under_13 or previous.current_grade <= 8)) then
    return 'consent_unavailable';
  end if;
  school := case when grade <= 5 then 'elementary' when grade <= 8 then 'middle_school'
    when grade <= 12 then 'high_school' else 'college' end;

  if child_id is null then
    insert into public.outclass_learner_identities (id, auth_user_id) values (learner, guardian_id);
    insert into public.outclass_profiles (user_id, display_name, school_status, current_grade,
      primary_goal, focus_subjects, daily_bridge_goal, parent_email, guardian_verified_at)
      values (learner, name, school, grade, goal, subjects, daily_target, parent_email, now());
    insert into public.outclass_child_profiles (id, guardian_user_id, display_name, avatar_color, school_status,
      current_grade, primary_goal, focus_subjects, daily_goal_target, under_13)
      values (learner, guardian_id, name, avatar, school, grade, goal, subjects, daily_target, child_under_13);
  else
    update public.outclass_profiles set display_name = name, school_status = school, current_grade = grade,
      primary_goal = goal, focus_subjects = subjects, daily_bridge_goal = daily_target where user_id = learner;
    update public.outclass_child_profiles set avatar_color = avatar, under_13 = child_under_13 where id = learner;
  end if;
  return learner::text;
end;
$$;

create or replace function public.outclass_switch_family_child(guardian_id uuid, account_session uuid, child_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(guardian_id::text, 2));
  insert into public.outclass_family_sessions (session_id, guardian_user_id, active_learner_id)
    select s.id, s.user_id, c.id from auth.sessions s
      join public.outclass_profiles p on p.user_id = s.user_id
      join public.outclass_child_profiles c on c.guardian_user_id = s.user_id
      where s.id = account_session and s.user_id = guardian_id and p.account_role = 'guardian' and c.id = child_id
    on conflict (session_id) do nothing;
  return found or exists (
    select 1 from public.outclass_family_sessions
      where session_id = account_session and guardian_user_id = guardian_id and active_learner_id = child_id
  );
end;
$$;

create or replace function public.outclass_take_guardian_unlock_attempt(guardian_id uuid, account_session uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  verifier text;
  token uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(guardian_id::text, 2));
  select p.guardian_pin_hash, f.lock_token into verifier, token
    from public.outclass_family_sessions f join public.outclass_profiles p on p.user_id = f.guardian_user_id
    where f.session_id = account_session and f.guardian_user_id = guardian_id and p.account_role = 'guardian';
  if not found then return jsonb_build_object('status', 'unavailable'); end if;

  insert into public.outclass_guardian_unlock_limits as u (guardian_user_id, window_started_at, attempts)
    values (guardian_id, now(), 1)
    on conflict (guardian_user_id) do update set
      attempts = case when u.window_started_at <= now() - interval '10 minutes' then 1 else u.attempts + 1 end,
      window_started_at = case when u.window_started_at <= now() - interval '10 minutes' then now() else u.window_started_at end
    where u.window_started_at <= now() - interval '10 minutes' or u.attempts < 5;
  if not found then return jsonb_build_object('status', 'rate_limited'); end if;
  return jsonb_build_object('status', 'attempt', 'pin_hash', verifier, 'lock_token', token);
end;
$$;

create or replace function public.outclass_unlock_family_session(guardian_id uuid, account_session uuid, token uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(guardian_id::text, 2));
  delete from public.outclass_family_sessions
    where session_id = account_session and guardian_user_id = guardian_id and lock_token = token;
  if not found then return false; end if;
  delete from public.outclass_guardian_unlock_limits where guardian_user_id = guardian_id;
  return true;
end;
$$;

create or replace function public.outclass_daily_bridge_progress_for(learner_id uuid)
returns table (completed integer, bonus_xp integer)
language sql stable security invoker set search_path = '' as $$
  select count(*)::integer, coalesce(max(daily_goal_bonus_xp), 0)::integer
  from public.outclass_progress_events
  where user_id = learner_id and kind = 'lesson'
    and occurred_at >= date_trunc('day', now(), 'UTC')
    and occurred_at < date_trunc('day', now(), 'UTC') + interval '24 hours';
$$;

revoke execute on function public.outclass_get_family_context(uuid, uuid),
  public.outclass_save_guardian_account(uuid, uuid, text),
  public.outclass_save_child_profile(uuid, uuid, uuid, text, text, integer, public.outclass_primary_goal, text[], integer, boolean, boolean, uuid),
  public.outclass_switch_family_child(uuid, uuid, uuid), public.outclass_take_guardian_unlock_attempt(uuid, uuid),
  public.outclass_unlock_family_session(uuid, uuid, uuid), public.outclass_daily_bridge_progress_for(uuid)
  from public, anon, authenticated;
grant execute on function public.outclass_get_family_context(uuid, uuid),
  public.outclass_save_guardian_account(uuid, uuid, text),
  public.outclass_save_child_profile(uuid, uuid, uuid, text, text, integer, public.outclass_primary_goal, text[], integer, boolean, boolean, uuid),
  public.outclass_switch_family_child(uuid, uuid, uuid), public.outclass_take_guardian_unlock_attempt(uuid, uuid),
  public.outclass_unlock_family_session(uuid, uuid, uuid), public.outclass_daily_bridge_progress_for(uuid) to service_role;
