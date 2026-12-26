"use client";
import { useEffect, useRef, useState } from "react";
import { isLanguage, STRINGS, type Language } from "@/lib/i18n";
import { AddFile } from "./AddFile";
import { Composer } from "./Composer";
import { HistoryPage } from "./HistoryPage";
import { LanguagePicker } from "./LanguagePicker";
import { LoginGate } from "./LoginGate";
import { Message } from "./Message";
import { useAttachment } from "./useAttachment";
import { useChat } from "./useChat";

export function Chat({ practice, locked }: { practice: boolean; locked: boolean }) {
  // undefined: not read yet. null: nothing chosen.
  const [language, setLanguage] = useState<Language | null>();
  const [text, setText] = useState("");
  const [picking, setPicking] = useState(false); // language page reopened
  const { chats, currentId, turns, busy, send, answer, stop, retry, openChat } = useChat();
  const files = useAttachment();
  const [browsing, setBrowsing] = useState(false); // history page open

  const end = useRef<HTMLDivElement>(null);

  // Keep the newest message in view while it arrives.
  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "end" });
  }, [turns, picking, browsing]);

  useEffect(() => {
    const saved = localStorage.getItem("language");
    setLanguage(isLanguage(saved) ? saved : null);
  }, []);

  useEffect(() => {
    if (language) document.documentElement.lang = language;
  }, [language]);

  function chooseLanguage(next: Language) {
    localStorage.setItem("language", next);
    setLanguage(next);
    setPicking(false);
  }

  if (language === undefined) {
    // Shown for a moment while the saved language is read.
    return (
      <main className="page picker" aria-busy="true">
        <h1>{STRINGS.en.appName}</h1>
        <progress />
      </main>
    );
  }
  if (language === null || picking) return <LanguagePicker onPick={chooseLanguage} />;
  const t = STRINGS[language];
  if (locked) return <LoginGate t={t} onLanguage={() => setPicking(true)} />;

  /** Switching chats also drops the half-written message. */
  function open(id: string | null) {
    openChat(id);
    setText("");
    files.clear();
    setBrowsing(false);
  }

  if (browsing) {
    return (
      <HistoryPage
        t={t}
        language={language}
        chats={chats}
        busy={busy}
        onOpen={open}
        onBack={() => setBrowsing(false)}
      />
    );
  }

  function submit() {
    if (busy || files.uploading || !text.trim() || !language) return;
    send(text.trim(), language, files.attachment);
    setText("");
    files.clear();
  }

  return (
    <main className="page chat">
      <header className="top">
        <h1>{t.appName}</h1>
        <nav className="actions">
          <button
            className="border-stone-300 bg-white disabled:text-stone-400"
            disabled={busy || !currentId}
            onClick={() => open(null)}
          >
            {t.newChat}
          </button>
          <button className="border-stone-300 bg-white" onClick={() => setBrowsing(true)}>
            {t.history}
          </button>
          <button
            className="border-stone-300 bg-white"
            aria-label={`${t.languageLabel}: ${t.languageName}`}
            onClick={() => setPicking(true)}
          >
            {t.languageName}
          </button>
        </nav>
      </header>

      {practice && <p className="banner bg-sky-100 text-sky-900">{t.practiceBanner}</p>}

      <section className="thread" aria-live="polite">
        {turns.length === 0 && (
          <div className="empty">
            <h2>{t.greeting}</h2>
            <p className="text-stone-600">{t.greetingSub}</p>
            <AddFile
              label={t.addPhoto}
              className="bg-amber-700 text-white border-amber-700"
              onFile={files.addFile}
            />
            <p className="text-stone-500">{t.linkHint}</p>
            {t.examples.map((example) => (
              <button
                key={example}
                className="choice border-stone-300 bg-white"
                onClick={() => setText(example)}
              >
                {example}
              </button>
            ))}
          </div>
        )}
        {turns.map((turn, index) => (
          <Message
            key={turn.request.key}
            turn={turn}
            t={t}
            busy={busy}
            latest={index === turns.length - 1 ? { answer, stop, retry } : undefined}
            onVideo={(result) =>
              send(
                t.videoRequest,
                language,
                { kind: "image", url: result.url, artifactId: result.id },
                turn.reply?.conversationId,
              )
            }
          />
        ))}
      </section>

      <Composer
        t={t}
        text={text}
        setText={setText}
        files={files}
        busy={busy}
        waiting={turns.at(-1)?.reply?.state === "waiting"}
        onSubmit={submit}
      />
      <div ref={end} />
    </main>
  );
}
