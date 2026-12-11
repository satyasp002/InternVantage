export type UserRole = "first_year" | "senior" | "admin";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export type DomainCluster =
  | "Systems"
  | "Strategy"
  | "Finance"
  | "Operations"
  | "Marketing";

export type PPOOutcome = "Converted" | "PPI / Waitlisted" | "Not Converted";
export type SourceTag = "S" | "P";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  roll_no: string | null;
  role: UserRole;
  status: ApprovalStatus;
  created_at: string;
  approved_at: string | null;
}

export interface SessionUser {
  id: string;
  full_name: string;
  email: string;
  roll_no: string | null;
  role: UserRole;
  status: ApprovalStatus;
}

export interface StagePitfalls {
  week_1_2: string;
  mid_review: string;
  final_review: string;
}

export interface PrimarySource {
  title: string;
  url: string;
}

export interface SeniorOutcome {
  id: string;
  company: string;
  role: string;
  domain_cluster: DomainCluster;
  program_track: string;
  typical_duration_weeks: number;
  source_tag: SourceTag;
  ppo_outcome: PPOOutcome;
  project_context: string;
  ppo_criteria: string[];
  unwritten_rules: string[];
  stage_pitfalls: StagePitfalls;
  required_skills: string[];
  day1_tools_and_frameworks: string[];
  week1_deliverables: string[];
  manager_1on1_questions: string[];
  evaluation_rubric_weights: Record<string, number>;
  primary_sources: PrimarySource[];
  rag_text: string;
  is_pii_verified: boolean;
  created_at: string;
}

export interface TrackOption {
  company: string;
  role: string;
  domain_cluster: DomainCluster;
}

export interface BenchmarkResponse {
  firm_records: SeniorOutcome[];
  cluster_records: SeniorOutcome[];
  blended_records: SeniorOutcome[];
  firm_n: number;
  cluster_n: number;
  total_n: number;
  cold_start_fallback: boolean;
  companies: string[];
  roles: string[];
  domains: DomainCluster[];
  tracks: TrackOption[];
  library_stats: {
    total_records: number;
    unique_tracks: number;
    total_domains: number;
  };
}

export interface QACitation {
  id: string;
  company: string;
  role: string;
  domain_cluster: DomainCluster;
  program_track: string;
  source_tag: SourceTag;
  ppo_outcome: PPOOutcome;
  excerpt: string;
  primary_sources: PrimarySource[];
}

export interface QAResponse {
  answer: string;
  cited_records: QACitation[];
  is_refusal: boolean;
  refusal_reason: string | null;
  ai_mode: "live_gemini" | "local_fallback";
  grounding_summary: {
    firm_n: number;
    cluster_n: number;
    cold_start_fallback: boolean;
  };
}

export interface CharterDeliverable {
  id: string;
  title: string;
  metric: string;
  milestone: "Week 1" | "Mid-Review" | "Final Review";
  completed: boolean;
}

export interface CharterQuestion {
  id: string;
  question: string;
  why_it_matters: string;
  pinned: boolean;
}

export interface CharterData {
  company: string;
  role: string;
  project_brief: string;
  pre_brief_mode: boolean;
  deliverables: CharterDeliverable[];
  questions: CharterQuestion[];
  success_metrics: string[];
  rubric_weights?: Record<string, number>;
  updated_at: string;
}

export interface PrepDayPlan {
  day: number;
  focus_skill: string;
  objective: string;
  tools_and_frameworks: string[];
  practice_deliverable: string;
}

export interface SkillsPlanResponse {
  plan: PrepDayPlan[];
  ai_mode: "live_gemini" | "local_fallback";
}

export interface RedactedDiffItem {
  original: string;
  replacement: string;
  reason: string;
}

export interface IntakeParseResponse {
  parsed_fields: {
    company: string;
    role: string;
    domain_cluster: DomainCluster;
    program_track: string;
    typical_duration_weeks: number;
    ppo_outcome: PPOOutcome;
    project_context: string;
    ppo_criteria: string[];
    unwritten_rules: string[];
    stage_pitfalls: StagePitfalls;
    required_skills: string[];
    day1_tools_and_frameworks: string[];
    week1_deliverables: string[];
    manager_1on1_questions: string[];
    evaluation_rubric_weights: Record<string, number>;
  };
  redacted_items: RedactedDiffItem[];
  ai_mode: "live_gemini" | "local_fallback";
}
