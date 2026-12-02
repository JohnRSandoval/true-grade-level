-- A DEV-12 project may not yet have the onboarding enum value from DEV-13.
do $$
begin
  if exists (
    select 1 from pg_enum
    where enumtypid = 'public.outclass_school_status'::regtype
      and enumlabel = 'elementary_school'
  ) then
    alter type public.outclass_school_status rename value 'elementary_school' to 'elementary';
  else
    alter type public.outclass_school_status add value if not exists 'elementary' before 'middle_school';
  end if;
end $$;

alter type public.outclass_skill_tier add value 'elementary' before 'middle_school';

alter table public.outclass_profiles
  drop constraint outclass_profiles_current_grade_check,
  add constraint outclass_profiles_current_grade_check check (current_grade between 0 and 18);

alter table public.outclass_skill_nodes
  drop constraint outclass_skill_nodes_grade_equivalent_check,
  add constraint outclass_skill_nodes_grade_equivalent_check check (grade_equivalent between 0 and 18);
