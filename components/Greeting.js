"use client";

import { useEffect, useState } from "react";
import { usePrefs, PrefsToggles } from "./Prefs";

function greetingFor(hour) {
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Greeting({ name }) {
  const { t, locale } = usePrefs();
  // Rendered only after mount so server and browser times don't clash.
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const full = t("{greeting}, {name}", { greeting: t(now ? greetingFor(now.getHours()) : "Hello"), name: "\u0000" });
  const [before, rest = ""] = full.split("\u0000");
  const after = name + rest;

  return (
    <header className="flex items-start justify-between gap-4 sm:items-center">
      <div className="min-w-0">
        <p className="text-sm text-muted">
          {now ? now.toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" }) : " "}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {/* Wrap only between the greeting and the name, never inside a word */}
          <span className="whitespace-nowrap">{before}</span>
          <wbr />
          <span className="whitespace-nowrap">{after}</span>
        </h1>
      </div>
      <PrefsToggles />
    </header>
  );
}
