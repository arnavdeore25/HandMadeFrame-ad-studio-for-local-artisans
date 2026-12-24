// Runs before every API route. If APP_ACCESS_CODE is set, visitors must enter it first.
import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const code = process.env.APP_ACCESS_CODE;
  if (!code || request.cookies.get("access")?.value === code) return NextResponse.next();
  return NextResponse.json({ error: "accessCode" }, { status: 401 });
}

// Everything under /api except the route that checks the code.
export const config = { matcher: "/api/((?!access).*)" };
