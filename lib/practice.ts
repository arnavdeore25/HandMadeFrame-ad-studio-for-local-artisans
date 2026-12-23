// A fake agent for trying the screens without credit. On only when PRACTICE_MODE=true.
// The task id holds the start time and language, so it survives a page refresh.
import { isLanguage, STRINGS, type Language } from "./i18n";
import type { Snapshot } from "./types";

const DURATION_MS = 4000;

export function createPracticeTask(language: Language) {
  return `practice_${Date.now()}_${language}`;
}

export async function* streamPracticeTask(id: string, signal: AbortSignal): AsyncGenerator<Snapshot> {
  const [, startedAt, language] = id.split("_");
  const reply = STRINGS[isLanguage(language) ? language : "en"].practiceReply.split(" ");

  while (!signal.aborted) {
    const progress = Math.min(1, (Date.now() - Number(startedAt)) / DURATION_MS);
    const done = progress >= 1;
    yield {
      id,
      conversationId: "practice",
      state: done ? "done" : "working",
      text: reply.slice(0, Math.ceil(reply.length * progress)).join(" "),
      questions: [],
      images: done ? ["/practice.svg"] : [],
    };
    if (done) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}
