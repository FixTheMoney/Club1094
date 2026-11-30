"use client";

import { useEffect, useMemo, useState } from "react";
import { usePrefs } from "./Prefs";

const STORAGE_KEY = "dashboard-custom-tz";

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

// "America/Argentina/Buenos_Aires" → "Buenos Aires"
const cityName = (zone) => zone.split("/").pop().replace(/_/g, " ");

function allZones() {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["Asia/Tokyo", "Asia/Seoul", "Asia/Shanghai", "Asia/Singapore", "Asia/Kolkata", "Asia/Dubai",
      "Europe/Paris", "Europe/Berlin", "Europe/London", "America/New_York", "America/Chicago",
      "America/Denver", "America/Los_Angeles", "America/Sao_Paulo", "Australia/Sydney", "Pacific/Auckland", "UTC"];
  }
}

function Clock({ label, zone, now, localOffset, children }) {
  const { t, locale } = usePrefs();
  const time = now
    ? now.toLocaleTimeString("en-US", { timeZone: zone, hour: "2-digit", minute: "2-digit", hour12: false })
    : "--:--";
  const day = now ? now.toLocaleDateString(locale, { timeZone: zone, weekday: "short", month: "short", day: "numeric" }) : " ";
  const hour = now ? parseInt(now.toLocaleString("en-US", { timeZone: zone, hour: "numeric", hour12: false }), 10) % 24 : 12;
  const isDay = hour >= 6 && hour < 18;
  const off = now ? offsetMinutes(zone, now) : 0;
  const diff = off - localOffset;

  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-line bg-bg/60 p-4">
      <div className="flex h-8 items-center justify-between gap-2">
        {children || <p className="truncate text-sm text-muted">{t(label)}</p>}
        <span title={t(isDay ? "Daytime" : "Night")} className="shrink-0 text-sm">
          {isDay ? "☀️" : "🌙"}
        </span>
      </div>
      <p className="mt-2 font-mono text-3xl tabular-nums tracking-tight">{time}</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs text-muted">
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

export default function WorldClocks({ zones, defaultCustom }) {
  const { t } = usePrefs();
  const [now, setNow] = useState(null);
  const [custom, setCustom] = useState(defaultCustom);
  const zoneList = useMemo(allZones, []);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setCustom(saved);
    } catch {}
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  function choose(zone) {
    setCustom(zone);
    try {
      localStorage.setItem(STORAGE_KEY, zone);
    } catch {}
  }

  // Group zones by region for the dropdown: Africa, America, Asia, Europe…
  const groups = useMemo(() => {
    const g = {};
    for (const z of zoneList) {
      const region = z.includes("/") ? z.split("/")[0] : "Other";
      (g[region] ||= []).push(z);
    }
    return g;
  }, [zoneList]);

  const localOffset = now ? -now.getTimezoneOffset() : 0;

  return (
    <section className="rounded-2xl border border-line bg-panel p-5">
      <h2 className="mb-4 text-sm font-medium text-muted">{t("World clocks")}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {zones.map((z) => (
          <Clock key={z.zone} label={z.label} zone={z.zone} now={now} localOffset={localOffset} />
        ))}
        <div className="col-span-2 sm:col-span-1">
          <Clock zone={custom} now={now} localOffset={localOffset}>
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">{t("Choose a time zone")}</span>
              <select
                value={custom}
                onChange={(e) => choose(e.target.value)}
                className="w-full cursor-pointer appearance-none truncate rounded-md border border-line bg-panel py-1 pl-2 pr-6 text-sm text-accent outline-none hover:border-accent focus:border-accent"
              >
                {!zoneList.includes(custom) && <option value={custom}>{cityName(custom)}</option>}
                {Object.entries(groups).map(([region, list]) => (
                  <optgroup key={region} label={region}>
                    {list.map((z) => (
                      <option key={z} value={z}>
                        {cityName(z)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted">▾</span>
            </label>
          </Clock>
        </div>
      </div>
    </section>
  );
}
