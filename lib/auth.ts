// Server-only: the single login for a shared link. Off when both settings are empty.
import { createHash } from "node:crypto";

const hash = (id: string, password: string) =>
  createHash("sha256").update(`${id}\n${password}`).digest("hex");

export const loginRequired = () => Boolean(process.env.APP_LOGIN_ID || process.env.APP_PASSWORD);

/** The cookie value a signed-in visitor holds, so the password itself is not stored. */
export const loginToken = () => hash(process.env.APP_LOGIN_ID ?? "", process.env.APP_PASSWORD ?? "");

export function isCorrectLogin(id: unknown, password: unknown) {
  if (typeof id !== "string" || typeof password !== "string" || !id || !password) return false;
  return hash(id, password) === loginToken();
}
