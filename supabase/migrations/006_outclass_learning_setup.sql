alter type public.outclass_school_status add value if not exists 'elementary_school' before 'middle_school';

alter table public.outclass_profiles
  drop constraint outclass_profiles_current_grade_check,
  add constraint outclass_profiles_current_grade_check check (current_grade between 0 and 18),
  add column imported_subject_priors jsonb
    check (imported_subject_priors is null or jsonb_typeof(imported_subject_priors) = 'object');

-- Profile setup runs through the verified onboarding handler.
revoke insert (school_status, current_grade, primary_goal, focus_subjects, parent_email),
  update (school_status, current_grade, primary_goal, focus_subjects, parent_email)
  on public.outclass_profiles from authenticated;

alter table public.outclass_item_bank add column generation_key text unique;

create table public.outclass_generation_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null,
  requests integer not null check (requests > 0)
);

create table public.outclass_generation_leases (
  cache_key text primary key,
  owner_token uuid not null,
  expires_at timestamptz not null
);

alter table public.outclass_generation_limits enable row level security;
alter table public.outclass_generation_leases enable row level security;
revoke all on public.outclass_generation_limits, public.outclass_generation_leases
  from public, anon, authenticated;

create function public.outclass_take_generation_request(learner_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with taken as (
    insert into public.outclass_generation_limits as limits (user_id, window_started_at, requests)
    values (learner_id, now(), 1)
    on conflict (user_id) do update
      set requests = case when limits.window_started_at <= now() - interval '1 minute'
                          then 1 else limits.requests + 1 end,
          window_started_at = case when limits.window_started_at <= now() - interval '1 minute'
                                   then now() else limits.window_started_at end
      where limits.window_started_at <= now() - interval '1 minute' or limits.requests < 30
    returning 1
  ) select exists (select 1 from taken)
$$;

create function public.outclass_claim_generation(request_key text, request_token uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with claimed as (
    insert into public.outclass_generation_leases as leases (cache_key, owner_token, expires_at)
    values (request_key, request_token, now() + interval '40 seconds')
    on conflict (cache_key) do update
      set owner_token = excluded.owner_token, expires_at = excluded.expires_at
      where leases.expires_at <= now()
    returning 1
  ) select exists (select 1 from claimed)
$$;

create function public.outclass_release_generation(request_key text, request_token uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.outclass_generation_leases
  where cache_key = request_key and owner_token = request_token
$$;

revoke execute on function
  public.outclass_take_generation_request(uuid),
  public.outclass_claim_generation(text, uuid),
  public.outclass_release_generation(text, uuid)
  from public, anon, authenticated;
grant execute on function
  public.outclass_take_generation_request(uuid),
  public.outclass_claim_generation(text, uuid),
  public.outclass_release_generation(text, uuid)
  to service_role;
