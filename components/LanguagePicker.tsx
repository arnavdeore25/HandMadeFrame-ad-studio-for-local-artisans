import { LANGUAGES, STRINGS, type Language } from "@/lib/i18n";

/** First screen: each language is shown in its own script. */
export function LanguagePicker({ onPick }: { onPick: (language: Language) => void }) {
  return (
    <main className="page picker">
      <h1>{STRINGS.en.appName}</h1>
      {LANGUAGES.map((language) => (
        <button
          key={language}
          lang={language}
          className="choice border-stone-300 bg-white"
          onClick={() => onPick(language)}
        >
          {STRINGS[language].languageName}
        </button>
      ))}
    </main>
  );
}
