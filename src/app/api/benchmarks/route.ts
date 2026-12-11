import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/api-auth";
import { getBenchmarkIntelligence, listPublicOutcomes } from "@/lib/store";

export async function GET(req: Request) {
  const auth = await requireApprovedUser();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const includeHidden = searchParams.get("include_hidden") === "true";

  if (includeHidden) {
    if (auth.user.role !== "admin") {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "Admin access required." },
        { status: 403 }
      );
    }
    const allOutcomes = await listPublicOutcomes({ includeHidden: true });
    return NextResponse.json({ outcomes: allOutcomes });
  }

  const company = searchParams.get("company") || undefined;
  const role = searchParams.get("role") || undefined;
  const domain_cluster = searchParams.get("domain_cluster") || undefined;

  const data = await getBenchmarkIntelligence({ company, role, domain_cluster });
  return NextResponse.json(data);
}
