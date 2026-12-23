// Server-only: starts tasks and follows them, using fal or the practice agent.
import { AgentRequestError, type AgentResponseView } from "@fal-ai/client";
import { getFalClient, SKILL_NAME } from "./fal";
import { createPracticeTask, streamPracticeTask } from "./practice";
import type { ErrorCode, Snapshot, TaskRequest } from "./types";

export const isPracticeMode = () => process.env.PRACTICE_MODE === "true";

const LANGUAGE_NAMES = { en: "English", hi: "Hindi", kn: "Kannada", mr: "Marathi" };

export async function createTask({ key, language, text, conversationId }: TaskRequest) {
  if (isPracticeMode()) return createPracticeTask(language);
  const response = await getFalClient().agent.responses.create(
    {
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: `Reply in ${LANGUAGE_NAMES[language]}.` },
            { type: "input_text", text },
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
  if (!(error instanceof AgentRequestError)) return "failed";
  if (error.message.includes("locked")) return "account";
  if (error.status === 401 || error.status === 403) return "auth";
  if (error.status === 429) return "busy";
  if (error.status === undefined || error.status >= 500) return "connection";
  return "failed";
}
