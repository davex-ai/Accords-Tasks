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

  // Only redirect signed-out visitors to /login. Never redirect away from the
  // auth pages based on the cookie alone: the cookie may be stale (for example
  // after the session was removed from the database), which would loop between
  // /login and /lists. The auth pages check the real session themselves.
  if (!sessionCookie && !isAuthPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/lists/:path*", "/focus", "/login", "/signup"],
};
