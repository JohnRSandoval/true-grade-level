alter table public.outclass_profiles
  add column acquisition_source text,
  add column acquisition_meta jsonb;

create function public.outclass_record_acquisition(learner_id uuid, first_touch jsonb)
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
    if jsonb_typeof(first_touch -> field) = 'string' and label ~ '^[A-Za-z0-9][A-Za-z0-9_. ~-]{0,79}$' then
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

create function public.outclass_capture_signup_source()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(new.raw_user_meta_data -> 'outclass_acquisition') = 'object' then
    perform public.outclass_record_acquisition(new.id, new.raw_user_meta_data -> 'outclass_acquisition');
  end if;
  return new;
end;
$$;

create trigger outclass_capture_signup_source
after insert on auth.users for each row
execute function public.outclass_capture_signup_source();

revoke execute on function public.outclass_capture_signup_source() from public, anon, authenticated;
revoke execute on function public.outclass_record_acquisition(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.outclass_record_acquisition(uuid, jsonb) to service_role;
