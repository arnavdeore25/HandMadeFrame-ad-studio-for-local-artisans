// Server-only: starts tasks and follows them, using fal or the practice agent.
import { AgentRequestError, type AgentInputContent, type AgentResponseView } from "@fal-ai/client";
import { getFalClient, SKILL_NAME } from "./fal";
import * as practice from "./practice";
import type { AnswerRequest, Attachment, ErrorCode, Result, Snapshot, TaskRequest } from "./types";

export const isPracticeMode = () => process.env.PRACTICE_MODE === "true";

const LANGUAGE_NAMES = { en: "English", hi: "Hindi", kn: "Kannada", mr: "Marathi" };
const isPracticeTask = (id: string) => id.startsWith("practice_");

export async function createTask(task: TaskRequest) {
  const { key, language, text, conversationId, attachment } = task;
  if (isPracticeMode()) return practice.createTask(task);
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
      fal: {
        skills: [SKILL_NAME],
        on_ambiguity: "ask",
        // Credit is limited: new pictures use the cheapest allowed model. fal has no
        // setting for the editing model, so that rule is in agent-instructions.md.
        generation_settings_overrides: {
          groups: { "text-to-image": { model: "fal-ai/flux/schnell" } },
        },
      },
    },
    { idempotencyKey: key, timeoutMs: 45_000 },
  );
  return response.id;
}

export async function answerTask(id: string, { key, inputRequestId, answer }: AnswerRequest) {
  if (isPracticeTask(id)) return practice.answerTask(id, answer);
  await getFalClient().agent.responses.answer(
    id,
    { input_request_id: inputRequestId, answer },
    { idempotencyKey: key, timeoutMs: 45_000 },
  );
}

/** Asks fal to stop. Work already done may still be charged. */
export async function cancelTask(id: string) {
  if (isPracticeTask(id)) return practice.cancelTask(id);
  await getFalClient().agent.responses.cancel(id);
}

function toContent({ kind, url, artifactId }: Attachment): AgentInputContent {
  if (artifactId) return { type: "fal.input_artifact", artifact_id: artifactId };
  return kind === "image"
    ? { type: "input_image", image_url: url }
    : { type: "input_file", file_url: url };
}

/** Follows an existing task. Watching never starts or re-runs anything. */
export async function* streamTask(id: string, signal: AbortSignal): AsyncGenerator<Snapshot> {
  if (isPracticeTask(id)) {
    yield* practice.streamTask(id, signal);
    return;
  }
  for await (const view of getFalClient().agent.responses.stream(id, { signal })) {
    yield toSnapshot(view);
  }
}

function toSnapshot(view: AgentResponseView): Snapshot {
  const results = view.artifacts.flatMap((artifact): Result[] => {
    const kind = artifact.media_type;
    if (kind !== "image" && kind !== "video") return [];
    const file = artifact.files?.find((f) => f.mime_type.startsWith(`${kind}/`));
    return file ? [{ id: artifact.id, kind, url: file.url }] : [];
  });
  const text = view.output_text;

  let state: Snapshot["state"] = "working";
  if (view.status === "failed") state = "failed";
  else if (view.status === "cancelled") state = "stopped";
  else if (view.status === "completed") state = "done";
  // "incomplete" can still hold usable results.
  else if (view.status === "incomplete") state = results.length || text ? "done" : "failed";
  else if (view.fal.pending_submission) state = "stuck";
  else if (view.fal.phase === "waiting_for_input") state = "waiting";

  return {
    id: view.id,
    conversationId: view.fal.conversation_id,
    state,
    text,
    results,
    input: state === "waiting" ? view.pending_inputs[0] : undefined,
    progress: toProgress(view),
  };
}

/** Uses the step's own count if there is one, otherwise counts finished steps. */
function toProgress(view: AgentResponseView): Snapshot["progress"] {
  const steps = view.output.filter((item) => item.type === "fal.operation");
  const current = steps.find((step) => step.status === "in_progress")?.progress;
  if (current?.total) return { done: current.completed, total: current.total };
  if (steps.length < 2) return undefined;
  return { done: steps.filter((s) => s.status === "completed").length, total: steps.length };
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
