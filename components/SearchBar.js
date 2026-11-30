"use client";

import { useEffect, useRef } from "react";
import { usePrefs } from "./Prefs";

// Google search. Results open in a new tab.
// Press "/" anywhere on the page to jump to the search box.
export default function SearchBar() {
  const { t, lang } = usePrefs();
  const input = useRef(null);

  useEffect(() => {
    function onKey(e) {
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      action="https://www.google.com/search"
      method="GET"
      target="_blank"
      role="search"
      onSubmit={(e) => {
        if (!input.current?.value.trim()) e.preventDefault();
      }}
      className="group flex items-center gap-3 rounded-full border border-line bg-panel px-5 py-3 transition-colors focus-within:border-accent hover:border-accent/60"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-muted group-focus-within:text-accent" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        ref={input}
        type="search"
        name="q"
        placeholder={t("Search Google")}
        aria-label={t("Search Google")}
        autoComplete="off"
        className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
      />
      {/* Show Google results in the dashboard's language */}
      <input type="hidden" name="hl" value={lang} />
      <kbd className="hidden shrink-0 rounded border border-line px-1.5 py-0.5 font-mono text-xs text-muted sm:block">/</kbd>
    </form>
  );
}
