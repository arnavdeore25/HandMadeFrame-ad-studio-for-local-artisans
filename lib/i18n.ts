import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import kn from "@/locales/kn.json";
import mr from "@/locales/mr.json";

export type Strings = typeof en;
export type Language = "en" | "hi" | "kn" | "mr";

// Typing each file as `Strings` makes a missing translation a type error.
export const STRINGS: Record<Language, Strings> = { en, hi, kn, mr };
export const LANGUAGES = Object.keys(STRINGS) as Language[];

export function isLanguage(value: unknown): value is Language {
  return LANGUAGES.includes(value as Language);
}
