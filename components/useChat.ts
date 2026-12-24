"use client";
// Keeps the chats, sends messages and answers, and follows the running task.
import { useCallback, useEffect, useRef, useState } from "react";
import { loadHistory, saveHistory, type Chat } from "@/lib/history";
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

const isFinished = (turn: Turn) => ["done", "failed", "stopped"].includes(turn.reply?.state ?? "");

async function post(url: string, body?: unknown): Promise<{ id?: string; error?: ErrorCode }> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
      signal: AbortSignal.timeout(60_000),
    });
    return await response.json();
  } catch {
    return { error: "connection" }; // includes a timeout: safe to retry with the same key
  }
}

export function useChat() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [currentId, setCurrentId] = useState<string | null>(null); // null: a new, empty chat
  const [loaded, setLoaded] = useState(false);
  const source = useRef<EventSource | null>(null);
  const run = useRef(0); // goes up to ignore results from an older attempt

  const close = useCallback(() => {
    run.current += 1;
    source.current?.close();
  }, []);

  /** Puts the newest state of a chat's latest turn in place. */
  const update = useCallback((chatId: string, turn: Turn) => {
    setChats((all) =>
      all.map((chat) =>
        chat.id === chatId
          ? { ...chat, updatedAt: Date.now(), turns: [...chat.turns.slice(0, -1), turn] }
          : chat,
      ),
    );
  }, []);

  /** Carries a turn forward from wherever it is: start, send the answer, then watch. */
  const follow = useCallback(
    async (chatId: string, turn: Turn) => {
      close();
      const current = run.current;
      update(chatId, turn);

      let next = turn;
      if (!next.taskId) {
        // Sending the same key again returns the same task, so this is safe to repeat.
        const result = await post("/api/responses", next.request);
        if (current !== run.current) return;
        if (!result.id) return update(chatId, { ...next, error: result.error ?? "failed" });
        next = { ...next, taskId: result.id };
        update(chatId, next);
      }

      if (next.answer && !next.answered) {
        const result = await post(`/api/responses/${next.taskId}/answer`, next.answer);
        if (current !== run.current) return;
        if (result.error) return update(chatId, { ...next, error: result.error });
        next = { ...next, answered: true };
        update(chatId, next);
      }

      const events = new EventSource(`/api/responses/${next.taskId}/stream`);
      source.current = events;
      let drops = 0;
      events.onmessage = (event) => {
        drops = 0;
        const reply: Snapshot = JSON.parse(event.data);
        update(chatId, { ...next, reply });
        if (reply.state !== "working") events.close();
      };
      events.addEventListener("failure", (event) => {
        events.close();
        update(chatId, { ...next, error: (event as MessageEvent<ErrorCode>).data });
      });
      // The browser reconnects by itself. Give up after a few tries in a row.
      events.onerror = () => {
        drops += 1;
        if (drops < 4) return;
        events.close();
        update(chatId, { ...next, error: "connection" });
      };
    },
    [close, update],
  );

  /** Follows a chat's last task again if it had not finished. */
  const resume = useCallback(
    (chat: Chat | undefined) => {
      const turn = chat?.turns.at(-1);
      if (!chat || !turn || isFinished(turn)) return;
      // A message that was clearly refused waits for the user to press retry.
      if (turn.error && turn.error !== "connection") return;
      void follow(chat.id, { ...turn, error: undefined });
    },
    [follow],
  );

  useEffect(() => {
    const saved = loadHistory();
    setChats(saved.chats);
    setCurrentId(saved.currentId);
    setLoaded(true);
    resume(saved.chats.find((chat) => chat.id === saved.currentId));
    return close;
  }, [resume, close]);

  useEffect(() => {
    if (loaded) saveHistory(chats, currentId);
  }, [chats, currentId, loaded]);

  const chat = chats.find((c) => c.id === currentId);
  const turns = chat?.turns ?? [];
  const last = turns.at(-1);
  // Also busy if we lost contact with a task that may still be running (and charging).
  const busy =
    last !== undefined &&
    !isFinished(last) &&
    (!last.error || (last.error === "connection" && last.taskId !== undefined));

  function send(text: string, language: Language, attachment?: Attachment, from?: string) {
    // Continue from the last finished reply. `from` picks the one holding an earlier result.
    const previous = [...turns].reverse().find((t) => t.reply?.state === "done");
    const conversationId = from ?? previous?.reply?.conversationId;
    const request = { key: crypto.randomUUID(), language, text, conversationId, attachment };
    // Without a newly uploaded photo, keep comparing with the earlier one.
    const uploaded = attachment?.kind === "image" && !attachment.artifactId;
    const turn: Turn = { request, original: uploaded ? attachment.url : previous?.original };

    const id = chat?.id ?? crypto.randomUUID();
    setChats((all) =>
      chat
        ? all.map((c) => (c.id === id ? { ...c, turns: [...c.turns, turn] } : c))
        : [...all, { id, updatedAt: Date.now(), turns: [turn] }],
    );
    setCurrentId(id);
    void follow(id, turn);
  }

  function answer(inputRequestId: string, value: AnswerRequest["answer"]) {
    if (!chat || !last) return;
    void follow(chat.id, {
      ...last,
      reply: last.reply && { ...last.reply, state: "working", input: undefined },
      answer: { key: crypto.randomUUID(), inputRequestId, answer: value },
      answered: false,
      error: undefined,
    });
  }

  async function stop() {
    if (!chat || !last?.taskId) return;
    const result = await post(`/api/responses/${last.taskId}/cancel`);
    if (result.error) return update(chat.id, { ...last, error: result.error });
    // Watch until fal confirms it has stopped.
    void follow(chat.id, { ...last, answered: true, error: undefined });
  }

  function retry() {
    if (!chat || !last) return;
    // Only a task that truly failed, or never started, gets a new key.
    const startAgain = last.reply?.state === "failed" || (last.error === "failed" && !last.taskId);
    if (startAgain) {
      const request = { ...last.request, key: crypto.randomUUID() };
      return void follow(chat.id, { request, original: last.original });
    }
    // Otherwise carry on. A stuck answer is sent again exactly as before.
    const answered = last.reply?.state === "stuck" ? false : last.answered;
    void follow(chat.id, { ...last, answered, error: undefined });
  }

  /** Opens a past chat, or a new one with null. Off while a task is running. */
  function openChat(id: string | null) {
    if (busy) return;
    close();
    setCurrentId(id);
    resume(chats.find((c) => c.id === id));
  }

  return { chats, currentId, turns, busy, send, answer, stop, retry, openChat };
}
