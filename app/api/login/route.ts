import { cookies } from "next/headers";
import { isCorrectLogin, loginToken } from "@/lib/auth";
import { isRateLimited } from "@/lib/rateLimit";

/** Checks the login ID and password and remembers the visitor in a cookie. */
export async function POST(request: Request) {
  // Limited so the password cannot be guessed by trying many.
  if (isRateLimited(request, "login", 10)) return Response.json({ error: "busy" }, { status: 429 });
  const { id, password } = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (!isCorrectLogin(id, password)) return Response.json({ error: "wrongLogin" }, { status: 401 });
  (await cookies()).set("login", loginToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
  return Response.json({});
}
