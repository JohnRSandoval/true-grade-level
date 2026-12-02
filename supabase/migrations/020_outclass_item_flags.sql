alter table public.outclass_item_bank
  add column flag_count integer not null default 0 check (flag_count >= 0);

create table public.outclass_item_flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  learner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id uuid not null references public.outclass_item_bank (id) on delete cascade,
  skill_node_id uuid not null references public.outclass_skill_nodes (id),
  context text not null check (context in ('diagnostic', 'lesson', 'retention')),
  activity_id uuid not null,
  lesson_stage smallint,
  reason text not null check (reason in ('wrong_answer', 'ambiguous', 'wrong_grade_level', 'broken_widget', 'other')),
  note text check (char_length(note) <= 240 and note !~ E'[\\r\\n]'),
  created_at timestamptz not null default now(),
  unique (user_id, item_id),
  check ((context = 'lesson' and lesson_stage between 1 and 4) is true
    or (context <> 'lesson' and lesson_stage is null))
);

create index outclass_item_flags_item_idx on public.outclass_item_flags (item_id);
create index outclass_item_flags_learner_idx on public.outclass_item_flags (learner_id);

alter table public.outclass_item_flags enable row level security;
revoke all on public.outclass_item_flags from public, anon, authenticated;
grant select on public.outclass_item_flags to authenticated, service_role;
grant insert (item_id, context, activity_id, lesson_stage, reason, note) on public.outclass_item_flags to authenticated;

create policy outclass_item_flags_read_own on public.outclass_item_flags
  for select to authenticated using (user_id = (select auth.uid()));
create policy outclass_item_flags_insert_own on public.outclass_item_flags
  for insert to authenticated with check (user_id = (select auth.uid()) and learner_id = user_id);

-- Only an item shown in the specified activity is eligible. The activity check
-- also accepts a recently answered diagnostic item or a lesson stage just left.
create function public.outclass_validate_item_flag()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  bank_type public.outclass_item_type;
  was_shown boolean;
begin
  select bank.skill_node_id, bank.item_type into new.skill_node_id, bank_type
    from public.outclass_item_bank bank where bank.id = new.item_id;

  case new.context
    when 'diagnostic' then
      was_shown := bank_type = 'mcq' and exists (
        select 1 from public.outclass_diagnostic_sessions session
        where session.id = new.activity_id and session.user_id = new.learner_id
          and session.runner_state @> '{"version":1}'::jsonb
          and (session.runner_state->>'questionId' = new.item_id::text
            or session.responses_json @> jsonb_build_array(jsonb_build_object('item_id', new.item_id)))
      );
    when 'lesson' then
      was_shown := exists (
        select 1 from public.outclass_lesson_runs run
        where run.id = new.activity_id and run.user_id = new.learner_id
          and run.bank_item_id = new.item_id and new.lesson_stage between 1 and 4 and new.lesson_stage <= run.stage
      );
    when 'retention' then
      was_shown := new.skill_node_id = new.activity_id and exists (
        select 1 from public.outclass_user_skill_states skill
        where skill.user_id = new.learner_id and skill.skill_node_id = new.activity_id
          and skill.status = 'mastered' and skill.next_review_at <= now()
      ) and new.item_id = (
        select bank.id from public.outclass_item_bank bank
        where bank.skill_node_id = new.activity_id and bank.item_type = 'mcq' and not bank.is_ai_generated
        order by bank.id limit 1
      );
    else
      was_shown := false;
  end case;

  if was_shown is distinct from true then
    raise exception 'Item not found in this activity' using errcode = 'P0002';
  end if;
  new.note := nullif(btrim(new.note), '');
  return new;
end;
$$;

create function public.outclass_count_item_flag()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.outclass_item_bank set flag_count = flag_count + 1 where id = new.item_id;
  else
    update public.outclass_item_bank set flag_count = greatest(0, flag_count - 1) where id = old.item_id;
  end if;
  return null;
end;
$$;

create trigger outclass_validate_item_flag before insert on public.outclass_item_flags
  for each row execute function public.outclass_validate_item_flag();
create trigger outclass_count_item_flag after insert or delete on public.outclass_item_flags
  for each row execute function public.outclass_count_item_flag();

revoke execute on function public.outclass_validate_item_flag(), public.outclass_count_item_flag()
  from public, anon, authenticated;

create function public.outclass_report_item(
  reporter_id uuid, learner_id uuid, bank_item uuid, activity uuid, report_context text, report_reason text,
  report_note text default null, report_stage smallint default null
)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.outclass_item_flags (user_id, learner_id, item_id, activity_id, context, reason, note, lesson_stage)
  values (reporter_id, learner_id, bank_item, activity, report_context, report_reason, report_note, report_stage)
  on conflict on constraint outclass_item_flags_user_id_item_id_key do nothing;
  return found;
end;
$$;

revoke execute on function public.outclass_report_item(uuid, uuid, uuid, uuid, text, text, text, smallint)
  from public, anon, authenticated;
grant execute on function public.outclass_report_item(uuid, uuid, uuid, uuid, text, text, text, smallint) to service_role;

-- Preserve the identity of a lesson payload across different learners and retries,
-- including seeded lessons that previously existed only in individual runs.
create function public.outclass_store_lesson_item(
  source_node uuid, target_node uuid, lesson_widget public.outclass_widget, lesson_payload jsonb, ai_generated boolean
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  payload_key text := 'lesson-payload:' || source_node || ':' || target_node || ':' || lesson_widget || ':' || md5(lesson_payload::text);
  stored_id uuid;
  stored_flags integer;
begin
  select bank.id, bank.flag_count into stored_id, stored_flags from public.outclass_item_bank bank
    where bank.source_strength_node_id = source_node and bank.skill_node_id = target_node
      and bank.item_type = lesson_widget::text::public.outclass_item_type and bank.payload_json = lesson_payload
    order by bank.created_at, bank.id limit 1;
  if found then
    return case when stored_flags < 3 then stored_id end;
  end if;

  insert into public.outclass_item_bank (
    source_strength_node_id, skill_node_id, item_type, difficulty, payload_json, is_ai_generated, generation_key
  )
  select source_node, target_node, lesson_widget::text::public.outclass_item_type,
    target.irt_difficulty, lesson_payload, ai_generated, payload_key
  from public.outclass_skill_nodes target where target.id = target_node
  on conflict (generation_key) do nothing returning id into stored_id;
  if found then return stored_id; end if;

  select bank.id, bank.flag_count into stored_id, stored_flags from public.outclass_item_bank bank
    where bank.generation_key = payload_key and bank.payload_json = lesson_payload;
  return case when stored_flags < 3 then stored_id end;
end;
$$;

revoke execute on function public.outclass_store_lesson_item(uuid, uuid, public.outclass_widget, jsonb, boolean)
  from public, anon, authenticated;
grant execute on function public.outclass_store_lesson_item(uuid, uuid, public.outclass_widget, jsonb, boolean) to service_role;

update public.outclass_lesson_runs run
set bank_item_id = public.outclass_store_lesson_item(run.source_node_id, run.target_node_id, run.widget, run.payload_json, false)
where run.bank_item_id is null;
