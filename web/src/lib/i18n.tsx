import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/** Each screen keeps its own EN/ES/PT copy next to the component; this only holds the language. */
export type Lang = "es" | "pt" | "en";
export const LANGS: { id: Lang; label: string; flag: string }[] = [
  { id: "es", label: "Español", flag: "ES" },
  { id: "pt", label: "Português", flag: "PT" },
  { id: "en", label: "English", flag: "EN" },
];

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>(null!);

function detect(): Lang {
  const saved = localStorage.getItem("sunny.lang") as Lang | null;
  if (saved === "es" || saved === "pt" || saved === "en") return saved;
  const nav = navigator.language.slice(0, 2);
  return nav === "pt" ? "pt" : nav === "es" ? "es" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(detect);
  useEffect(() => { localStorage.setItem("sunny.lang", lang); document.documentElement.lang = lang; }, [lang]);
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
export const locale = (l: Lang) => (l === "pt" ? "pt-BR" : l === "en" ? "en-US" : "es-CO");
