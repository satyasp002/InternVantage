import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

const STUDENT_AND_ADMIN_ROUTES = ["/explorer", "/charter", "/skills"];
const SENIOR_AND_ADMIN_ROUTES = ["/contribute"];
const ADMIN_ONLY_ROUTES = ["/admin"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static assets & API routes (API routes enforce their own strict RBAC)
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  // Root path: route based on auth state
  if (pathname === "/") {
    if (!session || session.status !== "approved") {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    const dest = session.role === "admin" ? "/admin" : "/explorer";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  // /login: redirect approved users to their landing route
  if (pathname === "/login") {
    if (session && session.status === "approved") {
      const dest = session.role === "admin" ? "/admin" : "/explorer";
      return NextResponse.redirect(new URL(dest, request.url));
    }
    return NextResponse.next();
  }

  // Protected page routes
  const isProtected =
    matchesPrefix(pathname, STUDENT_AND_ADMIN_ROUTES) ||
    matchesPrefix(pathname, SENIOR_AND_ADMIN_ROUTES) ||
    matchesPrefix(pathname, ADMIN_ONLY_ROUTES);

  if (!isProtected) {
    return NextResponse.next();
  }

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (session.status !== "approved") {
    const url = new URL("/login", request.url);
    url.searchParams.set("status", session.status);
    return NextResponse.redirect(url);
  }

  if (matchesPrefix(pathname, ADMIN_ONLY_ROUTES) && session.role !== "admin") {
    return NextResponse.redirect(new URL("/explorer", request.url));
  }

  if (
    matchesPrefix(pathname, SENIOR_AND_ADMIN_ROUTES) &&
    session.role !== "senior" &&
    session.role !== "admin"
  ) {
    return NextResponse.redirect(new URL("/explorer", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
