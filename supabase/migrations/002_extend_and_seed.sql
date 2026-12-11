-- InternVantage Migration 002: Extend senior_outcomes to Seed Schema v2.0
-- Keeps senior_outcomes 100% decoupled from user_profiles (Zero PII / Zero FK)

ALTER TABLE public.senior_outcomes
  ADD COLUMN IF NOT EXISTS program_track TEXT NOT NULL DEFAULT 'Summer Internship Track',
  ADD COLUMN IF NOT EXISTS typical_duration_weeks INT NOT NULL DEFAULT 8,
  ADD COLUMN IF NOT EXISTS project_context TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS day1_tools_and_frameworks JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS week1_deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS manager_1on1_questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS evaluation_rubric_weights JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS primary_sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS rag_text TEXT NOT NULL DEFAULT '';

-- Update domain_cluster & ppo_outcome CHECK constraints to v2.0 canonical values
ALTER TABLE public.senior_outcomes
  DROP CONSTRAINT IF EXISTS senior_outcomes_domain_cluster_check;

ALTER TABLE public.senior_outcomes
  ADD CONSTRAINT senior_outcomes_domain_cluster_check CHECK (
    domain_cluster IN ('Systems', 'Strategy', 'Finance', 'Operations', 'Marketing')
  );

ALTER TABLE public.senior_outcomes
  DROP CONSTRAINT IF EXISTS senior_outcomes_ppo_outcome_check;

ALTER TABLE public.senior_outcomes
  ADD CONSTRAINT senior_outcomes_ppo_outcome_check CHECK (
    ppo_outcome IN ('Converted', 'PPI / Waitlisted', 'Not Converted')
  );

-- Refresh strict public view omitting contributor identity
CREATE OR REPLACE VIEW public.senior_outcomes_public AS
SELECT
  id,
  company,
  role,
  domain_cluster,
  program_track,
  typical_duration_weeks,
  source_tag,
  ppo_outcome,
  project_context,
  ppo_criteria,
  unwritten_rules,
  stage_pitfalls,
  required_skills,
  day1_tools_and_frameworks,
  week1_deliverables,
  manager_1on1_questions,
  evaluation_rubric_weights,
  primary_sources,
  rag_text,
  is_pii_verified,
  created_at
FROM public.senior_outcomes
WHERE is_pii_verified = TRUE;
