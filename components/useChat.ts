"use client";
// Sends messages and answers, and follows the running task.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Language } from "@/lib/i18n";
import type { AnswerRequest, Attachment, ErrorCode, Snapshot, TaskRequest } from "@/lib/types";

/** One user message and what came back for it. */
export interface Turn {
  request: TaskRequest;
  taskId?: string;
  answer?: AnswerRequest; // the latest answer given to the agent
  answered?: boolean; // true once the server has accepted it
  reply?: Snapshot;
  error?: ErrorCode;
  original?: string; // the uploaded photo that results are compared with
}

// The unfinished turn is saved here, so a refresh follows it instead of starting again.
const PENDING = "pendingTurn";

const isFinished = (turn: Turn) => ["done", "failed", "stopped"].includes(turn.reply?.state ?? "");

async function post(url: string, body?: unknown): Promise<{ id?: string; error?: ErrorCode }> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    });
    return await response.json();
  } catch {
    return { error: "connection" };
  }
}

export function useChat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const source = useRef<EventSource | null>(null);
  const run = useRef(0); // goes up to ignore results from an older attempt

  const close = useCallback(() => {
    run.current += 1;
    source.current?.close();
  }, []);

  /** Shows the newest state of the latest turn and saves or forgets it. */
  const update = useCallback((turn: Turn) => {
    setTurns((all) => [...all.slice(0, -1), turn]);
    if (isFinished(turn)) localStorage.removeItem(PENDING);
    else {
      try {
        localStorage.setItem(PENDING, JSON.stringify({ ...turn, error: undefined }));
      } catch {
        // Storage is full (only large practice files). The task still runs.
      }
    }
  }, []);

  /** Carries a turn forward from wherever it is: start, send the answer, then watch. */
  const follow = useCallback(
    async (turn: Turn) => {
      close();
      const current = run.current;
      update(turn);

      let next = turn;
      if (!next.taskId) {
        // Sending the same key again returns the same task, so this is safe to repeat.
        const result = await post("/api/responses", next.request);
        if (current !== run.current) return;
        if (!result.id) return update({ ...next, error: result.error ?? "failed" });
        next = { ...next, taskId: result.id };
        update(next);
      }

      if (next.answer && !next.answered) {
        const result = await post(`/api/responses/${next.taskId}/answer`, next.answer);
        if (current !== run.current) return;
        if (result.error) return update({ ...next, error: result.error });
        next = { ...next, answered: true };
        update(next);
      }

      const events = new EventSource(`/api/responses/${next.taskId}/stream`);
      source.current = events;
      let drops = 0;
      events.onmessage = (event) => {
        drops = 0;
        const reply: Snapshot = JSON.parse(event.data);
        update({ ...next, reply });
        if (reply.state !== "working") events.close();
      };
      events.addEventListener("failure", (event) => {
        events.close();
        update({ ...next, error: (event as MessageEvent<ErrorCode>).data });
      });
      // The browser reconnects by itself. Give up after a few tries in a row.
      events.onerror = () => {
        drops += 1;
        if (drops < 4) return;
        events.close();
        update({ ...next, error: "connection" });
      };
    },
    [close, update],
  );

  // After a refresh, pick up the unfinished task.
  useEffect(() => {
    const saved = localStorage.getItem(PENDING);
    if (saved) {
      const turn: Turn = JSON.parse(saved);
      setTurns([turn]);
      void follow(turn);
    }
    return close;
  }, [follow, close]);

  const last = turns.at(-1);
  // Also busy if we lost contact with a task that may still be running (and charging).
  const busy =
    last !== undefined &&
    !isFinished(last) &&
    (!last.error || (last.error === "connection" && last.taskId !== undefined));

  function send(text: string, language: Language, attachment?: Attachment, from?: string) {
    // `from` continues the conversation that holds an earlier result.
    const conversationId =
      from ?? (last?.reply?.state === "done" ? last.reply.conversationId : undefined);
    const request = { key: crypto.randomUUID(), language, text, conversationId, attachment };
    // Without a newly uploaded photo, keep comparing with the earlier one.
    const uploaded = attachment?.kind === "image" && !attachment.artifactId;
    const original = uploaded ? attachment.url : conversationId ? last?.original : undefined;
    setTurns((all) => [...all, { request, original }]);
    void follow({ request, original });
  }

  function answer(inputRequestId: string, value: AnswerRequest["answer"]) {
    if (!last) return;
    void follow({
      ...last,
      reply: last.reply && { ...last.reply, state: "working", input: undefined },
      answer: { key: crypto.randomUUID(), inputRequestId, answer: value },
      answered: false,
      error: undefined,
    });
  }

  async function stop() {
    if (!last?.taskId) return;
    const result = await post(`/api/responses/${last.taskId}/cancel`);
    if (result.error) return update({ ...last, error: result.error });
    // Watch until fal confirms it has stopped.
    void follow({ ...last, answered: true, error: undefined });
  }

  function retry() {
    if (!last) return;
    // Only a task that truly failed, or never started, gets a new key.
    const startAgain = last.reply?.state === "failed" || (last.error === "failed" && !last.taskId);
    if (startAgain) {
      const request = { ...last.request, key: crypto.randomUUID() };
      return void follow({ request, original: last.original });
    }
    // Otherwise carry on. A stuck answer is sent again exactly as before.
    const answered = last.reply?.state === "stuck" ? false : last.answered;
    void follow({ ...last, answered, error: undefined });
  }

  return { turns, busy, send, answer, stop, retry };
}
