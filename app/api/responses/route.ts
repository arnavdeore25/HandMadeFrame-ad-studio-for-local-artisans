import { createTask, toErrorCode } from "@/lib/agent";
import { isLanguage } from "@/lib/i18n";
import type { TaskRequest } from "@/lib/types";

const ID = /^[\w-]{1,100}$/;

function parse(body: unknown): TaskRequest | null {
  const { key, language, text, conversationId } = (body ?? {}) as Record<string, unknown>;
  if (typeof key !== "string" || !ID.test(key) || !isLanguage(language)) return null;
  if (typeof text !== "string" || !text.trim() || text.length > 2000) return null;
  if (conversationId !== undefined && (typeof conversationId !== "string" || !ID.test(conversationId))) {
    return null;
  }
  return { key, language, text, conversationId };
}

/** Starts a task and returns its id straight away, so the browser can save it. */
export async function POST(request: Request) {
  const task = parse(await request.json().catch(() => null));
  if (!task) return Response.json({ error: "badRequest" }, { status: 400 });
  try {
    return Response.json({ id: await createTask(task) });
  } catch (error) {
    return Response.json({ error: toErrorCode(error) }, { status: 502 });
  }
}
