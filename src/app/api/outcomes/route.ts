import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import { createAnonymizedOutcome, listPublicOutcomes } from "@/lib/store";

const outcomeSchema = z.object({
  company: z.string().trim().min(2, "Company name is required").max(80),
  role: z.string().trim().min(2, "Role title is required").max(100),
  domain_cluster: z.enum([
    "Systems",
    "Strategy",
    "Finance",
    "Operations",
    "Marketing",
  ]),
  program_track: z.string().trim().max(120).optional(),
  typical_duration_weeks: z.number().int().min(4).max(24).optional(),
  ppo_outcome: z.enum(["Converted", "PPI / Waitlisted", "Not Converted"]),
  project_context: z.string().trim().max(1500).optional(),
  ppo_criteria: z
    .array(z.string().trim().min(1))
    .min(1, "PPO evaluation criteria cannot be blank (Guardrail Rule)."),
  unwritten_rules: z.array(z.string().trim()).default([]),
  stage_pitfalls: z.object({
    week_1_2: z.string().trim().default(""),
    mid_review: z.string().trim().default(""),
    final_review: z.string().trim().default(""),
  }),
  required_skills: z.array(z.string().trim().min(1)).default([]),
  day1_tools_and_frameworks: z.array(z.string().trim().min(1)).default([]),
  week1_deliverables: z.array(z.string().trim().min(1)).default([]),
  manager_1on1_questions: z.array(z.string().trim().min(1)).default([]),
  evaluation_rubric_weights: z.record(z.number()).optional(),
});

export async function GET() {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  const outcomes = await listPublicOutcomes();
  return NextResponse.json({ outcomes });
}

export async function POST(req: Request) {
  const auth = await requireApprovedUser(["senior", "admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();

    const rawCriteria = body?.ppo_criteria ?? body?.evaluation_criteria;
    const normalizedCriteria: string[] = Array.isArray(rawCriteria)
      ? rawCriteria.map((s) => String(s).trim()).filter(Boolean)
      : typeof rawCriteria === "string"
      ? rawCriteria
          .split(/\n+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (normalizedCriteria.length === 0) {
      return NextResponse.json(
        {
          error: "BLANK_CRITERIA_REFUSED",
          message: "Submission refused: PPO evaluation criteria cannot be blank.",
        },
        { status: 400 }
      );
    }

    // Normalize required_skills (accept string[] or {name}[])
    const rawSkills = Array.isArray(body?.required_skills) ? body.required_skills : [];
    const normalizedSkills: string[] = rawSkills
      .map((s: unknown) =>
        typeof s === "string" ? s.trim() : String((s as { name?: string })?.name || "").trim()
      )
      .filter(Boolean);

    // Normalize stage_pitfalls (accept week_1_2 or week_1)
    const rawPitfalls = body?.stage_pitfalls || {};
    const normalizedPitfalls = {
      week_1_2: String(rawPitfalls.week_1_2 ?? rawPitfalls.week_1 ?? "").trim(),
      mid_review: String(rawPitfalls.mid_review ?? "").trim(),
      final_review: String(rawPitfalls.final_review ?? "").trim(),
    };

    const parsed = outcomeSchema.safeParse({
      ...body,
      ppo_criteria: normalizedCriteria,
      required_skills: normalizedSkills,
      stage_pitfalls: normalizedPitfalls,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid outcome submission.",
        },
        { status: 400 }
      );
    }

    const created = await createAnonymizedOutcome(parsed.data);

    return NextResponse.json(
      {
        outcome: created,
        message: "Published anonymously as [P] Verified Primary Senior Record.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
