"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefs } from "../Prefs";

// Search box for adding a stock to the watchlist ("toyota", "AAPL", "nikkei"…)
export default function SymbolSearch({ onAdd, existing }) {
  const { t, lang } = usePrefs();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("idle"); // idle | loading | empty | error
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const box = useRef(null);

  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setResults([]);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    let cancelled = false;
    const id = setTimeout(() => {
      fetch(`/api/stocks/search?q=${encodeURIComponent(q)}&lang=${lang}`)
        .then((r) => r.json())
        .then((d) => {
          if (cancelled) return;
          setResults(d.results || []);
          setHighlight(0);
          setStatus(d.error ? "error" : d.results?.length ? "idle" : "empty");
        })
        .catch(() => !cancelled && setStatus("error"));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [query, lang]);

  function add(r) {
    onAdd(r.symbol);
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  return (
    <div ref={box} className="relative">
      <div className="flex items-center gap-2 rounded-lg border border-line bg-bg px-3 focus-within:border-accent">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-muted" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setHighlight((h) => Math.min(h + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHighlight((h) => Math.max(h - 1, 0));
            } else if (e.key === "Enter" && results[highlight]) {
              add(results[highlight]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder={t("Add a stock (e.g. Toyota, AAPL)")}
          aria-label={t("Add a stock (e.g. Toyota, AAPL)")}
          autoComplete="off"
          className="h-9 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted sm:text-sm"
        />
      </div>

      {open && query.trim() && (
        <ul className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-lg border border-line bg-panel py-1 text-sm shadow-2xl shadow-black/25">
          {status === "loading" && results.length === 0 && <li className="px-3 py-2 text-muted">{t("Loading…")}</li>}
          {status === "empty" && <li className="px-3 py-2 text-muted">{t("No matches.")}</li>}
          {status === "error" && <li className="px-3 py-2 text-bad">{t("Search isn't available right now.")}</li>}
          {results.map((r, i) => {
            const added = existing.includes(r.symbol);
            return (
              <li key={r.symbol}>
                <button
                  type="button"
                  disabled={added}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => add(r)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left disabled:opacity-50 ${i === highlight ? "bg-bg" : ""}`}
                >
                  <span className="w-20 shrink-0 font-mono text-xs font-semibold">{r.symbol}</span>
                  <span className="min-w-0 flex-1 truncate">{r.name}</span>
                  <span className="shrink-0 text-xs text-muted">{added ? t("Added") : r.exchange}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
