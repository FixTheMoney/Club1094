"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { translate } from "@/lib/i18n";

const PrefsContext = createContext({
  lang: "en",
  locale: "en-US",
  theme: "dark",
  setLang: () => {},
  toggleTheme: () => {},
  t: (s, v) => translate("en", s, v),
});

export function PrefsProvider({ children }) {
  const [lang, setLangState] = useState("en");
  const [theme, setTheme] = useState("dark");

  // Pick up what the early theme script applied (saved choice or system setting)
  useEffect(() => {
    const d = document.documentElement;
    setTheme(d.dataset.theme === "light" ? "light" : "dark");
    if (d.lang === "ja") setLangState("ja");
  }, []);

  function setLang(l) {
    setLangState(l);
    document.documentElement.lang = l;
    try {
      localStorage.setItem("dashboard-lang", l);
    } catch {}
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("dashboard-theme", next);
    } catch {}
  }

  const value = {
    lang,
    locale: lang === "ja" ? "ja-JP" : "en-US",
    theme,
    setLang,
    toggleTheme,
    t: (s, v) => translate(lang, s, v),
  };

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export const usePrefs = () => useContext(PrefsContext);

// Translate text inside server components: <T>Business overview</T>
export function T({ children, vars }) {
  const { t } = usePrefs();
  return t(children, vars);
}

// EN/JA switch + light/dark button
export function PrefsToggles() {
  const { lang, setLang, theme, toggleTheme, t } = usePrefs();
  const seg = (active) =>
    `h-8 rounded-md px-2.5 text-xs font-medium transition-colors ${
      active ? "bg-accent text-bg" : "text-muted hover:text-ink"
    }`;

  return (
    <div className="flex items-center gap-2">
      <div role="group" aria-label={t("Language")} className="flex rounded-lg border border-line bg-panel p-0.5">
        <button type="button" onClick={() => setLang("en")} aria-pressed={lang === "en"} className={seg(lang === "en")}>
          EN
        </button>
        <button type="button" onClick={() => setLang("ja")} aria-pressed={lang === "ja"} lang="ja" className={seg(lang === "ja")}>
          日本語
        </button>
      </div>
      <button
        type="button"
        onClick={toggleTheme}
        title={t(theme === "dark" ? "Switch to light mode" : "Switch to dark mode")}
        aria-label={t(theme === "dark" ? "Switch to light mode" : "Switch to dark mode")}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-panel text-muted hover:border-accent hover:text-accent"
      >
        {theme === "dark" ? (
          // sun
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
        ) : (
          // moon
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
          </svg>
        )}
      </button>
    </div>
  );
}
