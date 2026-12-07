"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefs } from "./Prefs";

// City name button that turns into a search box (Open-Meteo geocoding, no key needed)
export default function CityPicker({ city, onPick }) {
  const { t, lang } = usePrefs();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("idle"); // idle | loading | empty | error
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setStatus("idle");
      return;
    }
    setStatus("loading");
    const id = setTimeout(() => {
      fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=${lang}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => {
          // Results without a time zone can't drive a clock, so skip them
          const list = (d.results || []).filter((r) => r.timezone);
          setResults(list);
          setStatus(list.length ? "idle" : "empty");
        })
        .catch(() => setStatus("error"));
    }, 300);
    return () => clearTimeout(id);
  }, [query, lang]);

  function pick(r) {
    onPick({ label: r.name, latitude: r.latitude, longitude: r.longitude, timezone: r.timezone, country: r.country_code });
    setOpen(false);
    setQuery("");
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        title={t("Change city")}
        className="flex min-w-0 items-center gap-1.5 rounded-md border border-line bg-panel py-1 pl-2 pr-2 text-sm font-medium text-accent hover:border-accent"
      >
        <span className="truncate">{t(city.label)}</span>
        <span className="text-xs text-muted">▾</span>
      </button>
    );
  }

  return (
    <div ref={box} className="relative w-full">
      <input
        autoFocus
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (e.key === "Enter" && results[0]) pick(results[0]);
        }}
        placeholder={t("Search for a city…")}
        aria-label={t("Search for a city…")}
        className="w-full rounded-md border border-accent bg-panel px-2 py-1 text-base outline-none sm:text-sm"
      />
      {query.trim().length >= 2 && (
        <ul className="absolute right-0 top-full z-30 mt-1 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-line bg-panel py-1 text-sm shadow-2xl shadow-black/25">
          {status === "loading" && results.length === 0 && <li className="px-3 py-2 text-muted">{t("Loading…")}</li>}
          {status === "empty" && <li className="px-3 py-2 text-muted">{t("No cities found.")}</li>}
          {status === "error" && <li className="px-3 py-2 text-bad">{t("Couldn't search cities.")}</li>}
          {results.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => pick(r)} className="block w-full px-3 py-2 text-left hover:bg-bg">
                {r.name}
                <span className="text-xs text-muted"> {[r.admin1, r.country].filter(Boolean).join(", ")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
