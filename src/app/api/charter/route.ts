import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import {
  getBenchmarkIntelligence,
  getUserCharter,
  saveUserCharter,
} from "@/lib/store";
import type { CharterData } from "@/types";

const saveCharterSchema = z.object({
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  project_brief: z.string().default(""),
  pre_brief_mode: z.boolean().default(true),
  deliverables: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      metric: z.string(),
      milestone: z.enum(["Week 1", "Mid-Review", "Final Review"]),
      completed: z.boolean(),
    })
  ),
  questions: z.array(
    z.object({
      id: z.string(),
      question: z.string(),
      why_it_matters: z.string(),
      pinned: z.boolean(),
    })
  ),
  success_metrics: z.array(z.string()),
  rubric_weights: z.record(z.number()).optional(),
});

export async function GET(req: Request) {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const company = searchParams.get("company") || "IBM";
  const role = searchParams.get("role") || "Product Management Intern - Software";

  const intel = await getBenchmarkIntelligence({ company, role });
  const records = intel.blended_records;
  const primary = records[0];

  const existing = await getUserCharter(auth.user.id, company, role);
  if (existing) {
    return NextResponse.json({
      charter: {
        ...existing,
        rubric_weights: existing.rubric_weights || primary?.evaluation_rubric_weights || {},
      },
    });
  }

  // Merge unique week1_deliverables and manager_1on1_questions from matched records
  const mergedDeliverables = Array.from(
    new Set(records.flatMap((r) => r.week1_deliverables || []))
  );
  const mergedQuestions = Array.from(
    new Set(records.flatMap((r) => r.manager_1on1_questions || []))
  );

  const deliverableItems = (
    mergedDeliverables.length > 0
      ? mergedDeliverables.slice(0, 5)
      : [
          `Publish a 1-page Problem Brief defining baseline KPIs for ${company}`,
          `Complete 3-4 stakeholder alignment interviews for ${role}`,
          "Lock Mid-Review prototype/model scope and acceptance criteria",
          "Prepare Final Review quantified impact handoff",
        ]
  ).map((d, idx) => ({
    id: `del-init-${idx + 1}`,
    title: d,
    metric:
      primary?.ppo_criteria[idx % (primary?.ppo_criteria.length || 1)] ||
      "Measurable KPI impact endorsed by mentor",
    milestone: (idx < 2 ? "Week 1" : idx === 2 ? "Mid-Review" : "Final Review") as
      | "Week 1"
      | "Mid-Review"
      | "Final Review",
    completed: false,
  }));

  const questionItems = (
    mergedQuestions.length >= 5
      ? mergedQuestions.slice(0, 5)
      : [
          ...mergedQuestions,
          `Which 2 deliverables on this ${role} track carry the highest Mid-Review visibility at ${company}?`,
          "What separated past Converted interns from PPI/Waitlisted interns during Weeks 1–2?",
          "Which cross-functional stakeholders should I align with before Mid-Review?",
          "What format and cadence do you prefer for weekly 1:1 check-ins?",
          "What does a handoff-ready final artifact look like for the receiving team?",
        ].slice(0, 5)
  ).map((q, idx) => ({
    id: `q-init-${idx + 1}`,
    question: q,
    why_it_matters: `Grounded in ${primary?.company || company} [${primary?.source_tag || "S"}] evaluation rubric & stage pitfalls.`,
    pinned: true,
  }));

  const defaultCharter: CharterData = {
    company,
    role,
    project_brief: "",
    pre_brief_mode: true,
    deliverables: deliverableItems,
    questions: questionItems,
    success_metrics: primary?.ppo_criteria.slice(0, 3) || [
      "Quantified deliverable impact aligned to team KPIs",
      "Proactive stakeholder pre-alignment before Mid-Review",
    ],
    rubric_weights: primary?.evaluation_rubric_weights || {},
    updated_at: new Date().toISOString(),
  };

  return NextResponse.json({ charter: defaultCharter });
}

export async function POST(req: Request) {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = saveCharterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid charter payload." },
        { status: 400 }
      );
    }

    const saved = await saveUserCharter(auth.user.id, {
      ...parsed.data,
      updated_at: new Date().toISOString(),
    });
    return NextResponse.json({ charter: saved });
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
