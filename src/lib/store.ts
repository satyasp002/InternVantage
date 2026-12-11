import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  ApprovalStatus,
  BenchmarkResponse,
  CharterData,
  DomainCluster,
  PPOOutcome,
  PrepDayPlan,
  PrimarySource,
  SeniorOutcome,
  SessionUser,
  TrackOption,
  UserProfile,
  UserRole,
} from "@/types";
import { DOMAIN_CLUSTERS, SEED_OUTCOMES, SEED_VERSION } from "@/data/seed_outcomes";
import { hashPassword, verifyPassword } from "@/lib/password";
import { scrubStringArray, scrubTextPII } from "@/lib/pii";

interface StoredProfile extends UserProfile {
  password_hash: string;
}

interface DemoStoreState {
  seed_version: string;
  profiles: StoredProfile[];
  outcomes: SeniorOutcome[];
  charters: Record<string, CharterData>;
  skills: Record<string, { checked_skills: string[]; prep_plan: PrepDayPlan[] | null; updated_at: string }>;
}

const STORE_FILE = path.join(os.tmpdir(), "internvantage-demo-store-v2.json");

declare global {
  var __ivDemoStoreV2: DemoStoreState | undefined;
}

function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseClient() !== null;
}

function createInitialDemoState(): DemoStoreState {
  const now = new Date().toISOString();
  const earlier1 = new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString();
  const earlier2 = new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString();

  return {
    seed_version: SEED_VERSION,
    profiles: [
      {
        id: "00000000-0000-4000-8000-000000000001",
        full_name: "Campus Placement Admin",
        email: "admin@xim.edu.in",
        roll_no: null,
        password_hash: hashPassword("Admin@123"),
        role: "admin",
        status: "approved",
        created_at: now,
        approved_at: now,
      },
      {
        id: "00000000-0000-4000-8000-000000000002",
        full_name: "Aarav Mehta",
        email: "intern@stu.xim.edu.in",
        roll_no: "UM25104",
        password_hash: hashPassword("Intern@123"),
        role: "first_year",
        status: "approved",
        created_at: now,
        approved_at: now,
      },
      {
        id: "00000000-0000-4000-8000-000000000003",
        full_name: "Riya Kapoor",
        email: "senior@stu.xim.edu.in",
        roll_no: "UM24019",
        password_hash: hashPassword("Senior@123"),
        role: "senior",
        status: "approved",
        created_at: now,
        approved_at: now,
      },
      {
        id: "00000000-0000-4000-8000-000000000004",
        full_name: "Ananya Das",
        email: "ananya.das@stu.xim.edu.in",
        roll_no: "UM25118",
        password_hash: hashPassword("Student@123"),
        role: "first_year",
        status: "pending",
        created_at: earlier1,
        approved_at: null,
      },
      {
        id: "00000000-0000-4000-8000-000000000005",
        full_name: "Vikram Nair",
        email: "vikram.nair@stu.xim.edu.in",
        roll_no: "UM24087",
        password_hash: hashPassword("Student@123"),
        role: "senior",
        status: "pending",
        created_at: earlier2,
        approved_at: null,
      },
    ],
    outcomes: [...SEED_OUTCOMES],
    charters: {},
    skills: {},
  };
}

function loadDemoStore(): DemoStoreState {
  if (globalThis.__ivDemoStoreV2 && globalThis.__ivDemoStoreV2.seed_version === SEED_VERSION) {
    return globalThis.__ivDemoStoreV2;
  }

  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, "utf8");
      const parsed = JSON.parse(raw) as DemoStoreState;
      if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.outcomes)) {
        if (parsed.seed_version !== SEED_VERSION) {
          // Versioned seed upgrade: replace stale [S] records, preserve [P] & user profiles
          const preservedPrimary = parsed.outcomes.filter((o) => o.source_tag === "P");
          const upgraded: DemoStoreState = {
            ...parsed,
            seed_version: SEED_VERSION,
            outcomes: [...preservedPrimary, ...SEED_OUTCOMES],
          };
          globalThis.__ivDemoStoreV2 = upgraded;
          persistDemoStore(upgraded);
          return upgraded;
        }
        globalThis.__ivDemoStoreV2 = parsed;
        return parsed;
      }
    }
  } catch {
    // Re-seed if cache file is unreadable
  }

  const initial = createInitialDemoState();
  globalThis.__ivDemoStoreV2 = initial;
  persistDemoStore(initial);
  return initial;
}

function persistDemoStore(state: DemoStoreState): void {
  globalThis.__ivDemoStoreV2 = state;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(state), "utf8");
  } catch {
    // Ignore read-only fs errors in edge cases
  }
}

function toPublicProfile(p: StoredProfile): UserProfile {
  return {
    id: p.id,
    full_name: p.full_name,
    email: p.email,
    roll_no: p.roll_no,
    role: p.role,
    status: p.status,
    created_at: p.created_at,
    approved_at: p.approved_at,
  };
}

// ============================================================================
// AUTHENTICATION & ADMIN APPROVAL QUEUE
// ============================================================================

export async function registerStudentAccount(input: {
  full_name: string;
  email: string;
  roll_no: string;
  role: "first_year" | "senior";
  password: string;
}): Promise<{ profile?: UserProfile; error?: string; statusCode?: number }> {
  const email = input.email.trim().toLowerCase();
  const rollNo = input.roll_no.trim().toUpperCase();
  const fullName = input.full_name.trim();

  if (!email.endsWith("@stu.xim.edu.in")) {
    return { error: "Student registration requires a valid @stu.xim.edu.in email.", statusCode: 400 };
  }

  const passwordHash = hashPassword(input.password);
  const sb = getSupabaseClient();

  if (sb) {
    const { data: existing } = await sb
      .from("user_profiles")
      .select("id")
      .or(`email.eq.${email},roll_no.eq.${rollNo}`)
      .limit(1);
    if (existing && existing.length > 0) {
      return { error: "An account with this @stu.xim.edu.in email or roll number already exists.", statusCode: 409 };
    }

    const { data, error } = await sb
      .from("user_profiles")
      .insert({
        full_name: fullName,
        email,
        roll_no: rollNo,
        password_hash: passwordHash,
        role: input.role,
        status: "pending",
      })
      .select("id, full_name, email, roll_no, role, status, created_at, approved_at")
      .single();

    if (error || !data) {
      return { error: error?.message || "Failed to register student.", statusCode: 500 };
    }
    return { profile: data as UserProfile };
  }

  const store = loadDemoStore();
  if (store.profiles.some((p) => p.email.toLowerCase() === email || (p.roll_no && p.roll_no.toUpperCase() === rollNo))) {
    return { error: "An account with this @stu.xim.edu.in email or roll number already exists.", statusCode: 409 };
  }

  const created: StoredProfile = {
    id: crypto.randomUUID(),
    full_name: fullName,
    email,
    roll_no: rollNo,
    password_hash: passwordHash,
    role: input.role,
    status: "pending",
    created_at: new Date().toISOString(),
    approved_at: null,
  };

  store.profiles.unshift(created);
  persistDemoStore(store);
  return { profile: toPublicProfile(created) };
}

export async function authenticateAccount(input: {
  mode: "user" | "admin";
  email: string;
  password: string;
}): Promise<{
  user?: SessionUser;
  errorCode?: "INVALID_DOMAIN" | "INVALID_CREDENTIALS" | "PENDING_APPROVAL" | "REJECTED";
  error?: string;
}> {
  const email = input.email.trim().toLowerCase();

  if (input.mode === "user" && !email.endsWith("@stu.xim.edu.in")) {
    return {
      errorCode: "INVALID_DOMAIN",
      error: "Student sign-in strictly requires an @stu.xim.edu.in email address.",
    };
  }
  if (input.mode === "admin" && !email.endsWith("@xim.edu.in")) {
    return {
      errorCode: "INVALID_DOMAIN",
      error: "Admin sign-in strictly requires an @xim.edu.in email address.",
    };
  }

  const sb = getSupabaseClient();
  let match: StoredProfile | null = null;

  if (sb) {
    const { data } = await sb
      .from("user_profiles")
      .select("id, full_name, email, roll_no, password_hash, role, status, created_at, approved_at")
      .eq("email", email)
      .maybeSingle();
    if (data) {
      match = data as StoredProfile;
    }
  } else {
    const store = loadDemoStore();
    match = store.profiles.find((p) => p.email.toLowerCase() === email) ?? null;
  }

  if (!match || !verifyPassword(input.password, match.password_hash)) {
    return {
      errorCode: "INVALID_CREDENTIALS",
      error: "Invalid email or password.",
    };
  }

  if (input.mode === "admin" && match.role !== "admin") {
    return {
      errorCode: "INVALID_DOMAIN",
      error: "This account does not have Admin privileges.",
    };
  }

  if (input.mode === "user" && match.role === "admin") {
    return {
      errorCode: "INVALID_DOMAIN",
      error: "Admin accounts must sign in using the Sign In as Admin tab.",
    };
  }

  if (match.status === "pending") {
    return {
      errorCode: "PENDING_APPROVAL",
      error: "Pending Admin Approval: Your campus account is awaiting verification in the Admin queue.",
    };
  }

  if (match.status === "rejected") {
    return {
      errorCode: "REJECTED",
      error: "Access Declined: Your campus registration request was rejected by the Admin.",
    };
  }

  return {
    user: {
      id: match.id,
      full_name: match.full_name,
      email: match.email,
      roll_no: match.roll_no,
      role: match.role,
      status: match.status,
    },
  };
}

export async function listStudentAuthRequests(
  statusFilter?: ApprovalStatus | "all"
): Promise<UserProfile[]> {
  const sb = getSupabaseClient();
  if (sb) {
    let query = sb
      .from("user_profiles")
      .select("id, full_name, email, roll_no, role, status, created_at, approved_at")
      .neq("role", "admin")
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "all") {
      query = query.eq("status", statusFilter);
    }
    const { data } = await query;
    return (data as UserProfile[]) || [];
  }

  const store = loadDemoStore();
  return store.profiles
    .filter((p) => p.role !== "admin")
    .filter((p) => !statusFilter || statusFilter === "all" || p.status === statusFilter)
    .map(toPublicProfile);
}

export async function updateStudentApprovalStatus(
  id: string,
  action: "approve" | "reject"
): Promise<UserProfile | null> {
  const newStatus: ApprovalStatus = action === "approve" ? "approved" : "rejected";
  const approvedAt = action === "approve" ? new Date().toISOString() : null;

  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("user_profiles")
      .update({ status: newStatus, approved_at: approvedAt })
      .eq("id", id)
      .neq("role", "admin")
      .select("id, full_name, email, roll_no, role, status, created_at, approved_at")
      .single();
    if (error || !data) return null;
    return data as UserProfile;
  }

  const store = loadDemoStore();
  const idx = store.profiles.findIndex((p) => p.id === id && p.role !== "admin");
  if (idx === -1) return null;

  store.profiles[idx] = {
    ...store.profiles[idx],
    status: newStatus,
    approved_at: approvedAt,
  };
  persistDemoStore(store);
  return toPublicProfile(store.profiles[idx]);
}

// ============================================================================
// ANONYMIZED SENIOR OUTCOMES & 2-TIER COLD-START BENCHMARKS
// ============================================================================

export async function listPublicOutcomes(options?: { includeHidden?: boolean }): Promise<SeniorOutcome[]> {
  const sb = getSupabaseClient();
  if (sb) {
    const table = options?.includeHidden ? "senior_outcomes" : "senior_outcomes_public";
    const { data } = await sb
      .from(table)
      .select(
        "id, company, role, domain_cluster, program_track, typical_duration_weeks, source_tag, ppo_outcome, project_context, ppo_criteria, unwritten_rules, stage_pitfalls, required_skills, day1_tools_and_frameworks, week1_deliverables, manager_1on1_questions, evaluation_rubric_weights, primary_sources, rag_text, is_pii_verified, created_at"
      )
      .order("created_at", { ascending: false });

    if (data && data.length > 0) {
      return data as SeniorOutcome[];
    }
    return options?.includeHidden ? SEED_OUTCOMES : SEED_OUTCOMES.filter((r) => r.is_pii_verified);
  }

  const store = loadDemoStore();
  const rows = options?.includeHidden
    ? store.outcomes
    : store.outcomes.filter((o) => o.is_pii_verified);
  // Keep primary [P] records newest first, followed by [S] seed order
  return [...rows].sort((a, b) => {
    if (a.source_tag !== b.source_tag) return a.source_tag === "P" ? -1 : 1;
    return b.created_at.localeCompare(a.created_at);
  });
}

export async function getBenchmarkIntelligence(filters: {
  company?: string;
  role?: string;
  domain_cluster?: string;
}): Promise<BenchmarkResponse> {
  const all = await listPublicOutcomes();

  const domains = Array.from(
    new Set(all.map((r) => r.domain_cluster))
  ) as DomainCluster[];
  const orderedDomains = DOMAIN_CLUSTERS.filter((d) => domains.includes(d));
  for (const d of domains) {
    if (!orderedDomains.includes(d)) orderedDomains.push(d);
  }

  const companies = Array.from(new Set(all.map((r) => r.company))).sort();
  const roles = Array.from(new Set(all.map((r) => r.role))).sort();

  const trackMap = new Map<string, TrackOption>();
  for (const r of all) {
    const key = `${r.company}|||${r.role}|||${r.domain_cluster}`;
    if (!trackMap.has(key)) {
      trackMap.set(key, {
        company: r.company,
        role: r.role,
        domain_cluster: r.domain_cluster,
      });
    }
  }
  const tracks = Array.from(trackMap.values());
  const uniqueTrackPairs = new Set(all.map((r) => `${r.company}|||${r.role}`));

  const companyFilter = filters.company?.trim();
  const roleFilter = filters.role?.trim();
  const domainFilter = filters.domain_cluster?.trim();

  let firmRecords = all;
  if (companyFilter && companyFilter !== "All") {
    firmRecords = firmRecords.filter(
      (r) => r.company.toLowerCase() === companyFilter.toLowerCase()
    );
  }
  if (roleFilter && roleFilter !== "All") {
    firmRecords = firmRecords.filter(
      (r) => r.role.toLowerCase() === roleFilter.toLowerCase()
    );
  }
  if (domainFilter && domainFilter !== "All") {
    firmRecords = firmRecords.filter(
      (r) => r.domain_cluster.toLowerCase() === domainFilter.toLowerCase()
    );
  }

  const firmN = firmRecords.length;

  // Determine active domain cluster for 2-Tier Cold-Start Fallback
  const inferredDomain: DomainCluster | undefined =
    domainFilter && domainFilter !== "All"
      ? (domainFilter as DomainCluster)
      : firmRecords[0]?.domain_cluster ??
        (companyFilter && companyFilter !== "All"
          ? all.find((r) => r.company.toLowerCase() === companyFilter.toLowerCase())?.domain_cluster
          : undefined) ??
        (roleFilter && roleFilter !== "All"
          ? all.find((r) => r.role.toLowerCase() === roleFilter.toLowerCase())?.domain_cluster
          : undefined);

  // 2-Tier Cold-Start Fallback: if firm_n < 3 when a specific firm or role is selected,
  // blend same-domain_cluster records
  const hasSpecificFilter = Boolean(
    (companyFilter && companyFilter !== "All") ||
      (roleFilter && roleFilter !== "All")
  );
  const shouldFallback = firmN < 3 && hasSpecificFilter;

  let clusterRecords: SeniorOutcome[] = [];
  if (shouldFallback) {
    const firmIds = new Set(firmRecords.map((r) => r.id));
    clusterRecords = all.filter((r) => {
      if (firmIds.has(r.id)) return false;
      if (inferredDomain) {
        return r.domain_cluster === inferredDomain;
      }
      if (roleFilter && roleFilter !== "All") {
        return r.role.toLowerCase() === roleFilter.toLowerCase();
      }
      return false;
    });
  }

  const blendedRecords = shouldFallback
    ? [...firmRecords, ...clusterRecords]
    : firmRecords;

  return {
    firm_records: firmRecords,
    cluster_records: clusterRecords,
    blended_records: blendedRecords,
    firm_n: firmN,
    cluster_n: clusterRecords.length,
    total_n: blendedRecords.length,
    cold_start_fallback: shouldFallback && clusterRecords.length > 0,
    companies,
    roles,
    domains: orderedDomains,
    tracks,
    library_stats: {
      total_records: all.length,
      unique_tracks: uniqueTrackPairs.size,
      total_domains: orderedDomains.length,
    },
  };
}

export function buildRagTextFromOutcome(o: {
  company: string;
  role: string;
  domain_cluster: string;
  program_track: string;
  typical_duration_weeks: number;
  ppo_outcome: string;
  source_tag: string;
  project_context: string;
  ppo_criteria: string[];
  unwritten_rules: string[];
  stage_pitfalls: { week_1_2: string; mid_review: string; final_review: string };
  required_skills: string[];
  day1_tools_and_frameworks: string[];
  week1_deliverables: string[];
  manager_1on1_questions: string[];
}): string {
  return `Company: ${o.company} | Role: ${o.role} | Domain: ${o.domain_cluster} | Track: ${o.program_track} (${o.typical_duration_weeks} weeks) | Outcome: ${o.ppo_outcome} | Evidence Tag: [${o.source_tag}]. Project Context: ${o.project_context} PPO Evaluation Criteria: ${o.ppo_criteria.join(" ; ")}. Unwritten Rules: ${o.unwritten_rules.join(" ; ")}. Stage Pitfalls — Week 1-2: ${o.stage_pitfalls.week_1_2} Mid-Review: ${o.stage_pitfalls.mid_review} Final Review: ${o.stage_pitfalls.final_review}. Pre-Day-1 Required Skills: ${o.required_skills.join(", ")}. Tools & Frameworks: ${o.day1_tools_and_frameworks.join(", ")}. Week-1 Deliverables: ${o.week1_deliverables.join(" ; ")}. Recommended Week-1 Manager 1:1 Questions: ${o.manager_1on1_questions.join(" | ")}`;
}

export async function createAnonymizedOutcome(input: {
  company: string;
  role: string;
  domain_cluster: DomainCluster;
  program_track?: string;
  typical_duration_weeks?: number;
  ppo_outcome: PPOOutcome;
  project_context?: string;
  ppo_criteria: string[];
  unwritten_rules: string[];
  stage_pitfalls: { week_1_2: string; mid_review: string; final_review: string };
  required_skills: string[];
  day1_tools_and_frameworks?: string[];
  week1_deliverables?: string[];
  manager_1on1_questions?: string[];
  evaluation_rubric_weights?: Record<string, number>;
  primary_sources?: PrimarySource[];
}): Promise<SeniorOutcome> {
  // Server-side defense-in-depth PII scrubbing (ZERO contributor identity ever stored)
  const cleanCompany = scrubTextPII(input.company).scrubbed.trim();
  const cleanRole = scrubTextPII(input.role).scrubbed.trim();
  const cleanTrack =
    scrubTextPII(input.program_track || "").scrubbed.trim() ||
    `${input.domain_cluster} Summer Internship Track`;
  const durationWeeks = input.typical_duration_weeks && input.typical_duration_weeks >= 4
    ? input.typical_duration_weeks
    : 8;

  const scrubbedCriteria = scrubStringArray(input.ppo_criteria).scrubbed.filter((s) => s.trim().length > 0);
  const scrubbedRules = scrubStringArray(input.unwritten_rules).scrubbed.filter((s) => s.trim().length > 0);
  const scrubbedSkills = scrubStringArray(input.required_skills).scrubbed.filter((s) => s.trim().length > 0);
  const scrubbedTools = scrubStringArray(input.day1_tools_and_frameworks || []).scrubbed.filter((s) => s.trim().length > 0);
  const scrubbedDeliverables = scrubStringArray(input.week1_deliverables || []).scrubbed.filter((s) => s.trim().length > 0);
  const scrubbedQuestions = scrubStringArray(input.manager_1on1_questions || []).scrubbed.filter((s) => s.trim().length > 0);
  const scrubbedContext =
    scrubTextPII(input.project_context || "").scrubbed.trim() ||
    `Summer internship project in ${cleanCompany} (${cleanRole} · ${input.domain_cluster}).`;

  const cleanPitfalls = {
    week_1_2: scrubTextPII(input.stage_pitfalls.week_1_2).scrubbed.trim(),
    mid_review: scrubTextPII(input.stage_pitfalls.mid_review).scrubbed.trim(),
    final_review: scrubTextPII(input.stage_pitfalls.final_review).scrubbed.trim(),
  };

  const defaultDeliverables =
    scrubbedDeliverables.length > 0
      ? scrubbedDeliverables
      : [
          `Publish a 1-page Problem Brief defining baseline KPIs and scope boundaries for ${cleanCompany}`,
          `Complete 3-4 stakeholder alignment interviews across the ${cleanRole} workstream`,
          "Lock Mid-Review milestone criteria and prototype/model structure with mentor",
        ];

  const defaultQuestions =
    scrubbedQuestions.length > 0
      ? scrubbedQuestions
      : [
          `What single shipped artifact by Mid-Review proves I am tracking above the ${cleanCompany} return-offer bar?`,
          `Which stakeholders hold the strongest context on dependencies I should respect before scoping?`,
          `What past intern proposals failed in leadership review on this ${cleanRole} track, and why?`,
          "How should I structure our weekly 1:1s—pre-read brief ahead or live walkthrough of decisions?",
          "Which business or operational metric carries the highest visibility in Final Review?",
        ];

  const defaultTools =
    scrubbedTools.length > 0
      ? scrubbedTools
      : scrubbedSkills.slice(0, 4);

  const defaultWeights =
    input.evaluation_rubric_weights && Object.keys(input.evaluation_rubric_weights).length > 0
      ? input.evaluation_rubric_weights
      : {
          "Problem Solving & Analytical Rigor": 35,
          "Execution & Delivery Ownership": 30,
          "Stakeholder Alignment & Influence": 20,
          "Executive Communication Hygiene": 15,
        };

  const ragText = buildRagTextFromOutcome({
    company: cleanCompany,
    role: cleanRole,
    domain_cluster: input.domain_cluster,
    program_track: cleanTrack,
    typical_duration_weeks: durationWeeks,
    ppo_outcome: input.ppo_outcome,
    source_tag: "P",
    project_context: scrubbedContext,
    ppo_criteria: scrubbedCriteria,
    unwritten_rules: scrubbedRules,
    stage_pitfalls: cleanPitfalls,
    required_skills: scrubbedSkills,
    day1_tools_and_frameworks: defaultTools,
    week1_deliverables: defaultDeliverables,
    manager_1on1_questions: defaultQuestions,
  });

  const newOutcome: SeniorOutcome = {
    id: `primary-${crypto.randomUUID().slice(0, 8)}`,
    company: cleanCompany,
    role: cleanRole,
    domain_cluster: input.domain_cluster,
    program_track: cleanTrack,
    typical_duration_weeks: durationWeeks,
    source_tag: "P",
    ppo_outcome: input.ppo_outcome,
    project_context: scrubbedContext,
    ppo_criteria: scrubbedCriteria,
    unwritten_rules: scrubbedRules,
    stage_pitfalls: cleanPitfalls,
    required_skills: scrubbedSkills,
    day1_tools_and_frameworks: defaultTools,
    week1_deliverables: defaultDeliverables,
    manager_1on1_questions: defaultQuestions,
    evaluation_rubric_weights: defaultWeights,
    primary_sources: input.primary_sources || [],
    rag_text: ragText,
    is_pii_verified: true,
    created_at: new Date().toISOString(),
  };

  const sb = getSupabaseClient();
  if (sb) {
    const { data, error } = await sb
      .from("senior_outcomes")
      .insert({
        company: newOutcome.company,
        role: newOutcome.role,
        domain_cluster: newOutcome.domain_cluster,
        program_track: newOutcome.program_track,
        typical_duration_weeks: newOutcome.typical_duration_weeks,
        source_tag: "P",
        ppo_outcome: newOutcome.ppo_outcome,
        project_context: newOutcome.project_context,
        ppo_criteria: newOutcome.ppo_criteria,
        unwritten_rules: newOutcome.unwritten_rules,
        stage_pitfalls: newOutcome.stage_pitfalls,
        required_skills: newOutcome.required_skills,
        day1_tools_and_frameworks: newOutcome.day1_tools_and_frameworks,
        week1_deliverables: newOutcome.week1_deliverables,
        manager_1on1_questions: newOutcome.manager_1on1_questions,
        evaluation_rubric_weights: newOutcome.evaluation_rubric_weights,
        primary_sources: newOutcome.primary_sources,
        rag_text: newOutcome.rag_text,
        is_pii_verified: true,
      })
      .select(
        "id, company, role, domain_cluster, program_track, typical_duration_weeks, source_tag, ppo_outcome, project_context, ppo_criteria, unwritten_rules, stage_pitfalls, required_skills, day1_tools_and_frameworks, week1_deliverables, manager_1on1_questions, evaluation_rubric_weights, primary_sources, rag_text, is_pii_verified, created_at"
      )
      .single();

    if (!error && data) {
      return data as SeniorOutcome;
    }
  }

  const store = loadDemoStore();
  store.outcomes.unshift(newOutcome);
  persistDemoStore(store);
  return newOutcome;
}

export async function setOutcomeVisibility(
  id: string,
  isVerified: boolean
): Promise<SeniorOutcome | null> {
  const sb = getSupabaseClient();
  if (sb) {
    const { data } = await sb
      .from("senior_outcomes")
      .update({ is_pii_verified: isVerified })
      .eq("id", id)
      .select(
        "id, company, role, domain_cluster, program_track, typical_duration_weeks, source_tag, ppo_outcome, project_context, ppo_criteria, unwritten_rules, stage_pitfalls, required_skills, day1_tools_and_frameworks, week1_deliverables, manager_1on1_questions, evaluation_rubric_weights, primary_sources, rag_text, is_pii_verified, created_at"
      )
      .single();
    return (data as SeniorOutcome) || null;
  }

  const store = loadDemoStore();
  const idx = store.outcomes.findIndex((o) => o.id === id);
  if (idx === -1) return null;
  store.outcomes[idx] = { ...store.outcomes[idx], is_pii_verified: isVerified };
  persistDemoStore(store);
  return store.outcomes[idx];
}

// ============================================================================
// USER CHARTER & SKILL PROGRESS PERSISTENCE
// ============================================================================

export async function getUserCharter(
  userId: string,
  company: string,
  role: string
): Promise<CharterData | null> {
  const key = `${userId}::${company.toLowerCase()}::${role.toLowerCase()}`;
  const sb = getSupabaseClient();
  if (sb) {
    const { data } = await sb
      .from("user_charters")
      .select("*")
      .eq("user_id", userId)
      .eq("company", company)
      .eq("role", role)
      .maybeSingle();
    if (data) {
      return {
        company: data.company,
        role: data.role,
        project_brief: data.project_brief || "",
        pre_brief_mode: !data.project_brief,
        deliverables: data.deliverables || [],
        questions: data.questions || [],
        success_metrics: data.success_metrics || [],
        updated_at: data.updated_at,
      };
    }
    return null;
  }

  const store = loadDemoStore();
  return store.charters[key] ?? null;
}

export async function saveUserCharter(
  userId: string,
  charter: CharterData
): Promise<CharterData> {
  const updated: CharterData = {
    ...charter,
    updated_at: new Date().toISOString(),
  };
  const key = `${userId}::${charter.company.toLowerCase()}::${charter.role.toLowerCase()}`;
  const sb = getSupabaseClient();
  if (sb) {
    await sb.from("user_charters").upsert(
      {
        user_id: userId,
        company: charter.company,
        role: charter.role,
        project_brief: charter.project_brief,
        deliverables: charter.deliverables,
        questions: charter.questions,
        success_metrics: charter.success_metrics,
        updated_at: updated.updated_at,
      },
      { onConflict: "user_id,company,role" }
    );
    return updated;
  }

  const store = loadDemoStore();
  store.charters[key] = updated;
  persistDemoStore(store);
  return updated;
}

export async function getUserSkillProgress(
  userId: string,
  company: string,
  role: string
): Promise<{ checked_skills: string[]; prep_plan: PrepDayPlan[] | null; updated_at: string } | null> {
  const key = `${userId}::${company.toLowerCase()}::${role.toLowerCase()}`;
  const sb = getSupabaseClient();
  if (sb) {
    const { data } = await sb
      .from("user_skill_progress")
      .select("checked_skills, prep_plan, updated_at")
      .eq("user_id", userId)
      .eq("company", company)
      .eq("role", role)
      .maybeSingle();
    if (data) {
      return {
        checked_skills: data.checked_skills || [],
        prep_plan: data.prep_plan || null,
        updated_at: data.updated_at,
      };
    }
    return null;
  }

  const store = loadDemoStore();
  return store.skills[key] ?? null;
}

export async function saveUserSkillProgress(
  userId: string,
  company: string,
  role: string,
  payload: { checked_skills: string[]; prep_plan?: PrepDayPlan[] | null }
): Promise<{ checked_skills: string[]; prep_plan: PrepDayPlan[] | null; updated_at: string }> {
  const key = `${userId}::${company.toLowerCase()}::${role.toLowerCase()}`;
  const existing = await getUserSkillProgress(userId, company, role);
  const next = {
    checked_skills: payload.checked_skills,
    prep_plan: payload.prep_plan !== undefined ? payload.prep_plan : existing?.prep_plan ?? null,
    updated_at: new Date().toISOString(),
  };

  const sb = getSupabaseClient();
  if (sb) {
    await sb.from("user_skill_progress").upsert(
      {
        user_id: userId,
        company,
        role,
        checked_skills: next.checked_skills,
        prep_plan: next.prep_plan,
        updated_at: next.updated_at,
      },
      { onConflict: "user_id,company,role" }
    );
    return next;
  }

  const store = loadDemoStore();
  store.skills[key] = next;
  persistDemoStore(store);
  return next;
}

export function getDefaultRouteForRole(role: UserRole): string {
  if (role === "admin") return "/admin";
  return "/explorer";
}
