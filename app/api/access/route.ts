import { cookies } from "next/headers";
import { isRateLimited } from "@/lib/rateLimit";

/** Checks the shared access code and remembers it in a cookie. */
export async function POST(request: Request) {
  // Limited so the code cannot be guessed by trying many.
  if (isRateLimited(request, "access", 10)) return Response.json({ error: "busy" }, { status: 429 });
  const { code } = ((await request.json().catch(() => null)) ?? {}) as { code?: unknown };
  if (!process.env.APP_ACCESS_CODE || code !== process.env.APP_ACCESS_CODE) {
    return Response.json({ error: "wrongCode" }, { status: 401 });
  }
  (await cookies()).set("access", process.env.APP_ACCESS_CODE, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
  return Response.json({});
}
