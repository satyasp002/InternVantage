import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import {
  getBenchmarkIntelligence,
  getUserSkillProgress,
  saveUserSkillProgress,
} from "@/lib/store";
import { generateSkillsPrepPlan } from "@/lib/gemini";

const planSchema = z.object({
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  missing_skills: z.array(z.string().trim().min(1)).min(1, "At least one unchecked skill is required."),
  tools_and_frameworks: z.array(z.string().trim()).optional(),
});

export async function POST(req: Request) {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = planSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid payload." },
        { status: 400 }
      );
    }

    const { company, role, missing_skills, tools_and_frameworks } = parsed.data;
    const intel = await getBenchmarkIntelligence({ company, role });

    const resolvedTools =
      tools_and_frameworks && tools_and_frameworks.length > 0
        ? tools_and_frameworks
        : Array.from(
            new Set(intel.blended_records.flatMap((r) => r.day1_tools_and_frameworks || []))
          );

    const result = await generateSkillsPrepPlan(
      company,
      role,
      missing_skills,
      resolvedTools,
      intel.blended_records
    );

    const existing = await getUserSkillProgress(auth.user.id, company, role);
    await saveUserSkillProgress(auth.user.id, company, role, {
      checked_skills: existing?.checked_skills ?? [],
      prep_plan: result.plan,
    });

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
