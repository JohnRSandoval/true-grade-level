-- Email opt-ins collected before the result reveal. Contacts are
-- independent of diagnostic attempts, learning progress, and public shares.
create table public.pilot_marketing_contacts (
  email text primary key check (
    email = lower(btrim(email)) and char_length(email) between 3 and 254
  ),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  early_access_interest boolean not null default false,
  consented_at timestamptz not null,
  consent_version text not null,
  source text not null
);

alter table public.pilot_marketing_contacts enable row level security;
revoke all on table public.pilot_marketing_contacts from public, anon, authenticated;
grant select, insert, update, delete on table public.pilot_marketing_contacts to service_role;
