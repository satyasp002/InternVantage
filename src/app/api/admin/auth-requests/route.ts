import { NextResponse } from "next/server";
import { requireApprovedUser } from "@/lib/api-auth";
import { listStudentAuthRequests } from "@/lib/store";
import type { ApprovalStatus } from "@/types";

export async function GET(req: Request) {
  const auth = await requireApprovedUser(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status") as ApprovalStatus | "all" | null;

  const allRequests = await listStudentAuthRequests("all");
  const filtered =
    statusParam && statusParam !== "all"
      ? allRequests.filter((r) => r.status === statusParam)
      : allRequests;

  const counts = {
    all: allRequests.length,
    pending: allRequests.filter((r) => r.status === "pending").length,
    approved: allRequests.filter((r) => r.status === "approved").length,
    rejected: allRequests.filter((r) => r.status === "rejected").length,
  };

  return NextResponse.json({ requests: filtered, counts });
}
