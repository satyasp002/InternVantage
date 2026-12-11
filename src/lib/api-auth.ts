import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import type { SessionUser, UserRole } from "@/types";

export async function getSessionFromCookies(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireApprovedUser(allowedRoles?: UserRole[]): Promise<
  | { user: SessionUser; errorResponse?: never }
  | { user?: never; errorResponse: NextResponse }
> {
  const user = await getSessionFromCookies();
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: "UNAUTHORIZED", message: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (user.status !== "approved") {
    return {
      errorResponse: NextResponse.json(
        {
          error: user.status === "pending" ? "PENDING_APPROVAL" : "ACCESS_DECLINED",
          message:
            user.status === "pending"
              ? "Your account is pending Admin approval."
              : "Your access request was declined.",
        },
        { status: 403 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      errorResponse: NextResponse.json(
        {
          error: "FORBIDDEN",
          message: "You do not have permission to access this resource.",
        },
        { status: 403 }
      ),
    };
  }

  return { user };
}
