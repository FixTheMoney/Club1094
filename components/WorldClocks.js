"use client";

import { useEffect, useState } from "react";
import { usePrefs } from "./Prefs";
import CityPicker from "./CityPicker";

const STORAGE_KEY = "dashboard-clock-city";

// Offset of a time zone from UTC, in minutes, at a given moment
function offsetMinutes(zone, date) {
  try {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longOffset" })
      .formatToParts(date)
      .find((p) => p.type === "timeZoneName").value; // e.g. "GMT+09:00" or "GMT"
    const m = name.match(/([+-])(\d{2}):?(\d{2})?/);
    if (!m) return 0;
    return (m[1] === "-" ? -1 : 1) * (parseInt(m[2], 10) * 60 + parseInt(m[3] || "0", 10));
  } catch {
    return 0;
  }
}

function formatOffset(mins) {
  const sign = mins < 0 ? "−" : "+";
  const abs = Math.abs(mins);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}${m ? ":" + String(m).padStart(2, "0") : ""}`;
}

function tzName(zone, date, locale) {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "long" })
      .formatToParts(date)
      .find((p) => p.type === "timeZoneName").value;
  } catch {
    return zone;
  }
}

function Clock({ city, now, localOffset, header }) {
  const { t, locale } = usePrefs();
  const zone = city.timezone;
  const time = now
    ? now.toLocaleTimeString("en-US", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false })
    : "--:--";
  // Full zone name in the page language, e.g. "Pacific Standard Time" / "太平洋標準時"
  const zoneName = now ? tzName(zone, now, locale) : "\u00a0";
  const day = now ? now.toLocaleDateString(locale, { timeZone: zone, weekday: "short", month: "short", day: "numeric" }) : " ";
  const hour = now ? parseInt(now.toLocaleString("en-US", { timeZone: zone, hour: "numeric", hour12: false }), 10) % 24 : 12;
  const isDay = hour >= 6 && hour < 18;
  const off = now ? offsetMinutes(zone, now) : 0;
  const diff = off - localOffset;

  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-line bg-bg/60 p-4">
      <div className="flex h-8 items-center justify-between gap-2">
        {header || <p className="truncate text-sm font-medium">{t(city.label)}</p>}
        <span title={t(isDay ? "Daytime" : "Night")} className="shrink-0 text-sm">
          {isDay ? "☀️" : "🌙"}
        </span>
      </div>
      <p className="mt-2 font-mono text-3xl tabular-nums tracking-tight">{time}</p>
      <p className="mt-1 mb-1 line-clamp-2 text-xs text-ink/80" title={zoneName}>
        {zoneName}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 text-xs text-muted">
        <span>{day}</span>
        <span className="whitespace-nowrap">
          UTC{formatOffset(off)}
          {now && (
            <span className={diff === 0 ? "text-accent" : ""}>
              {" · "}
              {diff === 0 ? t("local") : t("{h}h", { h: formatOffset(diff) })}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

export default function WorldClocks({ cities, defaultCustom }) {
  const { t } = usePrefs();
  const [now, setNow] = useState(null);
  const [custom, setCustom] = useState(defaultCustom);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved && saved.timezone) setCustom(saved);
    } catch {}
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  function choose(city) {
    setCustom(city);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(city));
    } catch {}
  }

  const localOffset = now ? -now.getTimezoneOffset() : 0;

  return (
    <section className="rounded-2xl border border-line bg-panel p-5">
      <h2 className="mb-4 text-sm font-medium text-muted">{t("World clocks")}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {cities.map((c) => (
          <Clock key={c.label} city={c} now={now} localOffset={localOffset} />
        ))}
        <Clock city={custom} now={now} localOffset={localOffset} header={<CityPicker city={custom} onPick={choose} />} />
      </div>
    </section>
  );
}
