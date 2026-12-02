create table public.outclass_public_maps (
  user_id uuid primary key references auth.users (id) on delete cascade,
  slug uuid not null unique default gen_random_uuid(),
  grades jsonb not null,
  peak_delta jsonb,
  velocity integer not null check (velocity >= 0),
  published_at timestamptz not null default now()
);

alter table public.outclass_public_maps enable row level security;
revoke all on public.outclass_public_maps from public, anon, authenticated;
grant select on public.outclass_public_maps to authenticated;
grant select, insert, delete on public.outclass_public_maps to service_role;
create policy "Learners can view their own public map"
  on public.outclass_public_maps for select to authenticated
  using ((select auth.uid()) = user_id);

create function public.outclass_publish_map(learner_id uuid, skill_grades jsonb, best_delta jsonb, skills_per_week integer)
returns uuid
language plpgsql
set search_path = ''
as $$
declare published_slug uuid;
begin
  perform 1 from public.outclass_profiles
    where user_id = learner_id and parent_email is null
      and school_status in ('high_school', 'college', 'out_of_school')
    for update;
  if not found then
    return null;
  end if;

  insert into public.outclass_public_maps (user_id, grades, peak_delta, velocity)
    values (learner_id, skill_grades, best_delta, skills_per_week)
    on conflict (user_id) do nothing
    returning slug into published_slug;

  if published_slug is null then
    select slug into published_slug from public.outclass_public_maps where user_id = learner_id;
  end if;
  return published_slug;
end;
$$;

create function public.outclass_get_public_map(snapshot_slug uuid)
returns jsonb
language sql stable
set search_path = ''
as $$
  select jsonb_build_object('grades', s.grades, 'peakDelta', s.peak_delta, 'velocity', s.velocity)
    from public.outclass_public_maps s
    join public.outclass_profiles p using (user_id)
    where s.slug = snapshot_slug and p.parent_email is null
      and p.school_status in ('high_school', 'college', 'out_of_school');
$$;

create function public.outclass_revoke_map_after_profile_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.parent_email is not null or new.school_status is null
     or new.school_status not in ('high_school', 'college', 'out_of_school') then
    delete from public.outclass_public_maps where user_id = new.user_id;
  end if;
  return new;
end;
$$;

create trigger outclass_revoke_map_after_profile_change
  after update of school_status, parent_email on public.outclass_profiles
  for each row execute function public.outclass_revoke_map_after_profile_change();

revoke execute on function public.outclass_publish_map(uuid, jsonb, jsonb, integer) from public, anon, authenticated;
revoke execute on function public.outclass_get_public_map(uuid) from public, anon, authenticated;
revoke execute on function public.outclass_revoke_map_after_profile_change() from public, anon, authenticated;
grant execute on function public.outclass_publish_map(uuid, jsonb, jsonb, integer) to service_role;
grant execute on function public.outclass_get_public_map(uuid) to service_role;
