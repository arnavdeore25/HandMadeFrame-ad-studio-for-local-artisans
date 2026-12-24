// Shapes shared by the browser and the server.
import type { AgentAnswer, AgentInputRequest } from "@fal-ai/client"; // types only
import type { Language } from "./i18n";

export interface Attachment {
  kind: "image" | "video";
  url: string;
  artifactId?: string; // set when it is an earlier result, so fal reuses it
}

/** What the browser sends to start a task. It is saved so a retry sends the same thing. */
export interface TaskRequest {
  key: string; // repeat-safe (idempotency) key: the same key never starts a second task
  language: Language;
  text: string;
  conversationId?: string;
  attachment?: Attachment;
}

/** An answer to a question or approval, saved so a retry sends exactly the same one. */
export interface AnswerRequest {
  key: string;
  inputRequestId: string;
  answer: AgentAnswer;
}

export interface Result {
  id: string;
  kind: "image" | "video";
  url: string;
}

/** The part of an agent response the screen needs. Each one replaces the last. */
export interface Snapshot {
  id: string;
  conversationId: string;
  // "stuck": an answer was saved but the task did not carry on.
  state: "working" | "waiting" | "done" | "failed" | "stopped" | "stuck";
  text: string;
  results: Result[];
  input?: AgentInputRequest; // what the agent is waiting for
  progress?: { done: number; total: number };
}

export type ErrorCode =
  | "missingKey"
  | "account"
  | "auth"
  | "busy"
  | "failed"
  | "connection"
  | "badRequest"
  | "fileType"
  | "fileTooBig"
  | "link"
  | "uploadFailed"
  | "accessCode";
