import { GoogleGenAI, Type } from "@google/genai";
import type {
  CharterDeliverable,
  CharterQuestion,
  DomainCluster,
  IntakeParseResponse,
  PPOOutcome,
  PrepDayPlan,
  QACitation,
  QAResponse,
  SeniorOutcome,
} from "@/types";
import { DOMAIN_CLUSTERS } from "@/data/seed_outcomes";
import { scrubStringArray, scrubTextPII } from "@/lib/pii";

const MODEL_CANDIDATES = [
  "gemini-2.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
];
let cachedWorkingModel: string | null = null;

async function generateWithModelFallback(
  client: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI["models"]["generateContent"]>[0], "model">
) {
  const ordered = cachedWorkingModel
    ? [cachedWorkingModel, ...MODEL_CANDIDATES.filter((m) => m !== cachedWorkingModel)]
    : MODEL_CANDIDATES;

  let lastErr: unknown;
  for (const model of ordered) {
    try {
      const response = await client.models.generateContent({
        ...params,
        model,
      });
      cachedWorkingModel = model;
      return response;
    } catch (err: unknown) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      if (status === 404 || status === 503 || status === 429) {
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

/**
 * Reads GEMINI_API_KEY directly from process.env (accepting any non-empty key format,
 * including AQ.-prefixed keys — never filtering for AIza).
 */
export function getGeminiApiKey(): string | null {
  const raw = process.env.GEMINI_API_KEY?.trim();
  return raw && raw.length > 0 ? raw : null;
}

export function isGeminiLiveConfigured(): boolean {
  return getGeminiApiKey() !== null;
}

function getClient(): GoogleGenAI | null {
  const apiKey = getGeminiApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

const OUT_OF_SCOPE_PATTERNS = [
  /\bdress\s*code\b/i,
  /\battire\b/i,
  /\bsuit\b/i,
  /\btie\b/i,
  /\bstipend\b/i,
  /\bsalary\b/i,
  /\bcompensation\b/i,
  /\bnegotiat(e|ing)\b/i,
  /\bcommute\b/i,
  /\bhostel\b/i,
  /\baccommodation\b/i,
  /\bcanteen\b/i,
  /\bresume\b/i,
  /\bcv\s*review\b/i,
  /\bmock\s*interview\b/i,
  /\binterview\s*prep\b/i,
  /\bweather\b/i,
  /\bgeneral\s*hr\b/i,
  /\bhr\s*policy\b/i,
];

function isOutOfScopeQuery(query: string): string | null {
  for (const rx of OUT_OF_SCOPE_PATTERNS) {
    if (rx.test(query)) {
      return "Query asks about out-of-scope topics (e.g., dress code, stipend/compensation negotiation, resume review, interview prep, or generic HR logistics) not supported by verified on-the-job PPO conversion records.";
    }
  }
  return null;
}

function rankRecordsForQuery(query: string, records: SeniorOutcome[]): SeniorOutcome[] {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);

  if (tokens.length === 0) return records;

  return [...records].sort((a, b) => {
    const score = (r: SeniorOutcome) => {
      const hay = (r.rag_text || `${r.company} ${r.role} ${r.ppo_criteria.join(" ")}`).toLowerCase();
      let s = 0;
      for (const t of tokens) {
        if (hay.includes(t)) s += 1;
      }
      return s;
    };
    return score(b) - score(a);
  });
}

function formatRecordsContext(records: SeniorOutcome[]): string {
  return records
    .map((r, idx) => {
      const weights = Object.entries(r.evaluation_rubric_weights || {})
        .map(([k, v]) => `${k}: ${v}%`)
        .join(", ");
      const sources = (r.primary_sources || [])
        .map((s) => `${s.title} (${s.url})`)
        .join(" | ");
      return `[RECORD ${idx + 1}] id=${r.id} | source_tag=[${r.source_tag}] | company=${r.company} | role=${r.role} | domain=${r.domain_cluster} | track=${r.program_track} (${r.typical_duration_weeks}w) | ppo_outcome=${r.ppo_outcome}
  rubric_weights: ${weights}
  rag_summary: ${r.rag_text}
  primary_sources: ${sources || "Anonymous primary [P] submission"}`;
    })
    .join("\n\n");
}

function toCitation(r: SeniorOutcome): QACitation {
  return {
    id: r.id,
    company: r.company,
    role: r.role,
    domain_cluster: r.domain_cluster,
    program_track: r.program_track,
    source_tag: r.source_tag,
    ppo_outcome: r.ppo_outcome,
    excerpt: r.ppo_criteria[0] || r.unwritten_rules[0] || r.stage_pitfalls.week_1_2,
    primary_sources: r.primary_sources || [],
  };
}

function buildLocalQAFallback(
  query: string,
  records: SeniorOutcome[],
  meta: { firm_n: number; cluster_n: number; cold_start_fallback: boolean }
): QAResponse {
  const scopeReason = isOutOfScopeQuery(query);
  if (scopeReason || records.length === 0) {
    return {
      answer:
        "Guardrail Refusal: I cannot answer this question because InternVantage only synthesizes insights grounded in verified senior on-the-job PPO conversion records. No verified records support dress code, stipend negotiation, generic HR advice, or out-of-scope queries.",
      cited_records: [],
      is_refusal: true,
      refusal_reason:
        scopeReason || "Zero matching verified senior records found for this query.",
      ai_mode: "local_fallback",
      grounding_summary: meta,
    };
  }

  const ranked = rankRecordsForQuery(query, records);
  const top = ranked.slice(0, 4);
  const cited = top.map(toCitation);

  const converted = ranked.filter((r) => r.ppo_outcome === "Converted");
  const nonConverted = ranked.filter((r) => r.ppo_outcome !== "Converted");

  const criteriaBullets = top
    .slice(0, 3)
    .map(
      (r) =>
        `- **${r.company} — ${r.program_track} (${r.ppo_outcome}) [${r.source_tag}]**: ${r.ppo_criteria[0]}`
    )
    .join("\n");

  const rulesBullets = top
    .slice(0, 3)
    .map(
      (r) =>
        `- **${r.company} [${r.source_tag}]**: ${r.unwritten_rules[0] || r.stage_pitfalls.week_1_2}`
    )
    .join("\n");

  const contrastLine =
    nonConverted.length > 0 && converted.length > 0
      ? `\n**Converted vs. ${nonConverted[0].ppo_outcome} Pattern**\n- Converts at ${converted[0].company} [${converted[0].source_tag}] anchored work to top rubric weights (${Object.entries(converted[0].evaluation_rubric_weights).slice(0, 2).map(([k, v]) => `${k} ${v}%`).join(", ")}), whereas ${nonConverted[0].ppo_outcome} records [${nonConverted[0].source_tag}] stalled on: ${nonConverted[0].stage_pitfalls.mid_review}`
      : "";

  const firstQuestion = top[0]?.manager_1on1_questions?.[0];

  const answer = `Based strictly on ${records.length} verified senior conversion record(s)${
    meta.cold_start_fallback
      ? ` (blending ${meta.firm_n} firm-specific + ${meta.cluster_n} same-domain cluster benchmarks)`
      : ""
  }:

**Core PPO Evaluation Bars**
${criteriaBullets}

**Unwritten Execution Norms & Pitfalls**
${rulesBullets}
${contrastLine}${
    firstQuestion
      ? `\n\n**Recommended Week-1 1:1 Question**\n"${firstQuestion}" [${top[0].source_tag}]`
      : ""
  }`;

  return {
    answer,
    cited_records: cited,
    is_refusal: false,
    refusal_reason: null,
    ai_mode: "local_fallback",
    grounding_summary: meta,
  };
}

export async function generateGroundedQA(
  query: string,
  records: SeniorOutcome[],
  meta: { firm_n: number; cluster_n: number; cold_start_fallback: boolean }
): Promise<QAResponse> {
  const scopeReason = isOutOfScopeQuery(query);
  if (scopeReason || records.length === 0) {
    return {
      answer:
        "Guardrail Refusal: This question falls outside verified on-the-job PPO conversion records. InternVantage refuses to invent generic HR tips, dress code guidance, stipend advice, or ungrounded career claims.",
      cited_records: [],
      is_refusal: true,
      refusal_reason:
        scopeReason || "No verified senior records matched the selected filters.",
      ai_mode: getClient() ? "live_gemini" : "local_fallback",
      grounding_summary: meta,
    };
  }

  const ranked = rankRecordsForQuery(query, records);
  const client = getClient();
  if (!client) {
    return buildLocalQAFallback(query, ranked, meta);
  }

  try {
    const context = formatRecordsContext(ranked.slice(0, 8));
    const response = await generateWithModelFallback(client, {
      contents: `USER QUESTION: "${query}"

VERIFIED DATABASE RECORDS (ONLY SOURCE OF TRUTH):
${context}`,
      config: {
        temperature: 0.1,
        systemInstruction: `You are the InternVantage Grounded RAG Copilot for XIM University MBA summer interns (Domain A3: On-the-Job PPO Conversion).
STRICT RULES:
1. Answer ONLY using facts explicitly present in the provided VERIFIED DATABASE RECORDS (rag_summary, rubric_weights, program_track, ppo_outcome, primary_sources). Never invent generic HR advice, dress code, compensation/stipend tips, resume feedback, or interview prep.
2. When records include both "Converted" and "PPI / Waitlisted" or "Not Converted" outcomes, explicitly contrast what separated Converted performers from waitlisted/non-converted pitfalls using the rubric weights and stage pitfalls.
3. If the user's question cannot be directly answered from the provided records, OR asks for out-of-scope/generic advice, set is_refusal=true, explain clearly in refusal_reason, and return an empty cited_ids array.
4. Cite every claim inline using [S] or [P] matching each record's source_tag and company/track name (e.g., "IBM Software PM [S]").
5. Never include or speculate about personal names, student roll numbers, or emails.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            is_refusal: { type: Type.BOOLEAN },
            refusal_reason: { type: Type.STRING, nullable: true },
            answer: { type: Type.STRING },
            cited_ids: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ["is_refusal", "answer", "cited_ids"],
        },
      },
    });

    const rawJson = response.text;
    if (!rawJson) {
      return buildLocalQAFallback(query, ranked, meta);
    }

    const parsed = JSON.parse(rawJson) as {
      is_refusal: boolean;
      refusal_reason?: string | null;
      answer: string;
      cited_ids: string[];
    };

    const recordMap = new Map(ranked.map((r) => [r.id, r]));
    const citedRecords: QACitation[] = (parsed.is_refusal ? [] : parsed.cited_ids || [])
      .map((id) => recordMap.get(id))
      .filter((r): r is SeniorOutcome => Boolean(r))
      .map(toCitation);

    const finalCitations =
      !parsed.is_refusal && citedRecords.length === 0
        ? ranked.slice(0, 3).map(toCitation)
        : citedRecords;

    return {
      answer: parsed.answer,
      cited_records: finalCitations,
      is_refusal: Boolean(parsed.is_refusal),
      refusal_reason: parsed.is_refusal
        ? parsed.refusal_reason || "Insufficient evidence in verified senior records."
        : null,
      ai_mode: "live_gemini",
      grounding_summary: meta,
    };
  } catch (err) {
    console.error("Gemini QA error, falling back:", err);
    return buildLocalQAFallback(query, ranked, meta);
  }
}

function buildLocalCharterTailor(
  company: string,
  role: string,
  projectBrief: string,
  records: SeniorOutcome[]
): {
  deliverables: CharterDeliverable[];
  questions: CharterQuestion[];
  success_metrics: string[];
  rubric_weights: Record<string, number>;
  ai_mode: "local_fallback";
} {
  const primary = records[0];
  const briefSnippet = projectBrief.trim().slice(0, 90);
  const deliverablesPool = Array.from(
    new Set(records.flatMap((r) => r.week1_deliverables || []))
  );
  const questionsPool = Array.from(
    new Set(records.flatMap((r) => r.manager_1on1_questions || []))
  );

  const deliverables: CharterDeliverable[] = [
    {
      id: "del-1",
      title: briefSnippet
        ? `Week 1 Brief Framing: Align "${briefSnippet}..." with baseline KPIs`
        : deliverablesPool[0] || `Week 1: Publish Problem Brief & scope boundaries for ${company}`,
      metric: primary?.ppo_criteria[0] || "Written 1-page framing signed off in Week 1",
      milestone: "Week 1",
      completed: false,
    },
    {
      id: "del-2",
      title: deliverablesPool[1] || `Week 1-2: Complete stakeholder discovery & baseline audit`,
      metric: primary?.ppo_criteria[1] || "Validated with 3+ cross-functional partners",
      milestone: "Week 1",
      completed: false,
    },
    {
      id: "del-3",
      title: deliverablesPool[2] || `Mid-Review: Deliver V1 prototype/model aligned to rubric weights`,
      metric: primary?.stage_pitfalls.mid_review
        ? `Avoid pitfall: ${primary.stage_pitfalls.mid_review.slice(0, 80)}`
        : "Zero unresolved dependencies before Mid-Review",
      milestone: "Mid-Review",
      completed: false,
    },
    {
      id: "del-4",
      title: deliverablesPool[3] || `Final Review: Deliver handoff-ready executive readout & ROI plan`,
      metric: primary?.ppo_criteria[2] || "Quantified business impact endorsed by manager",
      milestone: "Final Review",
      completed: false,
    },
  ];

  const finalQuestions = (
    questionsPool.length >= 5
      ? questionsPool.slice(0, 5)
      : [
          ...questionsPool,
          `Which specific deliverable on ${company}'s ${role} track carries the highest Mid-Review visibility?`,
          `What separated past Converted interns from PPI/Waitlisted interns in Week 1–2?`,
          `Who are the key partners whose early sign-off prevents Mid-Review blockers?`,
          `How do you prefer weekly 1:1s structured—pre-read doc or live blocker walkthrough?`,
          `What does a handoff-ready final artifact look like for the receiving team?`,
        ].slice(0, 5)
  ).map((q, idx) => ({
    id: `q-${idx + 1}`,
    question: q,
    why_it_matters: `Grounded in ${primary?.company || company} [${primary?.source_tag || "S"}] rubric & pitfalls.`,
    pinned: true,
  }));

  return {
    deliverables,
    questions: finalQuestions,
    success_metrics: primary?.ppo_criteria.slice(0, 3) || [
      "Quantified deliverable impact aligned to team KPIs",
      "Proactive stakeholder pre-alignment before Mid-Review",
    ],
    rubric_weights: primary?.evaluation_rubric_weights || {
      "Problem Solving & Rigor": 35,
      "Execution & Delivery": 35,
      "Stakeholder Communication": 30,
    },
    ai_mode: "local_fallback",
  };
}

export async function tailorCharterWithAI(
  company: string,
  role: string,
  projectBrief: string,
  records: SeniorOutcome[]
): Promise<{
  deliverables: CharterDeliverable[];
  questions: CharterQuestion[];
  success_metrics: string[];
  rubric_weights: Record<string, number>;
  ai_mode: "live_gemini" | "local_fallback";
}> {
  const client = getClient();
  if (!client || records.length === 0) {
    return buildLocalCharterTailor(company, role, projectBrief, records);
  }

  try {
    const primary = records[0];
    const detailedContext = records
      .slice(0, 5)
      .map((r, idx) => {
        const weights = Object.entries(r.evaluation_rubric_weights || {})
          .map(([k, v]) => `${k}: ${v}%`)
          .join(", ");
        return `[RECORD ${idx + 1}] ${r.company} (${r.role}) [${r.source_tag}] | Outcome=${r.ppo_outcome}
  Evaluation Rubric Weights: ${weights}
  PPO Criteria: ${r.ppo_criteria.join(" ; ")}
  Unwritten Rules: ${r.unwritten_rules.join(" ; ")}
  Stage Pitfalls: Week 1-2="${r.stage_pitfalls.week_1_2}" | Mid-Review="${r.stage_pitfalls.mid_review}" | Final="${r.stage_pitfalls.final_review}"
  Week-1 Deliverables: ${r.week1_deliverables.join(" ; ")}
  Manager 1:1 Questions: ${r.manager_1on1_questions.join(" | ")}`;
      })
      .join("\n\n");

    const response = await generateWithModelFallback(client, {
      contents: `TARGET FIRM: ${company}
TARGET ROLE: ${role}
INTERN PROJECT BRIEF / JD: "${projectBrief || "Pre-brief mode: intern has not yet received their formal brief."}"

VERIFIED SENIOR RECORDS (WITH RUBRIC WEIGHTS & STAGE PITFALLS):
${detailedContext}`,
      config: {
        temperature: 0.2,
        systemInstruction: `You are an MBA PPO Alignment Architect for InternVantage.
Cross-reference the intern's project brief with the VERIFIED SENIOR RECORDS (specifically weighting the Evaluation Rubric Weights, PPO Criteria, Unwritten Rules, and Stage Pitfalls) to produce:
1. 4 concrete, measurable deliverables spanning Week 1, Mid-Review, and Final Review directly aligned to the highest-weighted rubric criteria.
2. 3 measurable PPO success metrics grounded strictly in the senior criteria & rubric weights.
3. Exactly 5 sharp Week-1 manager 1:1 alignment questions adapted from the records' manager_1on1_questions and tailored to the intern's brief.
Never invent generic HR advice.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            deliverables: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  metric: { type: Type.STRING },
                  milestone: { type: Type.STRING },
                },
                required: ["title", "metric", "milestone"],
              },
            },
            success_metrics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  why_it_matters: { type: Type.STRING },
                },
                required: ["question", "why_it_matters"],
              },
            },
          },
          required: ["deliverables", "success_metrics", "questions"],
        },
      },
    });

    const text = response.text;
    if (!text) return buildLocalCharterTailor(company, role, projectBrief, records);

    const parsed = JSON.parse(text) as {
      deliverables: { title: string; metric: string; milestone: string }[];
      success_metrics: string[];
      questions: { question: string; why_it_matters: string }[];
    };

    const normalizeMilestone = (m: string): "Week 1" | "Mid-Review" | "Final Review" => {
      if (/final/i.test(m)) return "Final Review";
      if (/mid/i.test(m)) return "Mid-Review";
      return "Week 1";
    };

    return {
      deliverables: parsed.deliverables.slice(0, 6).map((d, idx) => ({
        id: `del-ai-${idx + 1}`,
        title: d.title,
        metric: d.metric,
        milestone: normalizeMilestone(d.milestone),
        completed: false,
      })),
      questions: parsed.questions.slice(0, 5).map((q, idx) => ({
        id: `q-ai-${idx + 1}`,
        question: q.question,
        why_it_matters: q.why_it_matters,
        pinned: true,
      })),
      success_metrics: parsed.success_metrics.slice(0, 4),
      rubric_weights: primary?.evaluation_rubric_weights || {},
      ai_mode: "live_gemini",
    };
  } catch (err) {
    console.error("Gemini charter tailor error, falling back:", err);
    return buildLocalCharterTailor(company, role, projectBrief, records);
  }
}

function buildLocalSkillsPlan(
  company: string,
  role: string,
  missingSkills: string[],
  toolsAndFrameworks: string[]
): { plan: PrepDayPlan[]; ai_mode: "local_fallback" } {
  const skills = missingSkills.length > 0 ? missingSkills : ["Core Role Execution"];
  const tools = toolsAndFrameworks.length > 0 ? toolsAndFrameworks : skills;

  const plan: PrepDayPlan[] = Array.from({ length: 7 }, (_, i) => {
    const skill = skills[i % skills.length];
    const toolA = tools[i % tools.length];
    const toolB = tools[(i + 1) % tools.length];
    return {
      day: i + 1,
      focus_skill: skill,
      objective:
        i < 5
          ? `Build operational fluency in ${skill} using ${toolA} for ${company} (${role}).`
          : `Synthesize ${skill} and ${toolA} into a realistic Week-1 readiness simulation before Day 1.`,
      tools_and_frameworks: Array.from(new Set([toolA, toolB])),
      practice_deliverable: `Complete a 45-minute ${skill} drill with ${toolA} producing a 1-page verifiable artifact for ${company}.`,
    };
  });

  return { plan, ai_mode: "local_fallback" };
}

export async function generateSkillsPrepPlan(
  company: string,
  role: string,
  missingSkills: string[],
  toolsAndFrameworks: string[],
  records: SeniorOutcome[]
): Promise<{ plan: PrepDayPlan[]; ai_mode: "live_gemini" | "local_fallback" }> {
  const client = getClient();
  if (!client || missingSkills.length === 0) {
    return buildLocalSkillsPlan(company, role, missingSkills, toolsAndFrameworks);
  }

  try {
    const context = formatRecordsContext(records.slice(0, 4));
    const response = await generateWithModelFallback(client, {
      contents: `COMPANY: ${company}
ROLE: ${role}
UNCHECKED (MISSING) DAY-1 SKILLS: ${missingSkills.join(", ")}
FIRM TOOLS & FRAMEWORKS: ${toolsAndFrameworks.join(", ") || "Use role-relevant tools from records"}

VERIFIED SENIOR CONTEXT:
${context}`,
      config: {
        temperature: 0.2,
        systemInstruction: `You are a Day-1 MBA Technical & Execution Sprint Coach for InternVantage.
Generate a concrete 7-day pre-internship ramp-up plan targeting ONLY the listed UNCHECKED (MISSING) DAY-1 SKILLS while explicitly integrating the FIRM TOOLS & FRAMEWORKS (e.g., OBPPC, DMAIC, MRGR, Reg W, MEDDPICC, NRM, SQL, Jira, etc. present in the prompt/records).
Each day must specify exact tools/frameworks and a tangible practice deliverable grounded in the verified senior records.
NEVER include generic advice like "update LinkedIn", "buy formal clothes", or "get good sleep".`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            plan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.INTEGER },
                  focus_skill: { type: Type.STRING },
                  objective: { type: Type.STRING },
                  tools_and_frameworks: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  practice_deliverable: { type: Type.STRING },
                },
                required: [
                  "day",
                  "focus_skill",
                  "objective",
                  "tools_and_frameworks",
                  "practice_deliverable",
                ],
              },
            },
          },
          required: ["plan"],
        },
      },
    });

    const text = response.text;
    if (!text) {
      return buildLocalSkillsPlan(company, role, missingSkills, toolsAndFrameworks);
    }
    const parsed = JSON.parse(text) as { plan: PrepDayPlan[] };
    if (!Array.isArray(parsed.plan) || parsed.plan.length === 0) {
      return buildLocalSkillsPlan(company, role, missingSkills, toolsAndFrameworks);
    }
    return {
      plan: parsed.plan.slice(0, 7).map((d, i) => ({ ...d, day: i + 1 })),
      ai_mode: "live_gemini",
    };
  } catch (err) {
    console.error("Gemini skills plan error, falling back:", err);
    return buildLocalSkillsPlan(company, role, missingSkills, toolsAndFrameworks);
  }
}

function inferDomainLocally(text: string): DomainCluster {
  const lower = text.toLowerCase();
  if (/sql|prd|product|roadmap|figma|backlog|a\/b|funnel|pm\b|agentforce|jira|saas|tech sales/.test(lower)) {
    return "Systems";
  }
  if (/mece|consulting|slide|pyramid|client|business consultant|tech consultant|transformation/.test(lower)) {
    return "Strategy";
  }
  if (/dcf|valuation|lbo|qoe|balance sheet|wacc|finance|m&a|compliance|quant|wealth|reg w|risk/.test(lower)) {
    return "Finance";
  }
  if (/supply|logistics|otif|warehouse|inventory|kaizen|lean|plant|operations|dmaic|suzlon|tata steel/.test(lower)) {
    return "Operations";
  }
  if (/dealer|distributor|fmcg|retail|sales|brand|shelf|nielsen|territory|marketing|obppc|nrm|relationship|customer success/.test(lower)) {
    return "Marketing";
  }
  return "Systems";
}

function inferCompanyLocally(text: string): string {
  const known = [
    "Salesforce",
    "IBM",
    "Deloitte HashedIn",
    "Deloitte USI",
    "Deloitte",
    "Accenture",
    "PwC",
    "TCS",
    "KPMG",
    "Infosys",
    "EY India",
    "Goldman Sachs",
    "JP Morgan Chase",
    "Axis AMC",
    "Anand Rathi Finance",
    "D. E. Shaw",
    "Piramal Finance",
    "Tata Steel",
    "Suzlon Energy",
    "HDFC Bank",
    "PepsiCo",
    "ICICI Bank",
    "Standard Chartered Bank",
    "Optum",
    "Titan",
    "Coca-Cola",
    "Axis Bank",
  ];
  for (const c of known) {
    if (text.toLowerCase().includes(c.toLowerCase())) return c;
  }
  const match = text.match(/\bat\s+([A-Z][A-Za-z0-9&.\- ]{1,24})/);
  return match ? match[1].trim() : "Partner Firm";
}

function buildLocalIntakeParse(rawText: string): IntakeParseResponse {
  const { scrubbed, diffs } = scrubTextPII(rawText);
  const domain = inferDomainLocally(scrubbed);
  const company = inferCompanyLocally(scrubbed);
  const sentences = scrubbed
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const ppoOutcome: PPOOutcome = /ppi|waitlist/i.test(scrubbed)
    ? "PPI / Waitlisted"
    : /not convert|no ppo|rejected/i.test(scrubbed)
    ? "Not Converted"
    : "Converted";

  const roleMap: Record<DomainCluster, string> = {
    Systems: "Product Management Intern",
    Strategy: "Business Consultant",
    Finance: "Finance Intern",
    Operations: "Operations Intern",
    Marketing: "Marketing Intern",
  };

  return {
    parsed_fields: {
      company,
      role: roleMap[domain],
      domain_cluster: domain,
      program_track: `${domain} Summer Internship Track`,
      typical_duration_weeks: 8,
      ppo_outcome: ppoOutcome,
      project_context: scrubbed.slice(0, 240),
      ppo_criteria:
        sentences.length > 0
          ? sentences.slice(0, 2)
          : ["Demonstrate quantified business impact aligned to Mid-Review metrics"],
      unwritten_rules:
        sentences.length > 2
          ? [sentences[2]]
          : ["Share weekly async progress summaries with quantified milestones before 1:1s"],
      stage_pitfalls: {
        week_1_2: sentences[0] || "Waiting passively for structured onboarding instead of shadowing live reviews.",
        mid_review: sentences[1] || "Presenting descriptive status updates without root-cause metrics.",
        final_review: sentences[2] || "Omitting quantified ROI or handoff readiness in the final readout.",
      },
      required_skills: [`${domain} Core Modeling / Execution`, "Structured Executive Synthesis"],
      day1_tools_and_frameworks: ["SQL / Excel Modeling", "Structured Issue Framing"],
      week1_deliverables: [
        "Lock 1-page Problem Brief and baseline KPIs",
        "Conduct 3-4 stakeholder alignment interviews",
        "Agree on Mid-Review deliverable format with mentor",
      ],
      manager_1on1_questions: [
        "Which single deliverable carries the highest executive visibility before Mid-Review?",
        "What past intern proposals missed the return-offer bar, and why?",
        "Which cross-functional stakeholders should I align with in Week 1-2?",
        "What cadence and pre-read format do you prefer for weekly 1:1s?",
        "What does a handoff-ready final artifact look like in Week 8?",
      ],
      evaluation_rubric_weights: {
        "Problem Solving & Rigor": 35,
        "Execution & Delivery": 30,
        "Stakeholder Alignment": 20,
        "Communication Hygiene": 15,
      },
    },
    redacted_items: diffs,
    ai_mode: "local_fallback",
  };
}

export async function parseAndScrubIntake(rawText: string): Promise<IntakeParseResponse> {
  const client = getClient();
  if (!client) {
    return buildLocalIntakeParse(rawText);
  }

  try {
    const response = await generateWithModelFallback(client, {
      contents: `RAW SENIOR REFLECTION:
"""
${rawText}
"""`,
      config: {
        temperature: 0.1,
        systemInstruction: `You are the InternVantage AI Intake Structurer & PII Scrubber.
Given a senior MBA student's raw internship reflection:
1. Identify ALL personal names (the senior's name, manager names, mentor names, director names, colleagues), email addresses, phone numbers, and campus roll numbers. List every exact substring that contains PII in detected_pii_strings, AND replace them with [REDACTED] in all output fields.
2. Extract clean structured fields:
   - company (string)
   - role (string)
   - domain_cluster (STRICTLY one of: "Systems", "Strategy", "Finance", "Operations", "Marketing")
   - program_track (string, e.g. "Enterprise SaaS Product Pod")
   - typical_duration_weeks (integer, e.g. 8 or 12)
   - ppo_outcome (STRICTLY one of: "Converted", "PPI / Waitlisted", "Not Converted")
   - project_context (concise 1-2 sentence scrubbed summary)
   - ppo_criteria (non-empty array of 2-4 crisp bullet strings)
   - unwritten_rules (array of 1-3 crisp bullet strings)
   - stage_pitfalls ({ week_1_2, mid_review, final_review })
   - required_skills (array of 3-6 skill strings)
   - day1_tools_and_frameworks (array of 2-5 tool/framework strings)
   - week1_deliverables (array of 2-4 milestone strings)
   - manager_1on1_questions (array of 3-5 question strings)`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detected_pii_strings: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            company: { type: Type.STRING },
            role: { type: Type.STRING },
            domain_cluster: { type: Type.STRING },
            program_track: { type: Type.STRING },
            typical_duration_weeks: { type: Type.INTEGER },
            ppo_outcome: { type: Type.STRING },
            project_context: { type: Type.STRING },
            ppo_criteria: { type: Type.ARRAY, items: { type: Type.STRING } },
            unwritten_rules: { type: Type.ARRAY, items: { type: Type.STRING } },
            stage_pitfalls: {
              type: Type.OBJECT,
              properties: {
                week_1_2: { type: Type.STRING },
                mid_review: { type: Type.STRING },
                final_review: { type: Type.STRING },
              },
              required: ["week_1_2", "mid_review", "final_review"],
            },
            required_skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            day1_tools_and_frameworks: { type: Type.ARRAY, items: { type: Type.STRING } },
            week1_deliverables: { type: Type.ARRAY, items: { type: Type.STRING } },
            manager_1on1_questions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            "detected_pii_strings",
            "company",
            "role",
            "domain_cluster",
            "program_track",
            "typical_duration_weeks",
            "ppo_outcome",
            "project_context",
            "ppo_criteria",
            "unwritten_rules",
            "stage_pitfalls",
            "required_skills",
            "day1_tools_and_frameworks",
            "week1_deliverables",
            "manager_1on1_questions",
          ],
        },
      },
    });

    const text = response.text;
    if (!text) return buildLocalIntakeParse(rawText);

    const parsed = JSON.parse(text) as {
      detected_pii_strings: string[];
      company: string;
      role: string;
      domain_cluster: string;
      program_track: string;
      typical_duration_weeks: number;
      ppo_outcome: string;
      project_context: string;
      ppo_criteria: string[];
      unwritten_rules: string[];
      stage_pitfalls: { week_1_2: string; mid_review: string; final_review: string };
      required_skills: string[];
      day1_tools_and_frameworks: string[];
      week1_deliverables: string[];
      manager_1on1_questions: string[];
    };

    const extraPii = parsed.detected_pii_strings || [];
    const rawScrub = scrubTextPII(rawText, extraPii);

    const criteriaRes = scrubStringArray(parsed.ppo_criteria || [], extraPii);
    const rulesRes = scrubStringArray(parsed.unwritten_rules || [], extraPii);
    const w1 = scrubTextPII(parsed.stage_pitfalls?.week_1_2 || "", extraPii);
    const mid = scrubTextPII(parsed.stage_pitfalls?.mid_review || "", extraPii);
    const fin = scrubTextPII(parsed.stage_pitfalls?.final_review || "", extraPii);
    const ctxRes = scrubTextPII(parsed.project_context || "", extraPii);
    const skillsRes = scrubStringArray(parsed.required_skills || [], extraPii);
    const toolsRes = scrubStringArray(parsed.day1_tools_and_frameworks || [], extraPii);
    const delRes = scrubStringArray(parsed.week1_deliverables || [], extraPii);
    const qRes = scrubStringArray(parsed.manager_1on1_questions || [], extraPii);

    const allDiffs = [...rawScrub.diffs];
    const seen = new Set(allDiffs.map((d) => d.original));
    for (const d of [
      ...criteriaRes.diffs,
      ...rulesRes.diffs,
      ...w1.diffs,
      ...mid.diffs,
      ...fin.diffs,
      ...ctxRes.diffs,
      ...skillsRes.diffs,
      ...toolsRes.diffs,
      ...delRes.diffs,
      ...qRes.diffs,
    ]) {
      if (!seen.has(d.original)) {
        seen.add(d.original);
        allDiffs.push(d);
      }
    }

    const validDomain = DOMAIN_CLUSTERS.includes(parsed.domain_cluster as DomainCluster)
      ? (parsed.domain_cluster as DomainCluster)
      : inferDomainLocally(rawText);

    const validOutcome: PPOOutcome =
      parsed.ppo_outcome === "PPI / Waitlisted" || /waitlist|ppi/i.test(parsed.ppo_outcome)
        ? "PPI / Waitlisted"
        : parsed.ppo_outcome === "Not Converted"
        ? "Not Converted"
        : "Converted";

    return {
      parsed_fields: {
        company: parsed.company || inferCompanyLocally(rawText),
        role: parsed.role || "Summer Intern",
        domain_cluster: validDomain,
        program_track: parsed.program_track || `${validDomain} Summer Internship Track`,
        typical_duration_weeks:
          parsed.typical_duration_weeks && parsed.typical_duration_weeks >= 4
            ? parsed.typical_duration_weeks
            : 8,
        ppo_outcome: validOutcome,
        project_context: ctxRes.scrubbed || rawScrub.scrubbed.slice(0, 220),
        ppo_criteria:
          criteriaRes.scrubbed.length > 0
            ? criteriaRes.scrubbed
            : ["Deliver measurable business impact aligned to Mid-Review criteria"],
        unwritten_rules: rulesRes.scrubbed,
        stage_pitfalls: {
          week_1_2: w1.scrubbed,
          mid_review: mid.scrubbed,
          final_review: fin.scrubbed,
        },
        required_skills: skillsRes.scrubbed,
        day1_tools_and_frameworks: toolsRes.scrubbed,
        week1_deliverables: delRes.scrubbed,
        manager_1on1_questions: qRes.scrubbed,
        evaluation_rubric_weights: {
          "Problem Solving & Rigor": 35,
          "Execution & Delivery": 30,
          "Stakeholder Alignment": 20,
          "Communication Hygiene": 15,
        },
      },
      redacted_items: allDiffs,
      ai_mode: "live_gemini",
    };
  } catch (err) {
    console.error("Gemini intake parse error, falling back:", err);
    return buildLocalIntakeParse(rawText);
  }
}
