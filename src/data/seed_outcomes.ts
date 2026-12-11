import rawSeed from "../../seed_outcomes.json";
import type {
  DomainCluster,
  PPOOutcome,
  PrimarySource,
  SeniorOutcome,
} from "@/types";

export const SEED_VERSION = rawSeed.schema_version;

export const DOMAIN_CLUSTERS: DomainCluster[] = [
  "Systems",
  "Strategy",
  "Finance",
  "Operations",
  "Marketing",
];

export const COVERAGE_SUMMARY = rawSeed.coverage_summary;

interface RawSeedRecord {
  id: string;
  company: string;
  role: string;
  domain_cluster: string;
  program_track: string;
  typical_duration_weeks: number;
  source_tag: string;
  ppo_outcome: string;
  project_context: string;
  ppo_criteria: string[];
  unwritten_rules: string[];
  stage_pitfalls: {
    week_1_2: string;
    mid_review: string;
    final_review: string;
  };
  required_skills: string[];
  day1_tools_and_frameworks: string[];
  week1_deliverables: string[];
  manager_1on1_questions: string[];
  evaluation_rubric_weights: Record<string, number>;
  primary_sources: PrimarySource[];
  rag_text: string;
}

export const SEED_OUTCOMES: SeniorOutcome[] = (
  rawSeed.records as unknown as RawSeedRecord[]
).map((rec) => {
  const cleanWeights: Record<string, number> = {};
  for (const [k, v] of Object.entries(rec.evaluation_rubric_weights || {})) {
    if (typeof v === "number") {
      cleanWeights[k] = v;
    }
  }
  return {
    id: rec.id,
    company: rec.company,
    role: rec.role,
    domain_cluster: rec.domain_cluster as DomainCluster,
    program_track: rec.program_track,
    typical_duration_weeks: rec.typical_duration_weeks,
    source_tag: rec.source_tag === "P" ? "P" : "S",
    ppo_outcome: rec.ppo_outcome as PPOOutcome,
    project_context: rec.project_context,
    ppo_criteria: rec.ppo_criteria,
    unwritten_rules: rec.unwritten_rules,
    stage_pitfalls: rec.stage_pitfalls,
    required_skills: rec.required_skills,
    day1_tools_and_frameworks: rec.day1_tools_and_frameworks,
    week1_deliverables: rec.week1_deliverables,
    manager_1on1_questions: rec.manager_1on1_questions,
    evaluation_rubric_weights: cleanWeights,
    primary_sources: rec.primary_sources,
    rag_text: rec.rag_text,
    is_pii_verified: true,
    created_at: `${rawSeed.generated_at}T00:00:00.000Z`,
  };
});
