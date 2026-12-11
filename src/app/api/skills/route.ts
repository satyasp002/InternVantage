import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import { getBenchmarkIntelligence } from "@/lib/store";

const skillsQueryFallbackDefaults = {
  company: "IBM",
  role: "Product Management Intern - Software",
};

const patchSkillsSchema = z.object({
  company: z.string().trim().min(1),
  role: z.string().trim().min(1),
  checked_skills: z.array(z.string()),
});

export async function GET(req: Request) {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const company = searchParams.get("company") || skillsQueryFallbackDefaults.company;
  const role = searchParams.get("role") || skillsQueryFallbackDefaults.role;

  const intel = await getBenchmarkIntelligence({ company, role });
  const records = intel.blended_records;

  // Deduplicate required_skills and day1_tools_and_frameworks across matched + fallback records
  const skillMap = new Map<string, { name: string; source_tags: string[]; is_firm_specific: boolean }>();
  const toolMap = new Map<string, { name: string; source_tags: string[]; is_firm_specific: boolean }>();

  for (const rec of records) {
    const isFirm = rec.company.toLowerCase() === company.toLowerCase();
    for (const sk of rec.required_skills || []) {
      const clean = sk.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      const existing = skillMap.get(key);
      if (!existing) {
        skillMap.set(key, {
          name: clean,
          source_tags: [rec.source_tag],
          is_firm_specific: isFirm,
        });
      } else {
        if (!existing.source_tags.includes(rec.source_tag)) {
          existing.source_tags.push(rec.source_tag);
        }
        if (isFirm) existing.is_firm_specific = true;
      }
    }

    for (const tl of rec.day1_tools_and_frameworks || []) {
      const clean = tl.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      const existing = toolMap.get(key);
      if (!existing) {
        toolMap.set(key, {
          name: clean,
          source_tags: [rec.source_tag],
          is_firm_specific: isFirm,
        });
      } else {
        if (!existing.source_tags.includes(rec.source_tag)) {
          existing.source_tags.push(rec.source_tag);
        }
        if (isFirm) existing.is_firm_specific = true;
      }
    }
  }

  const { getUserSkillProgress } = await import("@/lib/store");
  const progress = await getUserSkillProgress(auth.user.id, company, role);

  return NextResponse.json({
    company,
    role,
    skills: Array.from(skillMap.values()),
    tools_and_frameworks: Array.from(toolMap.values()),
    checked_skills: progress?.checked_skills ?? [],
    prep_plan: progress?.prep_plan ?? null,
    firm_n: intel.firm_n,
    cluster_n: intel.cluster_n,
    cold_start_fallback: intel.cold_start_fallback,
  });
}

export async function PATCH(req: Request) {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = patchSkillsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid payload." },
        { status: 400 }
      );
    }

    const { saveUserSkillProgress } = await import("@/lib/store");
    const saved = await saveUserSkillProgress(
      auth.user.id,
      parsed.data.company,
      parsed.data.role,
      { checked_skills: parsed.data.checked_skills }
    );

    return NextResponse.json({ progress: saved });
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
