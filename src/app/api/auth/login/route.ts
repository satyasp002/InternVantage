import { NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";
import { authenticateAccount, getDefaultRouteForRole } from "@/lib/store";

const loginSchema = z.object({
  mode: z.enum(["user", "admin"]),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid credentials payload.",
        },
        { status: 400 }
      );
    }

    const { mode, email, password } = parsed.data;
    const authResult = await authenticateAccount({ mode, email, password });

    if (!authResult.user) {
      const status =
        authResult.errorCode === "PENDING_APPROVAL" || authResult.errorCode === "REJECTED"
          ? 403
          : authResult.errorCode === "INVALID_DOMAIN"
          ? 400
          : 401;

      return NextResponse.json(
        {
          error: authResult.errorCode || "AUTH_FAILED",
          message: authResult.error || "Sign in failed.",
        },
        { status }
      );
    }

    const token = await signSessionToken(authResult.user);
    const redirectTo = getDefaultRouteForRole(authResult.user.role);

    const response = NextResponse.json({
      user: authResult.user,
      redirect_to: redirectTo,
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
