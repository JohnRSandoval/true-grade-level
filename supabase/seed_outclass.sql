-- Run after the Outclass migration. Re-running preserves existing node IDs.
-- Keep the temporary seed data and all writes within a single SQL statement.
do $$
begin

insert into public.outclass_subjects (id, title, sort_order)
values
  ('reading', 'Reading', 1),
  ('writing', 'Writing', 2),
  ('math', 'Math', 3),
  ('science', 'Science', 4),
  ('engineering', 'Engineering', 5),
  ('arts', 'Arts', 6)
on conflict (id) do update set title = excluded.title, sort_order = excluded.sort_order;

create temporary table outclass_starter_nodes (
  subject_id text not null,
  slug text primary key,
  title text not null,
  tier public.outclass_skill_tier not null,
  grade_equivalent numeric not null,
  irt_difficulty numeric not null,
  prerequisites text[] not null default '{}'
) on commit drop;

insert into outclass_starter_nodes
  (subject_id, slug, title, tier, grade_equivalent, irt_difficulty, prerequisites)
values
  ('reading', 'reading-main-idea', 'Identify the main idea', 'middle_school', 6, -2.25, '{}'),
  ('reading', 'reading-context-clues', 'Infer word meanings from context', 'middle_school', 7, -1.9, '{}'),
  ('reading', 'reading-text-evidence', 'Support an inference with text evidence', 'middle_school', 7.5, -1.65, '{reading-main-idea,reading-context-clues}'),
  ('reading', 'reading-theme', 'Trace a theme across a story', 'middle_school', 8, -1.35, '{reading-text-evidence}'),
  ('reading', 'reading-perspective', 'Compare narrator perspectives', 'high_school', 9, -0.95, '{reading-theme}'),
  ('reading', 'reading-argument', 'Distinguish claims, reasons, and evidence', 'high_school', 10, -0.65, '{reading-text-evidence}'),
  ('reading', 'reading-rhetoric', 'Analyze rhetorical choices', 'high_school', 11, -0.25, '{reading-perspective,reading-argument}'),
  ('reading', 'reading-source-reliability', 'Evaluate a source for reliability and bias', 'high_school', 12, 0.1, '{reading-argument}'),
  ('reading', 'reading-synthesis', 'Synthesize evidence across texts', 'college', 13, 0.55, '{reading-source-reliability}'),
  ('reading', 'reading-close-reading', 'Develop and test a close reading', 'college', 14, 0.95, '{reading-rhetoric}'),
  ('reading', 'reading-scholarly-claims', 'Evaluate how scholarly sources support claims', 'college', 15, 1.35, '{reading-synthesis}'),
  ('reading', 'reading-competing-readings', 'Weigh competing interpretations', 'college', 16, 1.8, '{reading-close-reading,reading-scholarly-claims}'),

  ('writing', 'writing-topic-sentence', 'Write a focused topic sentence', 'middle_school', 6, -2.2, '{}'),
  ('writing', 'writing-paragraph', 'Build a paragraph with supporting details', 'middle_school', 7, -1.85, '{writing-topic-sentence}'),
  ('writing', 'writing-transitions', 'Connect ideas with precise transitions', 'middle_school', 7.5, -1.6, '{writing-paragraph}'),
  ('writing', 'writing-revision', 'Revise sentences for clarity', 'middle_school', 8, -1.3, '{writing-paragraph}'),
  ('writing', 'writing-thesis', 'Frame an arguable thesis', 'high_school', 9, -0.95, '{writing-paragraph}'),
  ('writing', 'writing-evidence', 'Integrate and explain evidence', 'high_school', 10, -0.55, '{writing-thesis}'),
  ('writing', 'writing-counterargument', 'Address a counterargument fairly', 'high_school', 11, -0.15, '{writing-evidence}'),
  ('writing', 'writing-structure', 'Revise the structure of an essay', 'high_school', 12, 0.2, '{writing-transitions,writing-counterargument}'),
  ('writing', 'writing-sources', 'Synthesize and cite multiple sources', 'college', 13, 0.55, '{writing-evidence}'),
  ('writing', 'writing-audience', 'Adapt a draft for its audience and genre', 'college', 14, 0.85, '{writing-revision,writing-structure}'),
  ('writing', 'writing-research-argument', 'Build a qualified research argument', 'college', 15, 1.25, '{writing-counterargument,writing-sources}'),
  ('writing', 'writing-peer-revision', 'Revise a substantial draft using peer feedback', 'college', 16, 1.7, '{writing-audience,writing-research-argument}'),

  ('math', 'math-fractions', 'Compare fractions with models', 'middle_school', 6, -2.25, '{}'),
  ('math', 'math-ratios', 'Use ratios and unit rates', 'middle_school', 7, -1.85, '{math-fractions}'),
  ('math', 'math-equations', 'Solve one-variable equations', 'middle_school', 7.5, -1.5, '{}'),
  ('math', 'math-linear-graphs', 'Represent a linear relationship', 'middle_school', 8, -1.15, '{math-ratios,math-equations}'),
  ('math', 'math-linear-systems', 'Solve systems of linear equations', 'high_school', 9, -0.8, '{math-linear-graphs}'),
  ('math', 'math-quadratics', 'Interpret quadratic functions', 'high_school', 10, -0.4, '{math-equations,math-linear-graphs}'),
  ('math', 'math-trig', 'Model with right-triangle trigonometry', 'high_school', 11, -0.1, '{math-ratios}'),
  ('math', 'math-probability', 'Reason with conditional probability', 'high_school', 12, 0.25, '{math-fractions}'),
  ('math', 'math-limits', 'Interpret limits of functions', 'college', 13, 0.65, '{math-quadratics}'),
  ('math', 'math-derivatives', 'Connect derivatives to rates of change', 'college', 14, 1, '{math-limits}'),
  ('math', 'math-linear-algebra', 'Represent linear maps with matrices', 'college', 15, 1.35, '{math-linear-systems}'),
  ('math', 'math-inference', 'Draw inferences from samples', 'college', 16, 1.75, '{math-probability}'),

  ('science', 'science-observations', 'Distinguish observations from inferences', 'middle_school', 6, -2.25, '{}'),
  ('science', 'science-controlled-test', 'Design a controlled comparison', 'middle_school', 7, -1.85, '{science-observations}'),
  ('science', 'science-matter', 'Model matter using particles', 'middle_school', 7.5, -1.5, '{science-observations}'),
  ('science', 'science-evidence', 'Support a scientific claim with evidence', 'middle_school', 8, -1.2, '{science-controlled-test}'),
  ('science', 'science-forces', 'Explain motion using net force', 'high_school', 9, -0.8, '{science-evidence}'),
  ('science', 'science-reactions', 'Balance a reaction using conservation of mass', 'high_school', 10, -0.45, '{science-matter}'),
  ('science', 'science-inheritance', 'Predict patterns of inheritance', 'high_school', 11, -0.1, '{science-evidence}'),
  ('science', 'science-ecosystems', 'Model energy flow through ecosystems', 'high_school', 12, 0.25, '{science-evidence}'),
  ('science', 'science-uncertainty', 'Quantify measurement uncertainty', 'college', 13, 0.6, '{science-controlled-test}'),
  ('science', 'science-kinetics', 'Analyze what changes reaction rates', 'college', 14, 1, '{science-reactions,science-uncertainty}'),
  ('science', 'science-populations', 'Use data to explain changes in allele frequency', 'college', 15, 1.35, '{science-inheritance,science-uncertainty}'),
  ('science', 'science-experimental-design', 'Design an experiment that tests competing explanations', 'college', 16, 1.75, '{science-ecosystems,science-uncertainty}'),

  ('engineering', 'engineering-constraints', 'Identify criteria and constraints', 'middle_school', 6, -2.2, '{}'),
  ('engineering', 'engineering-decomposition', 'Break a system into functional parts', 'middle_school', 7, -1.85, '{}'),
  ('engineering', 'engineering-prototype', 'Build a low-cost prototype', 'middle_school', 7.5, -1.5, '{engineering-constraints,engineering-decomposition}'),
  ('engineering', 'engineering-test', 'Test and revise a prototype', 'middle_school', 8, -1.15, '{engineering-prototype}'),
  ('engineering', 'engineering-algorithms', 'Write an algorithm with branches and loops', 'high_school', 9, -0.8, '{engineering-decomposition}'),
  ('engineering', 'engineering-debugging', 'Isolate the cause of a failing test', 'high_school', 10, -0.45, '{engineering-algorithms,engineering-test}'),
  ('engineering', 'engineering-tradeoffs', 'Compare designs using explicit trade-offs', 'high_school', 11, -0.1, '{engineering-test}'),
  ('engineering', 'engineering-feedback', 'Model a system with a feedback loop', 'high_school', 12, 0.25, '{engineering-decomposition}'),
  ('engineering', 'engineering-complexity', 'Estimate how an algorithm scales', 'college', 13, 0.65, '{engineering-algorithms}'),
  ('engineering', 'engineering-failure-modes', 'Analyze how components and systems fail', 'college', 14, 1, '{engineering-debugging,engineering-feedback}'),
  ('engineering', 'engineering-optimization', 'Optimize a design under constraints', 'college', 15, 1.35, '{engineering-tradeoffs}'),
  ('engineering', 'engineering-verification', 'Write a verification plan from requirements', 'college', 16, 1.8, '{engineering-failure-modes,engineering-optimization}'),

  ('arts', 'arts-line-shape', 'Compose an image with line and shape', 'middle_school', 6, -2.2, '{}'),
  ('arts', 'arts-color-mixture', 'Mix and compare hue and value', 'middle_school', 7, -1.85, '{}'),
  ('arts', 'arts-composition', 'Guide attention through composition', 'middle_school', 7.5, -1.5, '{arts-line-shape,arts-color-mixture}'),
  ('arts', 'arts-critique', 'Describe and interpret a work using visual evidence', 'middle_school', 8, -1.15, '{arts-composition}'),
  ('arts', 'arts-perspective', 'Construct spatial depth using perspective', 'high_school', 9, -0.85, '{arts-line-shape}'),
  ('arts', 'arts-rhythm', 'Create rhythm through repetition and variation', 'high_school', 10, -0.45, '{arts-composition}'),
  ('arts', 'arts-iteration', 'Revise a work in response to critique', 'high_school', 11, -0.1, '{arts-critique}'),
  ('arts', 'arts-context', 'Interpret art in its cultural context', 'high_school', 12, 0.25, '{arts-critique}'),
  ('arts', 'arts-medium', 'Choose a medium based on expressive intent', 'college', 13, 0.65, '{arts-rhythm,arts-iteration}'),
  ('arts', 'arts-visual-analysis', 'Compare how form and context shape interpretation', 'college', 14, 1, '{arts-context,arts-perspective}'),
  ('arts', 'arts-series', 'Develop a cohesive series through iteration', 'college', 15, 1.35, '{arts-medium}'),
  ('arts', 'arts-portfolio', 'Curate a portfolio and defend its selections', 'college', 16, 1.75, '{arts-series,arts-visual-analysis}');

insert into public.outclass_skill_nodes (subject_id, slug, title, tier, grade_equivalent, irt_difficulty)
select subject_id, slug, title, tier, grade_equivalent, irt_difficulty
from outclass_starter_nodes
on conflict (slug) do update set
  subject_id = excluded.subject_id,
  title = excluded.title,
  tier = excluded.tier,
  grade_equivalent = excluded.grade_equivalent,
  irt_difficulty = excluded.irt_difficulty;

update public.outclass_skill_nodes as node
set prerequisite_ids = array(
  select prerequisite.id
  from unnest(starter.prerequisites) with ordinality as reference(slug, position)
  left join public.outclass_skill_nodes as prerequisite on prerequisite.slug = reference.slug
  order by reference.position
)
from outclass_starter_nodes as starter
where starter.slug = node.slug;

-- Prerequisites must stay distinct and point backward within a subject.
-- Strictly increasing grade equivalents along the path prove this starter graph is acyclic.
  if exists (
    select 1
    from outclass_starter_nodes as starter
    join public.outclass_skill_nodes as node on node.slug = starter.slug
    cross join lateral unnest(node.prerequisite_ids) as reference(id)
    join public.outclass_skill_nodes as prerequisite on prerequisite.id = reference.id
    where prerequisite.subject_id <> node.subject_id
       or prerequisite.grade_equivalent >= node.grade_equivalent
  ) or exists (
    select 1
    from outclass_starter_nodes
    cross join lateral unnest(prerequisites) as reference(slug)
    group by outclass_starter_nodes.slug, reference.slug
    having count(*) > 1
  ) then
    raise exception 'Invalid prerequisite in the Outclass starter graph';
  end if;
with bridges(source_slug, target_slug, concept, widget) as (
  values
    ('reading-text-evidence', 'science-evidence', 'Use the clue-checking habits from an inference to choose observations that support a scientific claim.', 'visual_bridge'),
    ('reading-argument', 'writing-counterargument', 'Mark the reasons and evidence in another writer’s argument before drafting a fair response.', 'studio_critique'),
    ('reading-close-reading', 'arts-visual-analysis', 'Compare how a small visual detail and a small word choice each change an interpretation.', 'studio_critique'),
    ('writing-thesis', 'reading-argument', 'Use the distinction between the main claim and its supporting reasons to annotate an editorial.', 'studio_critique'),
    ('writing-revision', 'engineering-debugging', 'Change one line at a time and compare behavior, the way you isolate a clarity problem in a sentence.', 'code_sandbox'),
    ('writing-sources', 'science-experimental-design', 'Turn a disagreement in the literature into two competing predictions for an experiment.', 'visual_bridge'),
    ('math-ratios', 'arts-color-mixture', 'Scale the amounts of two pigments while holding their ratio constant.', 'visual_bridge'),
    ('math-linear-graphs', 'science-forces', 'Plot how acceleration changes as net force increases at a fixed mass.', 'visual_bridge'),
    ('math-linear-systems', 'engineering-constraints', 'Use two simple equations to choose component quantities that meet both cost and quantity limits.', 'code_sandbox'),
    ('science-controlled-test', 'engineering-test', 'Modify a single factor in a paper bridge and compare the load each version can carry.', 'visual_bridge'),
    ('science-uncertainty', 'math-inference', 'Use variation across repeated measurements to see what a sample can tell you about a population.', 'visual_bridge'),
    ('science-evidence', 'writing-evidence', 'Translate a claim supported by lab observations into a paragraph with a warrant for each piece of evidence.', 'studio_critique'),
    ('engineering-decomposition', 'writing-structure', 'Give each paragraph one job the way you assign functions to parts of a system.', 'studio_critique'),
    ('engineering-algorithms', 'math-probability', 'Simulate a conditional probability by filtering and counting outcomes in code.', 'code_sandbox'),
    ('engineering-feedback', 'science-ecosystems', 'Trace how a change in one part of an ecosystem feeds back into the rest of the model.', 'visual_bridge'),
    ('arts-perspective', 'math-ratios', 'Measure how proportional changes in object size create the illusion of depth.', 'visual_bridge'),
    ('arts-critique', 'reading-text-evidence', 'Ground an interpretation in specific details, then transfer the habit from an image to a passage.', 'studio_critique'),
    ('arts-iteration', 'engineering-tradeoffs', 'Compare a sequence of versions against agreed criteria to decide which change to keep.', 'studio_critique')
)
insert into public.outclass_transfer_edges (source_node_id, target_node_id, bridge_concept, recommended_widget)
select
  (select id from public.outclass_skill_nodes where slug = source_slug),
  (select id from public.outclass_skill_nodes where slug = target_slug),
  concept,
  widget::public.outclass_widget
from bridges
on conflict (source_node_id, target_node_id) do update set
  bridge_concept = excluded.bridge_concept,
  recommended_widget = excluded.recommended_widget;

insert into public.outclass_achievements (id, title, description)
values
  ('first-map', 'First map', 'Complete your first diagnostic.'),
  ('first-mastery', 'First mastery', 'Master your first skill.'),
  ('first-bridge', 'First bridge', 'Complete a lesson that connects two subjects.'),
  ('first-review', 'Make it stick', 'Complete your first scheduled review.'),
  ('first-upgrade', 'Skill upgrade', 'Raise a skill to a higher tier.'),
  ('three-day-streak', 'Three-day streak', 'Practice three days in a row.'),
  ('seven-day-streak', 'Seven-day streak', 'Practice seven days in a row.'),
  ('five-skills', 'Five skills', 'Master five different skills.'),
  ('three-subjects', 'Three subjects', 'Master a skill in three different subjects.'),
  ('six-subjects', 'Across the constellation', 'Master a skill in all six subjects.')
on conflict (id) do update set title = excluded.title, description = excluded.description;

end
$$;
