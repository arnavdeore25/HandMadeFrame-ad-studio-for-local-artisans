import type { Strings } from "@/lib/i18n";
import type { Chat } from "@/lib/history";

interface Props {
  t: Strings;
  language: string;
  chats: Chat[];
  busy: boolean; // a task is running, so switching chats is off
  onOpen: (id: string) => void;
  onBack: () => void;
}

export function HistoryPage({ t, language, chats, busy, onOpen, onBack }: Props) {
  return (
    <main className="page picker">
      <h1>{t.history}</h1>
      <button className="border-stone-300 bg-white" onClick={onBack}>
        {t.back}
      </button>
      {busy && <p className="text-stone-600">{t.finishFirst}</p>}
      {chats.length === 0 && <p className="text-stone-600">{t.noChats}</p>}
      {[...chats]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map((chat) => (
          <button
            key={chat.id}
            className="choice history-item border-stone-300 bg-white disabled:text-stone-400"
            disabled={busy}
            onClick={() => onOpen(chat.id)}
          >
            <span>{chat.turns[0]?.request.text}</span>
            <small className="text-stone-500">
              {new Date(chat.updatedAt).toLocaleString(language, { dateStyle: "medium", timeStyle: "short" })}
            </small>
          </button>
        ))}
    </main>
  );
}
