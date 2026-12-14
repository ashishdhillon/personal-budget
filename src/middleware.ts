import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { isAuthRoute } from "@/lib/auth/public-paths";
import { sessionCookieName } from "@/lib/auth/shared-sign-in-scope";
import { verifySessionCookie } from "@/lib/auth/verify-session-cookie";
import { AUTHENTICATED_HOME_PATH } from "@/lib/auth-constants";

function isExcludedPath(pathname: string): boolean {
  return (
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/api" ||
    pathname.startsWith("/api/")
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isExcludedPath(pathname)) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(
    sessionCookieName(request.headers.get("host")),
  )?.value;
  const isAuthenticated = await verifySessionCookie(
    sessionCookie,
    process.env["NEXT_PUBLIC_FIREBASE_PROJECT_ID"],
  );

  if (isAuthRoute(pathname)) {
    if (isAuthenticated) {
      return NextResponse.redirect(
        new URL(AUTHENTICATED_HOME_PATH, request.url),
      );
    }
    return NextResponse.next();
  }

  if (pathname === "/") {
    if (isAuthenticated) {
      return NextResponse.redirect(
        new URL(AUTHENTICATED_HOME_PATH, request.url),
      );
    }
    return NextResponse.next();
  }

  if (!isAuthenticated) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set(
      "next",
      request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|api(?:/|$)).*)"],
};
