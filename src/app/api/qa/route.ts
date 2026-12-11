import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import { getBenchmarkIntelligence } from "@/lib/store";
import { generateGroundedQA } from "@/lib/gemini";

const qaSchema = z.object({
  query: z.string().trim().min(2, "Please enter a question for verified seniors").max(600),
  company: z.string().optional(),
  role: z.string().optional(),
  domain_cluster: z.string().optional(),
});

export async function POST(req: Request) {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = qaSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid query." },
        { status: 400 }
      );
    }

    const { query, company, role, domain_cluster } = parsed.data;
    const intel = await getBenchmarkIntelligence({ company, role, domain_cluster });

    // Grounded RAG strictly passes ONLY the retrieved matching records (with 2-tier cold-start fallback if firm_n < 3)
    const recordsToGround = intel.blended_records;
    const qaResult = await generateGroundedQA(query, recordsToGround, {
      firm_n: intel.firm_n,
      cluster_n: intel.cluster_n,
      cold_start_fallback: intel.cold_start_fallback,
    });

    return NextResponse.json({
      ...qaResult,
      retrieved_records: recordsToGround.slice(0, 8),
    });
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
