-- The starter graph already defines Three subjects. Award it with other progress badges.
create function public.outclass_award_three_subjects()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.outclass_user_achievements
    where user_id = new.user_id and achievement_id = 'three-subjects'
  ) and (
    select count(distinct node.subject_id)
    from public.outclass_user_skill_states as skill
    join public.outclass_skill_nodes as node on node.id = skill.skill_node_id
    where skill.user_id = new.user_id and skill.status = 'mastered'
  ) >= 3 then
    insert into public.outclass_user_achievements (user_id, achievement_id)
    select new.user_id, id from public.outclass_achievements where id = 'three-subjects'
    on conflict do nothing;

    if found then
      new.earned_achievements := array_append(new.earned_achievements, 'three-subjects');
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.outclass_award_three_subjects() from public, anon, authenticated;

create trigger outclass_award_three_subjects
before update of earned_achievements on public.outclass_progress_events
for each row execute function public.outclass_award_three_subjects();

insert into public.outclass_user_achievements (user_id, achievement_id)
select skill.user_id, badge.id
from public.outclass_user_skill_states as skill
join public.outclass_skill_nodes as node on node.id = skill.skill_node_id
cross join public.outclass_achievements as badge
where skill.status = 'mastered' and badge.id = 'three-subjects'
group by skill.user_id, badge.id
having count(distinct node.subject_id) >= 3
on conflict do nothing;
