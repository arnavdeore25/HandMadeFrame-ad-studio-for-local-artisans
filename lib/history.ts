// Past chats, kept in this browser only (no database, no login).
import type { Turn } from "@/components/useChat";

export interface Chat {
  id: string;
  updatedAt: number;
  turns: Turn[];
}

const KEY = "chats";
const CURRENT = "currentChat";
const MAX_CHATS = 30;

export function loadHistory(): { chats: Chat[]; currentId: string | null } {
  try {
    const chats: Chat[] = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return { chats, currentId: localStorage.getItem(CURRENT) };
  } catch {
    return { chats: [], currentId: null }; // unreadable data: start clean
  }
}

/** Saves the newest chats first. If the browser is full, older chats are dropped. */
export function saveHistory(chats: Chat[], currentId: string | null) {
  if (currentId) localStorage.setItem(CURRENT, currentId);
  else localStorage.removeItem(CURRENT);

  const newest = [...chats].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CHATS);
  while (newest.length) {
    try {
      return localStorage.setItem(KEY, JSON.stringify(newest));
    } catch {
      newest.pop();
    }
  }
}
