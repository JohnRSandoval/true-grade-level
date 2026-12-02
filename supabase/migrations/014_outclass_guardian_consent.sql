alter table public.outclass_profiles add column guardian_verified_at timestamptz;

create table public.outclass_guardian_requests (
  id uuid primary key,
  token_hash text not null unique,
  learner_id uuid references auth.users(id) on delete cascade,
  parent_email text not null,
  requested_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours',
  approved_at timestamptz
);
create index outclass_guardian_request_email_idx on public.outclass_guardian_requests(parent_email);
create index outclass_guardian_request_learner_idx on public.outclass_guardian_requests(learner_id);
create index outclass_guardian_request_expiry_idx on public.outclass_guardian_requests(expires_at);

alter table public.outclass_guardian_requests enable row level security;
revoke all on public.outclass_guardian_requests from public, anon, authenticated;
grant select on public.outclass_guardian_requests to service_role;

create function public.outclass_request_guardian_consent(
  request_id uuid, request_hash text, guardian_email text, existing_learner uuid
) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if existing_learner is not null then
    perform pg_advisory_xact_lock(hashtextextended(existing_learner::text, 0));
  end if;
  perform pg_advisory_xact_lock(hashtextextended(guardian_email, 1));
  delete from public.outclass_guardian_requests where expires_at <= now();

  if exists (
    select 1 from public.outclass_guardian_requests
    where (parent_email = guardian_email or learner_id = existing_learner)
      and requested_at > now() - interval '1 minute'
  ) or (
    select count(*) from public.outclass_guardian_requests
    where (parent_email = guardian_email or learner_id = existing_learner)
      and requested_at > now() - interval '1 hour'
  ) >= 3 then
    return false;
  end if;

  if existing_learner is not null then
    insert into public.outclass_profiles as profile (user_id, parent_email)
    values (existing_learner, guardian_email)
    on conflict (user_id) do update set parent_email = excluded.parent_email
    where profile.guardian_verified_at is null;
    if not found then return false; end if;
  end if;

  insert into public.outclass_guardian_requests (id, token_hash, learner_id, parent_email)
  values (request_id, request_hash, existing_learner, guardian_email);
  return true;
end;
$$;

create function public.outclass_approve_guardian_consent(request_hash text, guardian_user uuid)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  pending public.outclass_guardian_requests%rowtype;
  guardian_email text;
begin
  select * into pending from public.outclass_guardian_requests
    where token_hash = request_hash and expires_at > now() and approved_at is null for update;
  if not found then return false; end if;

  select lower(email) into guardian_email from auth.users
    where id = guardian_user and email_confirmed_at is not null;
  if guardian_email is distinct from pending.parent_email then return false; end if;

  if pending.learner_id is not null then
    if pending.learner_id = guardian_user then return false; end if;
    update public.outclass_profiles set guardian_verified_at = now()
      where user_id = pending.learner_id and parent_email = pending.parent_email and guardian_verified_at is null;
  else
    insert into public.outclass_profiles as profile (user_id, parent_email, guardian_verified_at)
    values (guardian_user, pending.parent_email, now())
    on conflict (user_id) do update
    set parent_email = excluded.parent_email,
        guardian_verified_at = coalesce(profile.guardian_verified_at, excluded.guardian_verified_at)
    where profile.parent_email = excluded.parent_email
       or (profile.school_status is null and profile.parent_email is null);
  end if;
  if not found then return false; end if;

  update public.outclass_guardian_requests set approved_at = now() where id = pending.id;
  return true;
end;
$$;

revoke execute on function public.outclass_request_guardian_consent(uuid, text, text, uuid),
  public.outclass_approve_guardian_consent(text, uuid) from public, anon, authenticated;
grant execute on function public.outclass_request_guardian_consent(uuid, text, text, uuid),
  public.outclass_approve_guardian_consent(text, uuid) to service_role;
