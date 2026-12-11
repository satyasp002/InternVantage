import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import { setOutcomeVisibility } from "@/lib/store";

const moderationSchema = z.object({
  is_pii_verified: z.boolean(),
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
    const parsed = moderationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: "is_pii_verified boolean is required." },
        { status: 400 }
      );
    }

    const updated = await setOutcomeVisibility(id, parsed.data.is_pii_verified);
    if (!updated) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "Outcome record not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ outcome: updated });
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
