"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { isLanguage, LANGUAGES, STRINGS, type Language } from "@/lib/i18n";
import { LanguagePicker } from "./LanguagePicker";
import { Message } from "./Message";
import { useChat } from "./useChat";

export function Chat({ practice }: { practice: boolean }) {
  // undefined: not read yet. null: nothing chosen.
  const [language, setLanguage] = useState<Language | null>();
  const [text, setText] = useState("");
  const { turns, busy, send, retry } = useChat();

  const end = useRef<HTMLDivElement>(null);

  // Keep the newest message in view while it arrives.
  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "end" });
  }, [turns]);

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
  }

  if (language === undefined) return null;
  if (language === null) return <LanguagePicker onPick={chooseLanguage} />;
  const t = STRINGS[language];

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !text.trim() || !language) return;
    send(text.trim(), language);
    setText("");
  }

  return (
    <main className="page chat">
      <header className="top">
        <h1>{t.appName}</h1>
        <select
          className="border-stone-300 bg-white"
          aria-label={t.languageLabel}
          value={language}
          onChange={(event) => chooseLanguage(event.target.value as Language)}
        >
          {LANGUAGES.map((code) => (
            <option key={code} value={code}>
              {STRINGS[code].languageName}
            </option>
          ))}
        </select>
      </header>

      {practice && <p className="banner bg-sky-100 text-sky-900">{t.practiceBanner}</p>}

      <section className="thread" aria-live="polite">
        {turns.length === 0 && (
          <div className="empty">
            <h2>{t.greeting}</h2>
            <p className="text-stone-600">{t.greetingSub}</p>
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
            key={index}
            turn={turn}
            t={t}
            onRetry={index === turns.length - 1 ? retry : undefined}
          />
        ))}
      </section>

      <form className="composer bg-amber-50" onSubmit={submit}>
        <input
          className="border-stone-300 bg-white"
          value={text}
          maxLength={2000}
          placeholder={t.inputPlaceholder}
          aria-label={t.inputPlaceholder}
          onChange={(event) => setText(event.target.value)}
        />
        <button
          className="send bg-amber-700 text-white disabled:bg-stone-300"
          disabled={busy || !text.trim()}
        >
          {t.send}
        </button>
      </form>
      <div ref={end} />
    </main>
  );
}
