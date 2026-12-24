import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Convenience redirect only. Real session and ownership checks happen in the
 * app layout, pages, data layer and server actions.
 */
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const pathname = request.nextUrl.pathname;
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  if (!sessionCookie && !isAuthPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (sessionCookie && isAuthPage) {
    return NextResponse.redirect(new URL("/lists", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/lists/:path*", "/focus", "/login", "/signup"],
};
