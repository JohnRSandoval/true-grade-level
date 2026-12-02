-- Repair the original choices for this generated anchor. Bump the version of
-- open runs so submissions made from the previous choices reload the question.
with repair as (
  select
    'Solve the system: 2x + y = 7 and x - y = 1.' as prompt,
    '["x=3, y=1", "x=2, y=3", "x=4, y=-1", "x=1, y=5"]'::jsonb as old_options,
    jsonb_build_object(
      'options', '["x=8/3, y=5/3", "x=2, y=3", "x=4, y=-1", "x=1, y=5"]'::jsonb,
      'correctIndex', 0,
      'explanation', 'Add the equations to get 3x = 8. Then x = 8/3 and y = x - 1 = 5/3.'
    ) as anchor_patch
), bank as (
  update public.outclass_item_bank as item
  set payload_json = jsonb_set(item.payload_json, '{anchor}',
    (item.payload_json -> 'anchor') || repair.anchor_patch)
  from repair
  where item.item_type = 'visual_bridge'
    and item.is_ai_generated
    and item.payload_json #>> '{anchor,prompt}' = repair.prompt
    and item.payload_json #> '{anchor,options}' = repair.old_options
  returning item.id
), runs as (
  update public.outclass_lesson_runs as run
  set payload_json = jsonb_set(run.payload_json, '{anchor}',
      (run.payload_json -> 'anchor') || repair.anchor_patch),
    version = run.version + 1
  from repair
  where run.widget = 'visual_bridge'
    and run.stage = 1
    and run.payload_json #>> '{anchor,prompt}' = repair.prompt
    and run.payload_json #> '{anchor,options}' = repair.old_options
  returning run.id
)
select (select count(*) from bank) as bank_items_fixed,
  (select count(*) from runs) as active_runs_fixed;
