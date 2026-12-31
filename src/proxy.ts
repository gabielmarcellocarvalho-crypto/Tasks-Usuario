import { NextResponse, type NextRequest } from "next/server";
import { readSessionToken, SESSION_COOKIE } from "@/lib/session";

// /api/v1 is the Hermes API: every route there checks its own bearer token.
function isPublic(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname === "/icon" ||
    pathname === "/apple-icon" ||
    pathname.startsWith("/api/v1/")
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (isPublic(pathname)) return NextResponse.next();
  if (readSessionToken(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image).*)"],
};
