-- InternVantage Database Schema & Anonymity RLS Policies
-- Compatible with Supabase PostgreSQL + pgvector

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- Enum for admin-gated onboarding status
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'approval_status_enum') THEN
    CREATE TYPE public.approval_status_enum AS ENUM ('pending', 'approved', 'rejected');
  END IF;
END
$$;

-- 1. User Profiles (Admin-Gated Onboarding — isolated from senior_outcomes)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  roll_no TEXT UNIQUE, -- Required for students (@stu.xim.edu.in); NULL for admin
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('first_year', 'senior', 'admin')),
  status public.approval_status_enum NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ,
  CONSTRAINT valid_xim_email_domain CHECK (
    (role IN ('first_year', 'senior') AND lower(email) LIKE '%@stu.xim.edu.in') OR
    (role = 'admin' AND lower(email) LIKE '%@xim.edu.in')
  ),
  CONSTRAINT student_requires_roll_no CHECK (
    role = 'admin' OR (roll_no IS NOT NULL AND length(trim(roll_no)) >= 3)
  )
);

-- 2. Senior Outcomes (COMPLETELY DECOUPLED from user_profiles — ZERO user foreign key)
CREATE TABLE IF NOT EXISTS public.senior_outcomes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  domain_cluster TEXT NOT NULL CHECK (
    domain_cluster IN ('Systems', 'Strategy', 'Finance', 'Operations', 'Marketing')
  ),
  program_track TEXT NOT NULL DEFAULT 'Summer Internship Track',
  typical_duration_weeks INT NOT NULL DEFAULT 8,
  source_tag TEXT NOT NULL DEFAULT 'P' CHECK (source_tag IN ('S', 'P')),
  ppo_outcome TEXT NOT NULL CHECK (ppo_outcome IN ('Converted', 'PPI / Waitlisted', 'Not Converted')),
  project_context TEXT NOT NULL DEFAULT '',
  ppo_criteria JSONB NOT NULL, -- Non-empty array of evaluation criteria strings
  unwritten_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  stage_pitfalls JSONB NOT NULL DEFAULT '{}'::jsonb, -- { week_1_2, mid_review, final_review }
  required_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  day1_tools_and_frameworks JSONB NOT NULL DEFAULT '[]'::jsonb,
  week1_deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  manager_1on1_questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  evaluation_rubric_weights JSONB NOT NULL DEFAULT '{}'::jsonb,
  primary_sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  rag_text TEXT NOT NULL DEFAULT '',
  is_pii_verified BOOLEAN NOT NULL DEFAULT TRUE,
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT non_empty_ppo_criteria CHECK (jsonb_array_length(ppo_criteria) > 0)
);

CREATE INDEX IF NOT EXISTS idx_senior_outcomes_company_role
  ON public.senior_outcomes (lower(company), lower(role));

CREATE INDEX IF NOT EXISTS idx_senior_outcomes_domain
  ON public.senior_outcomes (domain_cluster);

-- 3. Strict Public View (Zero PII, Zero contributor identity)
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

-- 4. Week-1 Charters & Pre-Day-1 Skill Progress (per-user personal workspace)
CREATE TABLE IF NOT EXISTS public.user_charters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  project_brief TEXT NOT NULL DEFAULT '',
  deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  success_metrics JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, company, role)
);

CREATE TABLE IF NOT EXISTS public.user_skill_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  checked_skills JSONB NOT NULL DEFAULT '[]'::jsonb,
  prep_plan JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, company, role)
);

-- 5. Vector Similarity Search RPC for RAG Copilot
CREATE OR REPLACE FUNCTION public.match_senior_outcomes(
  query_embedding vector(768),
  match_count INT DEFAULT 6,
  filter_domain TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  company TEXT,
  role TEXT,
  domain_cluster TEXT,
  program_track TEXT,
  typical_duration_weeks INT,
  ppo_outcome TEXT,
  project_context TEXT,
  ppo_criteria JSONB,
  unwritten_rules JSONB,
  stage_pitfalls JSONB,
  required_skills JSONB,
  day1_tools_and_frameworks JSONB,
  week1_deliverables JSONB,
  manager_1on1_questions JSONB,
  evaluation_rubric_weights JSONB,
  primary_sources JSONB,
  rag_text TEXT,
  source_tag TEXT,
  similarity FLOAT
)
LANGUAGE sql
STABLE
AS $$
  SELECT
    o.id,
    o.company,
    o.role,
    o.domain_cluster,
    o.program_track,
    o.typical_duration_weeks,
    o.ppo_outcome,
    o.project_context,
    o.ppo_criteria,
    o.unwritten_rules,
    o.stage_pitfalls,
    o.required_skills,
    o.day1_tools_and_frameworks,
    o.week1_deliverables,
    o.manager_1on1_questions,
    o.evaluation_rubric_weights,
    o.primary_sources,
    o.rag_text,
    o.source_tag,
    1 - (o.embedding <=> query_embedding) AS similarity
  FROM public.senior_outcomes o
  WHERE o.is_pii_verified = TRUE
    AND o.embedding IS NOT NULL
    AND (filter_domain IS NULL OR o.domain_cluster = filter_domain)
  ORDER BY o.embedding <=> query_embedding
  LIMIT match_count;
$$;

-- 6. Row-Level Security (RLS) Policies Enforcing Anonymity & RBAC
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.senior_outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_charters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skill_progress ENABLE ROW LEVEL SECURITY;

-- user_profiles: users can read own row; admins can read/update all rows
DROP POLICY IF EXISTS profiles_select_own_or_admin ON public.user_profiles;
CREATE POLICY profiles_select_own_or_admin
  ON public.user_profiles
  FOR SELECT
  USING (
    auth.uid() = id OR
    EXISTS (
      SELECT 1 FROM public.user_profiles admin_p
      WHERE admin_p.id = auth.uid() AND admin_p.role = 'admin' AND admin_p.status = 'approved'
    )
  );

DROP POLICY IF EXISTS profiles_admin_update ON public.user_profiles;
CREATE POLICY profiles_admin_update
  ON public.user_profiles
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles admin_p
      WHERE admin_p.id = auth.uid() AND admin_p.role = 'admin' AND admin_p.status = 'approved'
    )
  );

-- senior_outcomes: block direct SELECT on raw table for non-admin roles
DROP POLICY IF EXISTS outcomes_admin_select ON public.senior_outcomes;
CREATE POLICY outcomes_admin_select
  ON public.senior_outcomes
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles admin_p
      WHERE admin_p.id = auth.uid() AND admin_p.role = 'admin' AND admin_p.status = 'approved'
    )
  );

DROP POLICY IF EXISTS outcomes_senior_insert ON public.senior_outcomes;
CREATE POLICY outcomes_senior_insert
  ON public.senior_outcomes
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('senior', 'admin')
        AND p.status = 'approved'
    )
  );

-- Charters & Skill Progress: strict user ownership
DROP POLICY IF EXISTS charters_own_all ON public.user_charters;
CREATE POLICY charters_own_all
  ON public.user_charters
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS skills_own_all ON public.user_skill_progress;
CREATE POLICY skills_own_all
  ON public.user_skill_progress
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
