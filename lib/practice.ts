// A fake agent for trying the screens without credit. On only when PRACTICE_MODE=true.
// A photo leads to a question, "Make it a video" leads to an approval, text alone gives a picture.
import type { AgentAnswer, AgentInputRequest } from "@fal-ai/client";
import { isLanguage, STRINGS, type Language } from "./i18n";
import type { Snapshot, TaskRequest } from "./types";

const DURATION_MS = 4000;
type Flow = "picture" | "ask" | "video";
interface State {
  answer?: AgentAnswer;
  answeredAt?: number;
  stopped?: boolean;
}

// Kept in memory, which is enough for one local practice server.
const store = globalThis as { practiceTasks?: Map<string, State> };
const tasks = (store.practiceTasks ??= new Map<string, State>());

const stateOf = (id: string) => tasks.get(id) ?? {};

export function createTask({ language, attachment }: TaskRequest) {
  const flow: Flow = attachment?.artifactId ? "video" : attachment ? "ask" : "picture";
  // The id holds the start time, language and flow, so it survives a page refresh.
  return `practice_${Date.now()}_${language}_${flow}`;
}

export function answerTask(id: string, answer: AgentAnswer) {
  tasks.set(id, { ...stateOf(id), answer, answeredAt: Date.now() });
}

export function cancelTask(id: string) {
  tasks.set(id, { ...stateOf(id), stopped: true });
}

function question(language: Language, flow: Flow): AgentInputRequest {
  const t = STRINGS[language];
  const base = { id: "practice_input", type: "fal.input_request", status: "pending" } as const;
  if (flow === "video") {
    return {
      ...base,
      kind: "approval",
      prompt: t.practiceApproval,
      target: { item_id: "practice_video", revision: 1 },
      accepted_answers: ["approve", "reject"],
    };
  }
  return {
    ...base,
    kind: "clarification",
    prompt: t.practiceQuestion,
    questions: [
      {
        id: "where",
        text: t.practiceQuestion,
        multiple: false,
        allow_text: true,
        options: t.practiceOptions.map((label, index) => ({ id: String(index), label })),
      },
    ],
  };
}

export async function* streamTask(id: string, signal: AbortSignal): AsyncGenerator<Snapshot> {
  const [, createdAt, code, flow] = id.split("_") as [string, string, string, Flow];
  const language = isLanguage(code) ? code : "en";
  const t = STRINGS[language];
  const base = { id, conversationId: "practice", text: "", results: [] };

  while (!signal.aborted) {
    const { answer, answeredAt, stopped } = stateOf(id);
    if (stopped) {
      yield { ...base, state: "stopped" };
      return;
    }
    if (flow !== "picture" && !answer) {
      yield { ...base, state: "waiting", input: question(language, flow) };
      return;
    }
    if (answer?.kind === "approval" && answer.decision === "reject") {
      yield { ...base, state: "done", text: t.practiceNoVideo };
      return;
    }

    const progress = Math.min(1, (Date.now() - (answeredAt ?? Number(createdAt))) / DURATION_MS);
    const done = progress >= 1;
    const reply = (flow === "video" ? t.practiceVideoReply : t.practiceReply).split(" ");
    yield {
      ...base,
      state: done ? "done" : "working",
      text: reply.slice(0, Math.ceil(reply.length * progress)).join(" "),
      progress: { done: Math.floor(progress * 4), total: 4 },
      results: !done
        ? []
        : flow === "video"
          ? [{ id: "practice_video", kind: "video", url: "/practice.webm" }]
          : [{ id: "practice_image", kind: "image", url: "/practice.svg" }],
    };
    if (done) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}
