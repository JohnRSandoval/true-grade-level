-- Run after 007_outclass_full_grade_range.sql. Re-running preserves existing node IDs.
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
  ('math', 'math-subtraction', 'Subtract within twenty', 'elementary', 1.5, -2.9, '{math-addition-within-twenty}'),
  ('math', 'math-place-value', 'Read place value in three-digit numbers', 'elementary', 2, -2.8, '{math-count-and-compare}'),
  ('math', 'math-regrouping', 'Regroup tens and ones when adding or subtracting', 'elementary', 2.5, -2.75, '{math-place-value,math-subtraction}'),
  ('math', 'math-division', 'Divide by sharing and grouping', 'elementary', 3.5, -2.65, '{math-multiplication-arrays}'),
  ('math', 'math-factors', 'Find factor pairs and common factors', 'elementary', 4, -2.55, '{math-division}'),
  ('math', 'math-fraction-units', 'Name equal parts of a whole as fractions', 'elementary', 3, -2.7, '{math-equal-groups}'),
  ('math', 'math-unlike-fractions', 'Add fractions with different denominators', 'elementary', 5.5, -2.35, '{math-factors,math-add-like-fractions}'),
  ('math', 'math-fraction-products', 'Model a fraction of a fraction', 'elementary', 5.5, -2.35, '{math-equivalent-fractions,math-multiplication-arrays}'),
  ('math', 'math-decimals', 'Compare tenths and hundredths', 'elementary', 4.5, -2.5, '{math-place-value,math-equivalent-fractions}'),
  ('math', 'math-percents', 'Find a percentage of a quantity', 'middle_school', 7.5, -1.55, '{math-decimals,math-ratios}'),
  ('math', 'math-signed-numbers', 'Add and subtract signed numbers', 'middle_school', 6, -2.15, '{math-subtraction}'),
  ('math', 'math-order-of-operations', 'Evaluate expressions in the correct order', 'elementary', 5, -2.4, '{math-division,math-regrouping}'),
  ('math', 'math-powers', 'Read and evaluate whole-number powers', 'middle_school', 6, -2.1, '{math-order-of-operations}'),
  ('math', 'math-inequalities', 'Solve and check one-variable inequalities', 'middle_school', 8, -1.12, '{math-equations,math-signed-numbers}'),
  ('math', 'math-slope', 'Calculate slope from two points', 'middle_school', 7.75, -1.3, '{math-signed-numbers,math-ratios}'),
  ('math', 'math-factoring', 'Factor monic quadratic expressions', 'high_school', 9.5, -0.55, '{math-factors,math-signed-numbers,math-powers}'),
  ('math', 'math-exponential-growth', 'Model repeated growth with an exponential function', 'high_school', 10, -0.35, '{math-powers,math-percents}'),
  ('math', 'math-logarithms', 'Use logarithms to recover exponents', 'high_school', 11, -0.05, '{math-exponential-growth,math-equations}'),
  ('math', 'math-perimeter', 'Measure the perimeter of a polygon', 'elementary', 3, -2.7, '{math-regrouping}'),
  ('math', 'math-rectangle-area', 'Tile a rectangle to find its area', 'elementary', 3.5, -2.65, '{math-multiplication-arrays}'),
  ('math', 'math-volume', 'Find the volume of a rectangular prism', 'elementary', 5, -2.4, '{math-rectangle-area}'),
  ('math', 'math-angles', 'Find missing angles in a known turn', 'elementary', 4, -2.58, '{math-regrouping}'),
  ('math', 'math-triangle-area', 'Use a perpendicular height to find triangle area', 'middle_school', 6, -2.15, '{math-rectangle-area,math-angles,math-division}'),
  ('math', 'math-pythagorean-theorem', 'Find missing sides of a right triangle', 'middle_school', 8, -1.15, '{math-powers,math-angles}'),
  ('math', 'math-similarity', 'Scale corresponding sides of similar figures', 'middle_school', 8, -1.15, '{math-angles,math-ratios}'),
  ('math', 'math-mean', 'Use the mean as an equal share', 'middle_school', 6, -2.2, '{math-division,math-regrouping}'),
  ('math', 'math-median', 'Locate the median in ordered data', 'middle_school', 6, -2.18, '{math-division,math-regrouping}'),
  ('math', 'math-simple-probability', 'Find probability in equally likely outcomes', 'middle_school', 7, -1.85, '{math-fractions}'),
  ('math', 'math-integrals', 'Interpret a definite integral as signed accumulation', 'college', 14.5, 1.18, '{math-derivatives,math-triangle-area}'),
  ('math', 'math-vectors', 'Combine vectors by components in the plane', 'high_school', 11.5, 0.12, '{math-signed-numbers,math-pythagorean-theorem}'),
  ('science', 'science-food-chains', 'Trace energy from producers to consumers', 'elementary', 4, -2.55, '{science-sort-by-observation}'),
  ('science', 'science-water-cycle', 'Explain water moving between air and ground', 'elementary', 4.5, -2.5, '{science-weather-records,science-states-of-matter}'),
  ('science', 'science-density', 'Compare materials using mass per unit volume', 'middle_school', 8, -1.2, '{science-measurements,science-matter}'),
  ('reading', 'reading-prefixes', 'Use a prefix to infer a word’s meaning', 'elementary', 3, -2.65, '{reading-sound-out-words}'),
  ('reading', 'reading-figurative-language', 'Interpret comparisons and personification', 'middle_school', 6.5, -2, '{reading-character-feelings,reading-relevant-details}'),
  ('writing', 'writing-agreement', 'Match a verb to its subject in number', 'elementary', 3, -2.7, '{writing-complete-sentence}'),
  ('writing', 'writing-dialogue', 'Punctuate direct speech with dialogue tags', 'elementary', 4, -2.55, '{writing-narrative-order}'),
  ('engineering', 'engineering-loops', 'Trace a repeated instruction with a counter', 'middle_school', 7, -1.82, '{engineering-ordered-instructions}'),
  ('engineering', 'engineering-binary', 'Encode and decode unsigned binary integers', 'middle_school', 8, -1.2, '{engineering-decomposition}'),
  ('arts', 'arts-beat', 'Keep a steady beat through a changing rhythm', 'elementary', 3, -2.7, '{arts-patterning}'),
  ('arts', 'arts-meter', 'Group a steady pulse into measures', 'elementary', 5, -2.45, '{arts-beat}'),

  ('reading', 'reading-rhyming-words', 'Recognize words that rhyme', 'elementary', 0, -3, '{}'),
  ('reading', 'reading-sound-out-words', 'Blend letter sounds to read a word', 'elementary', 1, -2.95, '{reading-rhyming-words}'),
  ('reading', 'reading-story-sequence', 'Put story events in order', 'elementary', 2, -2.8, '{reading-sound-out-words}'),
  ('reading', 'reading-character-feelings', 'Infer how a character feels from an action', 'elementary', 3, -2.7, '{reading-story-sequence}'),
  ('reading', 'reading-text-structure', 'Recognize cause and effect in a passage', 'elementary', 4, -2.55, '{reading-story-sequence}'),
  ('reading', 'reading-relevant-details', 'Choose details that support the point of a passage', 'elementary', 5, -2.45, '{reading-character-feelings,reading-text-structure}'),
  ('reading', 'reading-compare-methods', 'Compare methods behind conflicting research findings', 'college', 16, 2.15, '{reading-scholarly-claims}'),
  ('reading', 'reading-theoretical-lenses', 'Compare interpretations built from different theoretical lenses', 'college', 17, 2.65, '{reading-competing-readings,reading-compare-methods}'),
  ('reading', 'reading-scholarship-review', 'Trace the evidence behind a literature review', 'college', 18, 3, '{reading-theoretical-lenses}'),

  ('writing', 'writing-picture-story', 'Choose pictures that tell a simple story', 'elementary', 0, -3, '{}'),
  ('writing', 'writing-complete-sentence', 'Write a complete sentence', 'elementary', 1, -2.95, '{writing-picture-story}'),
  ('writing', 'writing-specific-detail', 'Add a specific detail to a sentence', 'elementary', 2, -2.8, '{writing-complete-sentence}'),
  ('writing', 'writing-narrative-order', 'Organize a short narrative in time order', 'elementary', 3, -2.7, '{writing-specific-detail}'),
  ('writing', 'writing-explain-from-notes', 'Turn notes into clear explanatory sentences', 'elementary', 4, -2.55, '{writing-narrative-order}'),
  ('writing', 'writing-group-ideas', 'Group related ideas before drafting', 'elementary', 5, -2.45, '{writing-explain-from-notes}'),
  ('writing', 'writing-evidence-limitations', 'State the limits of evidence in a research argument', 'college', 16, 2.15, '{writing-research-argument}'),
  ('writing', 'writing-methods-justification', 'Justify the choice of a research method', 'college', 17, 2.65, '{writing-peer-revision,writing-evidence-limitations}'),
  ('writing', 'writing-research-proposal', 'Write a proposal that connects a question, method, and evidence', 'college', 18, 3, '{writing-methods-justification}'),

  ('math', 'math-count-and-compare', 'Compare two small sets by counting', 'elementary', 0, -3, '{}'),
  ('math', 'math-addition-within-twenty', 'Add whole numbers within twenty', 'elementary', 1, -2.95, '{math-count-and-compare}'),
  ('math', 'math-equal-groups', 'Count objects in equal groups', 'elementary', 2, -2.8, '{math-addition-within-twenty}'),
  ('math', 'math-multiplication-arrays', 'Represent multiplication with rectangular arrays', 'elementary', 3, -2.7, '{math-equal-groups}'),
  ('math', 'math-equivalent-fractions', 'Recognize equivalent fractions with a model', 'elementary', 4, -2.55, '{math-fraction-units,math-multiplication-arrays}'),
  ('math', 'math-add-like-fractions', 'Add fractions with the same denominator', 'elementary', 5, -2.45, '{math-equivalent-fractions}'),
  ('math', 'math-graph-theory', 'Analyze connectivity in a network graph', 'college', 16, 2.15, '{math-linear-algebra}'),
  ('math', 'math-stochastic-models', 'Explain long-run behavior in a Markov model', 'college', 17, 2.65, '{math-graph-theory,math-inference}'),
  ('math', 'math-proof-audit', 'Audit a mathematical claim with counterexamples and boundary cases', 'college', 18, 3, '{math-stochastic-models}'),

  ('science', 'science-sort-by-observation', 'Group objects by an observable property', 'elementary', 0, -3, '{}'),
  ('science', 'science-weather-records', 'Record and compare daily weather', 'elementary', 1, -2.95, '{science-sort-by-observation}'),
  ('science', 'science-states-of-matter', 'Distinguish solids and liquids by observation', 'elementary', 2, -2.8, '{science-sort-by-observation}'),
  ('science', 'science-measurements', 'Compare measurements made with the same unit', 'elementary', 3, -2.7, '{science-states-of-matter}'),
  ('science', 'science-motion-and-energy', 'Describe how a push changes motion', 'elementary', 4, -2.55, '{science-measurements}'),
  ('science', 'science-repeated-measurements', 'Use repeated measurements to support a comparison', 'elementary', 5, -2.45, '{science-motion-and-energy}'),
  ('science', 'science-complex-systems', 'Explain feedback in a complex system', 'college', 16, 2.15, '{science-populations}'),
  ('science', 'science-model-sensitivity', 'Test which assumptions most affect model output', 'college', 17, 2.65, '{science-complex-systems,science-experimental-design}'),
  ('science', 'science-reproducibility', 'Design an independent check of a scientific result', 'college', 18, 3, '{science-model-sensitivity}'),

  ('engineering', 'engineering-tools-and-tasks', 'Choose a simple tool for a task', 'elementary', 0, -3, '{}'),
  ('engineering', 'engineering-build-from-pictures', 'Follow a picture plan to build a model', 'elementary', 1, -2.95, '{engineering-tools-and-tasks}'),
  ('engineering', 'engineering-stable-structures', 'Compare structures for stability', 'elementary', 2, -2.8, '{engineering-build-from-pictures}'),
  ('engineering', 'engineering-ordered-instructions', 'Put build instructions in a usable order', 'elementary', 3, -2.7, '{engineering-stable-structures}'),
  ('engineering', 'engineering-material-choices', 'Choose a material that meets a design goal', 'elementary', 4, -2.55, '{engineering-stable-structures,engineering-ordered-instructions}'),
  ('engineering', 'engineering-model-improvement', 'Test one change to improve a model', 'elementary', 5, -2.45, '{engineering-material-choices}'),
  ('engineering', 'engineering-distributed-systems', 'Explain availability in a replicated system', 'college', 16, 2.15, '{engineering-complexity,engineering-optimization}'),
  ('engineering', 'engineering-reliability-models', 'Evaluate shared failures in a reliability model', 'college', 17, 2.65, '{engineering-distributed-systems,engineering-verification}'),
  ('engineering', 'engineering-resilient-design', 'Defend resilience and consistency trade-offs in a design', 'college', 18, 3, '{engineering-reliability-models}'),

  ('arts', 'arts-repeat-shapes', 'Continue a simple repeating visual pattern', 'elementary', 0, -3, '{}'),
  ('arts', 'arts-expressive-lines', 'Choose a line to suggest a feeling', 'elementary', 1, -2.95, '{arts-repeat-shapes}'),
  ('arts', 'arts-patterning', 'Find the repeating unit in a visual pattern', 'elementary', 2, -2.8, '{arts-expressive-lines}'),
  ('arts', 'arts-value-contrast', 'Use light and dark values to emphasize a shape', 'elementary', 3, -2.7, '{arts-patterning}'),
  ('arts', 'arts-picture-depth', 'Show foreground and background in a picture', 'elementary', 4, -2.55, '{arts-value-contrast}'),
  ('arts', 'arts-sketch-feedback', 'Revise a drawing in response to a specific comment', 'elementary', 5, -2.45, '{arts-picture-depth}'),
  ('arts', 'arts-interactive-systems', 'Design a feedback loop for an interactive artwork', 'college', 16, 2.15, '{arts-series}'),
  ('arts', 'arts-research-practice', 'Plan a design experiment in a creative practice', 'college', 17, 2.65, '{arts-interactive-systems,arts-portfolio}'),
  ('arts', 'arts-exhibition-evaluation', 'Design an evaluation of an exhibition’s artistic intent', 'college', 18, 3, '{arts-research-practice}'),

  ('reading', 'reading-main-idea', 'Identify the main idea', 'middle_school', 6, -2.25, '{reading-relevant-details}'),
  ('reading', 'reading-context-clues', 'Infer word meanings from context', 'middle_school', 7, -1.9, '{reading-relevant-details,reading-prefixes}'),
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

  ('writing', 'writing-topic-sentence', 'Write a focused topic sentence', 'middle_school', 6, -2.2, '{writing-group-ideas}'),
  ('writing', 'writing-paragraph', 'Build a paragraph with supporting details', 'middle_school', 7, -1.85, '{writing-topic-sentence}'),
  ('writing', 'writing-transitions', 'Connect ideas with precise transitions', 'middle_school', 7.5, -1.6, '{writing-paragraph}'),
  ('writing', 'writing-revision', 'Revise sentences for clarity', 'middle_school', 8, -1.3, '{writing-paragraph,writing-agreement}'),
  ('writing', 'writing-thesis', 'Frame an arguable thesis', 'high_school', 9, -0.95, '{writing-paragraph}'),
  ('writing', 'writing-evidence', 'Integrate and explain evidence', 'high_school', 10, -0.55, '{writing-thesis}'),
  ('writing', 'writing-counterargument', 'Address a counterargument fairly', 'high_school', 11, -0.15, '{writing-evidence}'),
  ('writing', 'writing-structure', 'Revise the structure of an essay', 'high_school', 12, 0.2, '{writing-transitions,writing-counterargument}'),
  ('writing', 'writing-sources', 'Synthesize and cite multiple sources', 'college', 13, 0.55, '{writing-evidence}'),
  ('writing', 'writing-audience', 'Adapt a draft for its audience and genre', 'college', 14, 0.85, '{writing-revision,writing-structure}'),
  ('writing', 'writing-research-argument', 'Build a qualified research argument', 'college', 15, 1.25, '{writing-counterargument,writing-sources}'),
  ('writing', 'writing-peer-revision', 'Revise a substantial draft using peer feedback', 'college', 16, 1.7, '{writing-audience,writing-research-argument}'),

  ('math', 'math-fractions', 'Compare fractions with models', 'middle_school', 6, -2.25, '{math-equivalent-fractions,math-add-like-fractions}'),
  ('math', 'math-ratios', 'Use ratios and unit rates', 'middle_school', 7, -1.85, '{math-fractions}'),
  ('math', 'math-equations', 'Solve one-variable equations', 'middle_school', 7.5, -1.5, '{math-signed-numbers,math-order-of-operations}'),
  ('math', 'math-linear-graphs', 'Represent a linear relationship', 'middle_school', 8, -1.15, '{math-slope,math-equations}'),
  ('math', 'math-linear-systems', 'Solve systems of linear equations', 'high_school', 9, -0.8, '{math-linear-graphs}'),
  ('math', 'math-quadratics', 'Interpret quadratic functions', 'high_school', 10, -0.4, '{math-linear-graphs,math-factoring}'),
  ('math', 'math-trig', 'Model with right-triangle trigonometry', 'high_school', 11, -0.1, '{math-similarity,math-pythagorean-theorem}'),
  ('math', 'math-probability', 'Reason with conditional probability', 'high_school', 12, 0.25, '{math-simple-probability,math-ratios}'),
  ('math', 'math-limits', 'Interpret limits of functions', 'college', 13, 0.65, '{math-quadratics}'),
  ('math', 'math-derivatives', 'Connect derivatives to rates of change', 'college', 14, 1, '{math-limits}'),
  ('math', 'math-linear-algebra', 'Represent linear maps with matrices', 'college', 15, 1.35, '{math-vectors,math-linear-systems}'),
  ('math', 'math-inference', 'Draw inferences from samples', 'college', 16, 1.75, '{math-probability,math-mean,math-median}'),

  ('science', 'science-observations', 'Distinguish observations from inferences', 'middle_school', 6, -2.25, '{science-repeated-measurements}'),
  ('science', 'science-controlled-test', 'Design a controlled comparison', 'middle_school', 7, -1.85, '{science-observations}'),
  ('science', 'science-matter', 'Model matter using particles', 'middle_school', 7.5, -1.5, '{science-observations}'),
  ('science', 'science-evidence', 'Support a scientific claim with evidence', 'middle_school', 8, -1.2, '{science-controlled-test}'),
  ('science', 'science-forces', 'Explain motion using net force', 'high_school', 9, -0.8, '{science-evidence}'),
  ('science', 'science-reactions', 'Balance a reaction using conservation of mass', 'high_school', 10, -0.45, '{science-matter}'),
  ('science', 'science-inheritance', 'Predict patterns of inheritance', 'high_school', 11, -0.1, '{science-evidence}'),
  ('science', 'science-ecosystems', 'Model energy flow through ecosystems', 'high_school', 12, 0.25, '{science-food-chains,science-evidence}'),
  ('science', 'science-uncertainty', 'Quantify measurement uncertainty', 'college', 13, 0.6, '{science-controlled-test}'),
  ('science', 'science-kinetics', 'Analyze what changes reaction rates', 'college', 14, 1, '{science-reactions,science-uncertainty}'),
  ('science', 'science-populations', 'Use data to explain changes in allele frequency', 'college', 15, 1.35, '{science-inheritance,science-uncertainty}'),
  ('science', 'science-experimental-design', 'Design an experiment that tests competing explanations', 'college', 16, 1.75, '{science-ecosystems,science-uncertainty}'),

  ('engineering', 'engineering-constraints', 'Identify criteria and constraints', 'middle_school', 6, -2.2, '{engineering-model-improvement}'),
  ('engineering', 'engineering-decomposition', 'Break a system into functional parts', 'middle_school', 7, -1.85, '{engineering-ordered-instructions}'),
  ('engineering', 'engineering-prototype', 'Build a low-cost prototype', 'middle_school', 7.5, -1.5, '{engineering-constraints,engineering-decomposition}'),
  ('engineering', 'engineering-test', 'Test and revise a prototype', 'middle_school', 8, -1.15, '{engineering-prototype}'),
  ('engineering', 'engineering-algorithms', 'Write an algorithm with branches and loops', 'high_school', 9, -0.8, '{engineering-loops,engineering-decomposition}'),
  ('engineering', 'engineering-debugging', 'Isolate the cause of a failing test', 'high_school', 10, -0.45, '{engineering-algorithms,engineering-test}'),
  ('engineering', 'engineering-tradeoffs', 'Compare designs using explicit trade-offs', 'high_school', 11, -0.1, '{engineering-test}'),
  ('engineering', 'engineering-feedback', 'Model a system with a feedback loop', 'high_school', 12, 0.25, '{engineering-decomposition}'),
  ('engineering', 'engineering-complexity', 'Estimate how an algorithm scales', 'college', 13, 0.65, '{engineering-algorithms}'),
  ('engineering', 'engineering-failure-modes', 'Analyze how components and systems fail', 'college', 14, 1, '{engineering-debugging,engineering-feedback}'),
  ('engineering', 'engineering-optimization', 'Optimize a design under constraints', 'college', 15, 1.35, '{engineering-tradeoffs}'),
  ('engineering', 'engineering-verification', 'Write a verification plan from requirements', 'college', 16, 1.8, '{engineering-failure-modes,engineering-optimization}'),

  ('arts', 'arts-line-shape', 'Compose an image with line and shape', 'middle_school', 6, -2.2, '{arts-sketch-feedback}'),
  ('arts', 'arts-color-mixture', 'Mix and compare hue and value', 'middle_school', 7, -1.85, '{arts-value-contrast}'),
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
    ('math-subtraction', 'science-weather-records', 'Use the difference between two readings to describe how much the temperature changed.', 'visual_bridge'),
    ('math-equal-groups', 'arts-beat', 'Tap each beat once, then clap two notes over every tap. Count the claps as equal groups.', 'visual_bridge'),
    ('arts-beat', 'math-division', 'Share twelve claps evenly over three beats. Use the claps per beat to check the quotient.', 'visual_bridge'),
    ('math-division', 'arts-meter', 'Group twelve pulses into threes, then fours. Count the measures in each version.', 'visual_bridge'),
    ('arts-picture-depth', 'math-rectangle-area', 'Tile the foreground and background of a mural with equal squares and compare their areas.', 'visual_bridge'),
    ('arts-perspective', 'math-similarity', 'Draw two sizes of a window and compare the ratios of their matching side lengths.', 'visual_bridge'),
    ('math-volume', 'science-density', 'Compare samples by the mass in each unit cube, then test the result on samples with different volumes.', 'code_sandbox'),
    ('science-repeated-measurements', 'math-mean', 'Turn repeated measurements into a single estimate by sharing the total equally across trials.', 'code_sandbox'),
    ('science-repeated-measurements', 'math-median', 'Sort repeated measurements. Watch what happens to the middle value when the largest reading changes.', 'visual_bridge'),
    ('science-weather-records', 'math-signed-numbers', 'Mark temperatures on both sides of zero and follow a change from morning to evening.', 'visual_bridge'),
    ('science-measurements', 'math-slope', 'Record water height at two times and compare the rise with the time between readings.', 'visual_bridge'),
    ('science-ecosystems', 'math-integrals', 'Sketch energy entering and leaving a habitat over time. Use signed areas to find the total change.', 'code_sandbox'),
    ('math-place-value', 'engineering-binary', 'Compare bundling ten ones with bundling two ones. Label each column before reading the digits.', 'visual_bridge'),
    ('math-multiplication-arrays', 'engineering-loops', 'Use one pass through a loop for each row. Add the same number of tiles on every pass.', 'code_sandbox'),
    ('engineering-loops', 'math-exponential-growth', 'Trace a loop that doubles the count each turn. Compare the result with a power of two.', 'visual_bridge'),
    ('engineering-constraints', 'math-inequalities', 'Translate a limit on total cost into a range of affordable quantities.', 'code_sandbox'),
    ('reading-character-feelings', 'writing-dialogue', 'Write the words a character might say and separate them from the words that identify the speaker.', 'studio_critique'),
    ('writing-specific-detail', 'reading-figurative-language', 'Find the detail that makes a comparison work. Replace the image with a literal description to check its meaning.', 'studio_critique'),
    ('reading-text-structure', 'science-water-cycle', 'Follow a water drop from puddle to cloud. Explain which change causes each step.', 'visual_bridge'),
    ('reading-story-sequence', 'science-food-chains', 'Tell the story of energy moving from a plant to the animals that eat it. Point each arrow toward the next consumer.', 'visual_bridge'),
    ('writing-complete-sentence', 'reading-prefixes', 'Replace an action word with its prefixed form, then read the sentence again and explain what changed.', 'visual_bridge'),
    ('reading-story-sequence', 'writing-agreement', 'Retell an event with one character and again with two. Compare how the action word changes.', 'visual_bridge'),

    ('reading-text-evidence', 'science-evidence', 'Use the clue-checking habits from an inference to choose observations that support a scientific claim.', 'visual_bridge'),
    ('reading-argument', 'writing-counterargument', 'Mark the reasons and evidence in another writer’s argument before drafting a fair response.', 'studio_critique'),
    ('reading-close-reading', 'arts-visual-analysis', 'Compare how a small visual detail and a small word choice each change an interpretation.', 'studio_critique'),
    ('writing-thesis', 'reading-argument', 'Use the distinction between the main claim and its supporting reasons to annotate an editorial.', 'studio_critique'),
    ('writing-revision', 'engineering-debugging', 'Change one line at a time and compare behavior, the way you isolate a clarity problem in a sentence.', 'code_sandbox'),
    ('writing-sources', 'science-experimental-design', 'Turn a disagreement in the literature into two competing predictions for an experiment.', 'visual_bridge'),
    ('math-ratios', 'arts-color-mixture', 'Use ratios to predict how changing the proportion of each pigment changes the mixed color.', 'visual_bridge'),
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
    ('arts-iteration', 'engineering-tradeoffs', 'Compare a sequence of versions against agreed criteria to decide which change to keep.', 'studio_critique'),

    ('reading-story-sequence', 'writing-narrative-order', 'Sort story pictures before using first, next, and last to order your own story.', 'visual_bridge'),
    ('writing-group-ideas', 'reading-relevant-details', 'Group notes under a shared topic, then use the headings to find which details matter in a passage.', 'visual_bridge'),
    ('math-multiplication-arrays', 'arts-patterning', 'Treat each repeated group in a border like a row of counters and identify the rule for extending it.', 'visual_bridge'),
    ('science-measurements', 'math-multiplication-arrays', 'Lay out equal sets of measured seedlings in rows and count the rows to find the total.', 'visual_bridge'),
    ('engineering-model-improvement', 'science-repeated-measurements', 'Run the same ramp test three times and compare the measurements before drawing a conclusion.', 'visual_bridge'),
    ('arts-patterning', 'math-multiplication-arrays', 'Lay copies of a pattern unit in equal rows and multiply to count every tile.', 'visual_bridge'),
    ('engineering-ordered-instructions', 'arts-picture-depth', 'Use the order of assembly to decide which parts of a paper collage should overlap.', 'visual_bridge'),

    ('reading-compare-methods', 'science-model-sensitivity', 'Identify the sampling assumptions behind two reports, then vary an analogous input in a model to explain why predictions diverge.', 'visual_bridge'),
    ('writing-methods-justification', 'engineering-reliability-models', 'Justify which shared failure modes a reliability estimate must account for using a short written methods note.', 'studio_critique'),
    ('math-graph-theory', 'engineering-distributed-systems', 'Use paths and cut edges to find which links can isolate groups of replicas.', 'visual_bridge'),
    ('science-complex-systems', 'arts-interactive-systems', 'Translate a reinforcing or balancing loop into a rule for how a participatory artwork responds to repeated input.', 'visual_bridge'),
    ('engineering-distributed-systems', 'math-graph-theory', 'Draw a replica network as a graph and identify links whose removal would split the service.', 'visual_bridge'),
    ('engineering-distributed-systems', 'science-complex-systems', 'Compare rerouting in a replica network with feedback and recovery in a linked ecosystem model.', 'visual_bridge'),
    ('arts-exhibition-evaluation', 'writing-research-proposal', 'Turn a measurable exhibition goal into a proposal that links a question, method, and observation.', 'studio_critique')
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
  ('first-bridge', 'First Bridge Built', 'Complete your first strength-to-gap lesson.'),
  ('first-review', 'Make it stick', 'Complete your first scheduled review.'),
  ('first-upgrade', 'Skill upgrade', 'Raise a skill to a higher tier.'),
  ('three-day-streak', 'Three-day streak', 'Practice three days in a row.'),
  ('seven-day-streak', 'Seven-day streak', 'Practice seven days in a row.'),
  ('five-skills', 'Five skills', 'Master five different skills.'),
  ('three-subjects', 'Three subjects', 'Master a skill in three different subjects.'),
  ('six-subjects', 'Across the constellation', 'Master a skill in every assessed subject.')
on conflict (id) do update set title = excluded.title, description = excluded.description;

end
$$;
