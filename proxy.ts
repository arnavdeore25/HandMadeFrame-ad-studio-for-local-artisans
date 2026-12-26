// Runs before every API route. If a login is set, visitors must sign in first.
import { NextResponse, type NextRequest } from "next/server";
import { loginRequired, loginToken } from "@/lib/auth";

export function proxy(request: NextRequest) {
  if (!loginRequired() || request.cookies.get("login")?.value === loginToken()) {
    return NextResponse.next();
  }
  return NextResponse.json({ error: "login" }, { status: 401 });
}

// Everything under /api except the route that signs in.
export const config = { matcher: "/api/((?!login).*)" };
