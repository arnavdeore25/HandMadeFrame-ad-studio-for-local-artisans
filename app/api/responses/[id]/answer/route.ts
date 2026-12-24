import { answerTask, toErrorCode } from "@/lib/agent";
import type { AnswerRequest } from "@/lib/types";

const ID = /^[\w-]{1,100}$/;
const isShortText = (value: unknown, max: number) => typeof value === "string" && value.length <= max;

function isAnswer(value: unknown) {
  const answer = (value ?? {}) as Record<string, unknown>;
  if (answer.kind === "approval") return answer.decision === "approve" || answer.decision === "reject";
  const list = answer.answers;
  return (
    answer.kind === "answers" &&
    Array.isArray(list) &&
    list.length >= 1 &&
    list.length <= 20 &&
    list.every(
      (item) =>
        isShortText(item?.question_id, 200) &&
        Array.isArray(item.selected_option_ids) &&
        item.selected_option_ids.length <= 20 &&
        item.selected_option_ids.every((option: unknown) => isShortText(option, 200)) &&
        (item.text === undefined || isShortText(item.text, 2000)),
    )
  );
}

/** Passes the user's answer to the waiting task. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as AnswerRequest | null;
  if (!ID.test(id) || !body || !ID.test(body.key) || !isShortText(body.inputRequestId, 200) || !isAnswer(body.answer)) {
    return Response.json({ error: "badRequest" }, { status: 400 });
  }
  try {
    await answerTask(id, body);
    return Response.json({});
  } catch (error) {
    return Response.json({ error: toErrorCode(error) }, { status: 502 });
  }
}
