// Shapes shared by the browser and the server.
import type { Language } from "./i18n";

export interface Attachment {
  kind: "image" | "video";
  url: string;
}

/** What the browser sends to start a task. It is saved so a retry sends the same thing. */
export interface TaskRequest {
  key: string; // repeat-safe (idempotency) key: the same key never starts a second task
  language: Language;
  text: string;
  conversationId?: string;
  attachment?: Attachment;
}

/** The part of an agent response the screen needs. Each one replaces the last. */
export interface Snapshot {
  id: string;
  conversationId: string;
  state: "working" | "done" | "waiting" | "failed";
  text: string;
  questions: string[];
  images: string[];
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
  | "uploadFailed";
