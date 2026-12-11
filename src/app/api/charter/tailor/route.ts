import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import { getBenchmarkIntelligence } from "@/lib/store";
import { tailorCharterWithAI } from "@/lib/gemini";

const tailorSchema = z.object({
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  project_brief: z.string().trim().max(2000).default(""),
});

export async function POST(req: Request) {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = tailorSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid request." },
        { status: 400 }
      );
    }

    const { company, role, project_brief } = parsed.data;
    const intel = await getBenchmarkIntelligence({ company, role });
    const result = await tailorCharterWithAI(
      company,
      role,
      project_brief,
      intel.blended_records
    );

    return NextResponse.json({
      ...result,
      grounding_count: intel.total_n,
      cold_start_fallback: intel.cold_start_fallback,
    });
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
