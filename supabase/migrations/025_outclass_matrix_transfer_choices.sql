-- Replace the two malformed matrix questions in the generated lesson and open runs.
with repair as (
  select
    'Solve the system: 2x + y = 7 and x - y = 1.' as anchor_prompt,
    'Write a 2×2 matrix A that maps (1,0) to (3,1) and (0,1) to (2,4).' as first_prompt,
    'Given A = [[2, -1],[1, 3]] and b = [5,4], solve A x = b for x.' as second_prompt
), patches as (
  select repair.*,
    jsonb_build_object(
      'prompt', first_prompt || E'\n1. [[3,1],[2,4]]\n2. [[2,3],[4,1]]\n3. [[3,2],[1,4]]\n4. [[3,2],[4,1]]',
      'expectedResponse', E'[[3,2],[1,4]]\nThe first column is A(1,0) = (3,1), and the second is A(0,1) = (2,4).',
      'hints', jsonb_build_array(
        'Compute the product with (1,0) and then with (0,1).',
        'The first product picks out the first column, and the second product picks out the second.'
      )
    ) as first_patch,
    jsonb_build_object(
      'prompt', second_prompt || E'\n1. [[1],[1]]\n2. [[19/7],[3/7]]\n3. [[19/7],[-3/7]]\n4. [[3/7],[19/7]]',
      'expectedResponse', E'[[19/7],[3/7]]\nThe rows give 2x₁ − x₂ = 5 and x₁ + 3x₂ = 4. Adding three times the first equation to the second gives 7x₁ = 19, then x₂ = 3/7.',
      'hints', jsonb_build_array(
        'Turn each row of A into an equation in the two entries of x.',
        'Multiply the first equation by 3 and add it to the second to eliminate the second entry.'
      )
    ) as second_patch
  from repair
), bank as (
  update public.outclass_item_bank as item
  set payload_json = jsonb_set(item.payload_json, '{transfer}', jsonb_build_array(
    (item.payload_json #> '{transfer,0}') || patches.first_patch,
    (item.payload_json #> '{transfer,1}') || patches.second_patch
  ))
  from patches
  where item.item_type = 'visual_bridge'
    and item.is_ai_generated
    and item.payload_json #>> '{anchor,prompt}' = patches.anchor_prompt
    and item.payload_json #>> '{transfer,0,prompt}' = patches.first_prompt
    and item.payload_json #>> '{transfer,1,prompt}' = patches.second_prompt
  returning item.id
), runs as (
  update public.outclass_lesson_runs as run
  set payload_json = jsonb_set(run.payload_json, '{transfer}', jsonb_build_array(
      (run.payload_json #> '{transfer,0}') || patches.first_patch,
      (run.payload_json #> '{transfer,1}') || patches.second_patch
    )),
    version = run.version + 1
  from patches
  where run.widget = 'visual_bridge'
    and run.stage < 5
    and run.payload_json #>> '{anchor,prompt}' = patches.anchor_prompt
    and run.payload_json #>> '{transfer,0,prompt}' = patches.first_prompt
    and run.payload_json #>> '{transfer,1,prompt}' = patches.second_prompt
  returning run.id
)
select (select count(*) from bank) as bank_items_fixed,
  (select count(*) from runs) as active_runs_fixed;
