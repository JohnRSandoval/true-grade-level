create function public.outclass_admin_sprint_funnel()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with bounds as (
    select now() - interval '720 hours' as since, now() as snapshot_at
  ),
  attempts as materialized (
    select attempt.id, attempt.created_at, attempt.completed_at, attempt.result_json is not null as has_result
    from public.outclass_sprint_attempts attempt cross join bounds
    where attempt.schema_version = 2 and attempt.created_at between bounds.since and bounds.snapshot_at
  ),
  completed as materialized (
    select attempt.id, attempt.completed_at
    from attempts attempt cross join bounds
    where attempt.has_result and attempt.completed_at between attempt.created_at and bounds.snapshot_at
  ),
  totals as (
    select count(*) as completed, count(*) filter (where exists (
      select 1
      from public.outclass_profiles profile
        join public.outclass_learner_identities identity
          on identity.id = profile.user_id and identity.auth_user_id = profile.user_id
        join auth.users account on account.id = identity.auth_user_id
      where profile.imported_result_slug = completed.id and profile.imported_result_signup
        and profile.acquisition_source = '3min-check'
        and account.created_at between completed.completed_at and profile.imported_result_at
        and profile.imported_result_at <= bounds.snapshot_at
    )) as signups
    from completed cross join bounds
  )
  select jsonb_build_object(
    'windowDays', 30, 'since', bounds.since, 'asOf', bounds.snapshot_at,
    'started', (select count(*) from attempts), 'completed', totals.completed, 'signups', totals.signups,
    'signupRate', totals.signups::numeric / nullif(totals.completed, 0)
  )
  from totals cross join bounds;
$$;

revoke execute on function public.outclass_admin_sprint_funnel() from public, anon, authenticated;
grant execute on function public.outclass_admin_sprint_funnel() to service_role;
