"use client";
// Sends messages and follows the running task.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Language } from "@/lib/i18n";
import type { Attachment, ErrorCode, Snapshot, TaskRequest } from "@/lib/types";

/** One user message and what came back for it. */
export interface Turn {
  request: TaskRequest;
  taskId?: string;
  reply?: Snapshot;
  error?: ErrorCode;
  original?: string; // the uploaded photo that results are compared with
}

// The unfinished turn is saved here, so a refresh follows it instead of starting again.
const PENDING = "pendingTurn";

const isFinished = (turn: Turn) => turn.reply !== undefined && turn.reply.state !== "working";

export function useChat() {
  const [turns, setTurns] = useState<Turn[]>([]);
  const source = useRef<EventSource | null>(null);
  const run = useRef(0); // goes up to ignore results from an older attempt

  const stop = useCallback(() => {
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

  const start = useCallback(
    async (turn: Turn) => {
      stop();
      const current = run.current;
      update(turn);

      let taskId = turn.taskId;
      if (!taskId) {
        // Sending the same key again returns the same task, so this is safe to repeat.
        const result: { id?: string; error?: ErrorCode } = await fetch("/api/responses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(turn.request),
        })
          .then((response) => response.json())
          .catch(() => ({ error: "connection" }));
        if (current !== run.current) return;
        if (!result.id) return update({ ...turn, error: result.error ?? "failed" });
        taskId = result.id;
        update({ ...turn, taskId });
      }

      const events = new EventSource(`/api/responses/${taskId}/stream`);
      source.current = events;
      let drops = 0;
      events.onmessage = (event) => {
        drops = 0;
        const reply: Snapshot = JSON.parse(event.data);
        update({ ...turn, taskId, reply });
        if (reply.state !== "working") events.close();
      };
      events.addEventListener("failure", (event) => {
        events.close();
        update({ ...turn, taskId, error: (event as MessageEvent<ErrorCode>).data });
      });
      // The browser reconnects by itself. Give up after a few tries in a row.
      events.onerror = () => {
        drops += 1;
        if (drops < 4) return;
        events.close();
        update({ ...turn, taskId, error: "connection" });
      };
    },
    [stop, update],
  );

  // After a refresh, pick up the unfinished task.
  useEffect(() => {
    const saved = localStorage.getItem(PENDING);
    if (saved) {
      const turn: Turn = JSON.parse(saved);
      setTurns([turn]);
      void start(turn);
    }
    return stop;
  }, [start, stop]);

  const last = turns.at(-1);
  // Also busy if we lost contact with a task that may still be running (and charging).
  const busy =
    last !== undefined &&
    !isFinished(last) &&
    (!last.error || (last.error === "connection" && last.taskId !== undefined));

  function send(text: string, language: Language, attachment?: Attachment) {
    // A reply that is waiting on a question cannot be continued yet, so start fresh.
    const conversationId = last?.reply?.state === "done" ? last.reply.conversationId : undefined;
    const request = { key: crypto.randomUUID(), language, text, conversationId, attachment };
    // A follow-up without a new photo still compares with the earlier one.
    const original =
      attachment?.kind === "image" ? attachment.url : conversationId ? last?.original : undefined;
    setTurns((all) => [...all, { request, original }]);
    void start({ request, original });
  }

  function retry() {
    if (!last) return;
    // A task that failed needs a new key. Otherwise reuse the key and task id.
    const failed = last.reply?.state === "failed" || last.error === "failed";
    void start(
      failed
        ? { request: { ...last.request, key: crypto.randomUUID() }, original: last.original }
        : { ...last, error: undefined },
    );
  }

  return { turns, busy, send, retry };
}
