import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import { updateStudentApprovalStatus } from "@/lib/store";

const patchSchema = z.object({
  action: z.enum(["approve", "reject"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApprovedUser(["admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "Action must be 'approve' or 'reject'." },
        { status: 400 }
      );
    }

    const updated = await updateStudentApprovalStatus(id, parsed.data.action);
    if (!updated) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "Student registration request not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ request: updated });
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
