// Server-only: starts tasks and follows them, using fal or the practice agent.
import { AgentRequestError, type AgentInputContent, type AgentResponseView } from "@fal-ai/client";
import { getFalClient, SKILL_NAME } from "./fal";
import { createPracticeTask, streamPracticeTask } from "./practice";
import type { Attachment, ErrorCode, Snapshot, TaskRequest } from "./types";

export const isPracticeMode = () => process.env.PRACTICE_MODE === "true";

const LANGUAGE_NAMES = { en: "English", hi: "Hindi", kn: "Kannada", mr: "Marathi" };

export async function createTask(task: TaskRequest) {
  const { key, language, text, conversationId, attachment } = task;
  if (isPracticeMode()) return createPracticeTask(language);
  const response = await getFalClient().agent.responses.create(
    {
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: `Reply in ${LANGUAGE_NAMES[language]}.` },
            { type: "input_text", text },
            ...(attachment ? [toContent(attachment)] : []),
          ],
        },
      ],
      conversation: conversationId,
      fal: { skills: [SKILL_NAME], on_ambiguity: "ask" },
    },
    { idempotencyKey: key },
  );
  return response.id;
}

function toContent({ kind, url }: Attachment): AgentInputContent {
  return kind === "image"
    ? { type: "input_image", image_url: url }
    : { type: "input_file", file_url: url };
}

/** Follows an existing task. Watching never starts or re-runs anything. */
export async function* streamTask(id: string, signal: AbortSignal): AsyncGenerator<Snapshot> {
  if (id.startsWith("practice_")) {
    yield* streamPracticeTask(id, signal);
    return;
  }
  for await (const view of getFalClient().agent.responses.stream(id, { signal })) {
    yield toSnapshot(view);
  }
}

function toSnapshot(view: AgentResponseView): Snapshot {
  const images = view.artifacts
    .filter((artifact) => artifact.media_type === "image")
    .flatMap((artifact) => artifact.files?.find((f) => f.mime_type.startsWith("image/"))?.url ?? []);
  const text = view.output_text;

  let state: Snapshot["state"] = "working";
  if (view.status === "failed" || view.status === "cancelled") state = "failed";
  else if (view.status === "completed") state = "done";
  // "incomplete" can still hold usable results.
  else if (view.status === "incomplete") state = images.length || text ? "done" : "failed";
  else if (view.fal.phase === "waiting_for_input") state = "waiting";
  else if (view.fal.pending_submission) state = "failed";

  return {
    id: view.id,
    conversationId: view.fal.conversation_id,
    state,
    text,
    images,
    questions: view.pending_inputs.flatMap((request) =>
      request.kind === "clarification"
        ? request.questions.map((q) => `${q.text} (${q.options.map((o) => o.label).join(", ")})`)
        : [request.prompt],
    ),
  };
}

/** Turns any failure into a code the screen can translate. Details stay in the server log. */
export function toErrorCode(error: unknown): ErrorCode {
  console.error(error);
  if (error instanceof Error && error.message.startsWith("FAL_KEY")) return "missingKey";
  if (!(error instanceof Error)) return "failed";
  // Task errors and upload errors both carry the HTTP status.
  const { status, body } = error as { status?: number; body?: { detail?: unknown } };
  // Task errors say "locked" in the message, upload errors in the reply body.
  if (`${error.message} ${body?.detail}`.includes("locked")) return "account";
  if (status === 401 || status === 403) return "auth";
  if (status === 429) return "busy";
  if (error instanceof AgentRequestError && status === undefined) return "connection";
  return status !== undefined && status >= 500 ? "connection" : "failed";
}
