import { useState, type FormEvent } from "react";
import type { Strings } from "@/lib/i18n";

/** Shown on a shared link until the visitor signs in. */
export function LoginGate({ t, onLanguage }: { t: Strings; onLanguage: () => void }) {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<"loginWrong" | "busy" | "connection">();

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id.trim(), password }),
      });
      if (response.ok) return window.location.reload();
      setProblem(response.status === 429 ? "busy" : "loginWrong");
    } catch {
      setProblem("connection");
    }
  }

  return (
    <main className="page picker">
      <h1>{t.appName}</h1>
      <button
        type="button"
        className="border-stone-300 bg-white"
        aria-label={`${t.languageLabel}: ${t.languageName}`}
        onClick={onLanguage}
      >
        {t.languageName}
      </button>
      <p>{t.loginPrompt}</p>
      <form className="picker" onSubmit={submit}>
        <label htmlFor="login-id">{t.loginId}</label>
        <input
          id="login-id"
          className="border-stone-300 bg-white"
          autoComplete="username"
          autoCapitalize="none"
          value={id}
          onChange={(event) => setId(event.target.value)}
        />
        <label htmlFor="password">{t.password}</label>
        <input
          id="password"
          type="password"
          className="border-stone-300 bg-white"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <button className="bg-amber-700 text-white border-amber-700">{t.signIn}</button>
      </form>
      {problem && (
        <p className="text-red-700" role="alert">
          {problem === "loginWrong" ? t.loginWrong : t.errors[problem]}
        </p>
      )}
    </main>
  );
}
