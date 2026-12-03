import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { canAccessPath } from "@/lib/rbac";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export default async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/login" || pathname === "/403" || pathname.startsWith("/api/auth") || pathname.startsWith("/_next") || pathname.includes(".")) return NextResponse.next();
  const user = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname)}`, request.url));
  if (!canAccessPath(user.role, pathname)) return NextResponse.redirect(new URL("/403", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/((?!api/health).*)"] };
