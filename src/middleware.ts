import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Pemeriksaan ringan: hanya cek ada/tidaknya cookie sesi, tanpa query DB.
 * Cek role dan izin yang sebenarnya dilakukan di server (layout, Server Action,
 * route handler) lewat requireRole / requirePermission di src/server/auth/session.ts.
 */
export function middleware(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/penghuni/:path*"],
};
