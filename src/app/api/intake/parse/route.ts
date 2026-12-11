import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApprovedUser } from "@/lib/api-auth";
import { parseAndScrubIntake } from "@/lib/gemini";

const parseSchema = z.object({
  raw_text: z.string().trim().min(15, "Paste at least 2-3 sentences about your internship experience.").max(4000),
});

export async function POST(req: Request) {
  const auth = await requireApprovedUser(["senior", "admin"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const parsed = parseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message || "Invalid reflection input." },
        { status: 400 }
      );
    }

    const result = await parseAndScrubIntake(parsed.data.raw_text);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
