-- NET-aligned topic shares for full mocks, half mocks and subject tests.
--
-- topics.default_weight is the relative share of each topic in a section whose
-- template sets no topic_distribution (all seeded mocks and subject tests).
-- Until now the weights copied the bank's own size (Trigonometry 21% of Maths,
-- Circular & Rotational Motion under 2% of Physics). These follow the blueprint in
-- reports/NET Maths and Physics analysis.md (prep-site consensus; NUST publishes
-- no chapter weights). Values are "questions per 100-question Maths section" and
-- "questions per 60-question Physics section".
--
-- Not yet included: Linear Programming (3) and Matric basics (4) in Maths, which
-- have no questions yet; the engine only uses topics that have questions, and
-- weights are relative, so the Maths shares below scale up to fill 100.
-- English weights are unchanged.

do $$
declare
  v_math uuid;
  v_phy  uuid;
  v_unmatched jsonb;
begin
  select id into v_math from public.subjects where lower(name) = 'mathematics';
  select id into v_phy  from public.subjects where lower(name) = 'physics';

  if v_math is not null then
    v_unmatched := public.set_topic_weights(v_math, '{
      "Trigonometry": 15,
      "Analytic Geometry": 15,
      "Differential Calculus": 8,
      "Integral Calculus": 8,
      "Functions & Graphs": 7,
      "Sequences & Series": 6,
      "Number Systems & Complex Numbers": 5,
      "Matrices & Determinants": 5,
      "Permutations, Combinations & Probability": 5,
      "Vectors": 5,
      "Quadratic Equations": 4,
      "Other (Algebra)": 4,
      "Mathematical Induction & Binomial Theorem": 4,
      "Other (Logic)": 2
    }'::jsonb);
    if jsonb_array_length(v_unmatched) > 0 then
      raise notice 'Maths topics not found: %', v_unmatched;
    end if;
  end if;

  if v_phy is not null then
    v_unmatched := public.set_topic_weights(v_phy, '{
      "Oscillations & Waves": 7,
      "Modern Physics & Nuclear": 6,
      "Electrostatics": 5,
      "Current Electricity": 5,
      "Magnetism & EM Induction": 5,
      "Fluids & Thermal Physics": 5,
      "Kinematics": 4,
      "Dynamics & Momentum": 4,
      "Work, Energy & Power": 4,
      "Optics & EM Waves": 4,
      "Circular & Rotational Motion": 3,
      "Vectors & Measurements": 3,
      "Electronics & Communication": 2,
      "Alternating Current": 2,
      "Solid State": 1
    }'::jsonb);
    if jsonb_array_length(v_unmatched) > 0 then
      raise notice 'Physics topics not found: %', v_unmatched;
    end if;
  end if;
end;
$$;
