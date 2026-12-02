alter table public.outclass_profiles
  add column daily_bridge_goal smallint not null default 3 check (daily_bridge_goal in (1, 3, 5));

grant update (daily_bridge_goal) on public.outclass_profiles to authenticated;

alter table public.outclass_progress_events
  add column daily_goal_bonus_xp smallint not null default 0 check (daily_goal_bonus_xp in (0, 10));

-- Count the existing idempotent lesson receipts instead of maintaining a second completion counter.
create function public.outclass_daily_bridge_progress()
returns table (completed integer, bonus_xp integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::integer, coalesce(max(daily_goal_bonus_xp), 0)::integer
  from public.outclass_progress_events
  where user_id = (select auth.uid())
    and kind = 'lesson'
    and occurred_at >= date_trunc('day', now(), 'UTC')
    and occurred_at < date_trunc('day', now(), 'UTC') + interval '24 hours';
$$;

revoke execute on function public.outclass_daily_bridge_progress() from public, anon;
grant execute on function public.outclass_daily_bridge_progress() to authenticated;

-- The regular progress writer also locks the profile, so the final lesson and bonus
-- share a transaction and concurrent completions cannot both award the daily bonus.
create function public.outclass_award_daily_bridge_bonus()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  day_start timestamptz := date_trunc('day', new.occurred_at, 'UTC');
  goal smallint;
  completed integer;
  bonus smallint;
begin
  select daily_bridge_goal into strict goal from public.outclass_profiles
    where user_id = new.user_id for update;
  select count(*), coalesce(max(daily_goal_bonus_xp), 0) into completed, bonus
    from public.outclass_progress_events
    where user_id = new.user_id and kind = 'lesson'
      and occurred_at >= day_start and occurred_at < day_start + interval '24 hours';
  if completed + 1 >= goal and bonus = 0 then
    new.daily_goal_bonus_xp := 10;
    new.xp_awarded := new.xp_awarded + new.daily_goal_bonus_xp;
    update public.outclass_profiles set xp = xp + new.daily_goal_bonus_xp where user_id = new.user_id;
  end if;
  return new;
end
$$;

revoke execute on function public.outclass_award_daily_bridge_bonus() from public, anon, authenticated;

create trigger outclass_award_daily_bridge_bonus
before insert on public.outclass_progress_events
for each row when (new.kind = 'lesson')
execute function public.outclass_award_daily_bridge_bonus();
