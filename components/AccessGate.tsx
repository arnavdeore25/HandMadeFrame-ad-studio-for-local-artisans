import { useState, type FormEvent } from "react";
import type { Strings } from "@/lib/i18n";

/** Shown on a shared link until the access code is entered. */
export function AccessGate({ t }: { t: Strings }) {
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState<"accessWrong" | "busy" | "connection">();

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const response = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      if (response.ok) return window.location.reload();
      setProblem(response.status === 429 ? "busy" : "accessWrong");
    } catch {
      setProblem("connection");
    }
  }

  return (
    <main className="page picker">
      <h1>{t.appName}</h1>
      <form className="picker" onSubmit={submit}>
        <label htmlFor="code">{t.accessPrompt}</label>
        <input
          id="code"
          type="password"
          className="border-stone-300 bg-white"
          value={code}
          onChange={(event) => setCode(event.target.value)}
        />
        <button className="bg-amber-700 text-white border-amber-700">{t.accessEnter}</button>
      </form>
      {problem && (
        <p className="text-red-700" role="alert">
          {problem === "accessWrong" ? t.accessWrong : t.errors[problem]}
        </p>
      )}
    </main>
  );
}
