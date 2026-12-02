update public.outclass_item_bank
set payload_json = payload_json || '{"mentalMathOnly": true}'::jsonb
where item_type = 'mcq'
  and not is_ai_generated
  and generation_key in (
    'starter:math-addition-within-twenty',
    'starter:math-equal-groups',
    'starter:math-add-like-fractions'
  )
  and not (payload_json ? 'mentalMathOnly');
