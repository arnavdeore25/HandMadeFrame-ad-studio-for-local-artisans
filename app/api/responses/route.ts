import { createTask, isPracticeMode, toErrorCode } from "@/lib/agent";
import { isLanguage } from "@/lib/i18n";
import { isRateLimited } from "@/lib/rateLimit";
import type { Attachment, TaskRequest } from "@/lib/types";

const ID = /^[\w-]{1,100}$/;

function parseAttachment(value: unknown): Attachment | null {
  const { kind, url, artifactId } = (value ?? {}) as Record<string, unknown>;
  if ((kind !== "image" && kind !== "video") || typeof url !== "string") return null;
  if (artifactId !== undefined && (typeof artifactId !== "string" || artifactId.length > 200)) return null;
  // Practice files are local. Everything else must be a secure web address.
  const local = url.startsWith("data:") || url.startsWith("/practice.");
  const allowed = local ? isPracticeMode() : url.startsWith("https://");
  return allowed ? { kind, url, artifactId } : null;
}

function parse(body: unknown): TaskRequest | null {
  const { key, language, text, conversationId, attachment } = (body ?? {}) as Record<string, unknown>;
  if (typeof key !== "string" || !ID.test(key) || !isLanguage(language)) return null;
  if (typeof text !== "string" || !text.trim() || text.length > 2000) return null;
  if (conversationId !== undefined && (typeof conversationId !== "string" || !ID.test(conversationId))) {
    return null;
  }
  if (attachment === undefined) return { key, language, text, conversationId };
  const parsed = parseAttachment(attachment);
  return parsed && { key, language, text, conversationId, attachment: parsed };
}

/** Starts a task and returns its id straight away, so the browser can save it. */
export async function POST(request: Request) {
  if (isRateLimited(request, "create", 10)) return Response.json({ error: "busy" }, { status: 429 });
  const task = parse(await request.json().catch(() => null));
  if (!task) return Response.json({ error: "badRequest" }, { status: 400 });
  try {
    return Response.json({ id: await createTask(task) });
  } catch (error) {
    return Response.json({ error: toErrorCode(error) }, { status: 502 });
  }
}
