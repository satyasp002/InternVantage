import { NextResponse } from "next/server";
import { z } from "zod";
import { registerStudentAccount } from "@/lib/store";

const registerSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z
    .string()
    .trim()
    .email("Enter a valid campus email")
    .refine((val) => val.toLowerCase().endsWith("@stu.xim.edu.in"), {
      message: "Student registration strictly requires an @stu.xim.edu.in email",
    }),
  roll_no: z
    .string()
    .trim()
    .min(3, "Roll number is required (e.g., UM25111)")
    .max(24),
  role: z.enum(["first_year", "senior"]),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse({
      ...body,
      roll_no: body?.roll_no ?? body?.roll_number,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid registration fields.",
        },
        { status: 400 }
      );
    }

    const result = await registerStudentAccount(parsed.data);
    if (result.error || !result.profile) {
      return NextResponse.json(
        { error: "REGISTRATION_FAILED", message: result.error },
        { status: result.statusCode || 400 }
      );
    }

    return NextResponse.json(
      {
        status: result.profile.status,
        message: "Registration submitted. Pending Admin Approval before you can sign in.",
        profile: result.profile,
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
