alter table public.outclass_achievements
  add column rarity text not null default 'bronze' check (rarity in ('bronze', 'silver', 'gold', 'iridescent'));

update public.outclass_achievements
set rarity = case
  when id in ('six-subjects', 'full-spectrum') then 'iridescent'
  when id in ('polymath-explorer', 'grade-leap', 'seven-day-streak', 'three-subjects') then 'gold'
  when id in ('cross-domain-transfer', 'three-day-streak', 'five-skills', 'first-upgrade') then 'silver'
  else 'bronze'
end;

-- NULL follows the automatic default, while an empty list is an intentional choice.
alter table public.outclass_profiles
  add column showcase_badge_ids text[] check (cardinality(showcase_badge_ids) <= 3);

create function public.outclass_effective_showcase(learner_id uuid, pinned_ids text[])
returns text[] language sql stable set search_path = '' as $$
  select coalesce(pinned_ids, array(
    select earned.achievement_id
    from public.outclass_user_achievements earned
    join public.outclass_achievements badge on badge.id = earned.achievement_id
    where earned.user_id = learner_id
    order by case badge.rarity when 'iridescent' then 4 when 'gold' then 3 when 'silver' then 2 else 1 end desc,
      earned.unlocked_at desc, earned.achievement_id
    limit 3
  ));
$$;

create function public.outclass_set_showcase_badge(learner_id uuid, badge_id text, pinned boolean)
returns text[] language plpgsql set search_path = '' as $$
declare chosen text[];
begin
  select profile.showcase_badge_ids into chosen
    from public.outclass_profiles profile where profile.user_id = learner_id for update;
  if not found or not exists (
    select 1 from public.outclass_user_achievements owned
    where owned.user_id = learner_id and owned.achievement_id = badge_id
  ) then
    raise exception using errcode = '22023', message = 'Only an unlocked badge can be pinned.';
  end if;
  chosen := public.outclass_effective_showcase(learner_id, chosen);
  if pinned and not badge_id = any(chosen) then
    if cardinality(chosen) >= 3 then
      raise exception using errcode = '22023', message = 'Unpin a badge before adding another.';
    end if;
    chosen := array_append(chosen, badge_id);
  elsif not pinned then
    chosen := array_remove(chosen, badge_id);
  end if;
  update public.outclass_profiles set showcase_badge_ids = chosen where user_id = learner_id;
  return chosen;
end;
$$;

create or replace function public.outclass_get_public_map(snapshot_slug uuid)
returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'grades', s.grades, 'peakDelta', s.peak_delta, 'velocity', s.velocity,
    'showcase', coalesce((
      select jsonb_agg(jsonb_build_object('id', badge.id, 'title', badge.title, 'rarity', badge.rarity) order by chosen.position)
      from unnest(public.outclass_effective_showcase(s.user_id, p.showcase_badge_ids)) with ordinality chosen(id, position)
      join public.outclass_user_achievements owned on owned.user_id = s.user_id and owned.achievement_id = chosen.id
      join public.outclass_achievements badge on badge.id = chosen.id
    ), '[]'::jsonb)
  )
  from public.outclass_public_maps s
  join public.outclass_profiles p using (user_id)
  where s.slug = snapshot_slug and p.parent_email is null
    and p.school_status in ('high_school', 'college', 'out_of_school');
$$;

revoke execute on function public.outclass_effective_showcase(uuid, text[]) from public, anon, authenticated;
revoke execute on function public.outclass_set_showcase_badge(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.outclass_effective_showcase(uuid, text[]) to service_role;
grant execute on function public.outclass_set_showcase_badge(uuid, text, boolean) to service_role;
