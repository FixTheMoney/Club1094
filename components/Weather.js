"use client";

import { useEffect, useState } from "react";
import Card from "./Card";
import { usePrefs } from "./Prefs";
import CityPicker from "./CityPicker";

const CITY_KEY = "dashboard-weather-city";
const UNIT_KEY = "dashboard-temp-unit";

// WMO weather codes → label + emoji (Open-Meteo uses these)
function describe(code) {
  if (code === 0) return ["Clear", "☀️"];
  if (code <= 2) return ["Partly cloudy", "⛅"];
  if (code === 3) return ["Overcast", "☁️"];
  if (code <= 48) return ["Fog", "🌫️"];
  if (code <= 57) return ["Drizzle", "🌦️"];
  if (code <= 67) return ["Rain", "🌧️"];
  if (code <= 77) return ["Snow", "🌨️"];
  if (code <= 82) return ["Showers", "🌧️"];
  if (code <= 86) return ["Snow showers", "🌨️"];
  return ["Thunderstorm", "⛈️"];
}

// Data is fetched in °C and km/h, then converted, so switching units is instant
const temp = (c, unit) => Math.round(unit === "F" ? (c * 9) / 5 + 32 : c);
const wind = (kmh, unit) => (unit === "F" ? `${Math.round(kmh / 1.609)} mph` : `${Math.round(kmh)} km/h`);

// One city's current weather and 5-day forecast
function CityWeather({ city, unit, header }) {
  const { t, locale } = usePrefs();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setData(null);
    setError(false);
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}` +
      `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
    let cancelled = false;
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => !cancelled && setData(d))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [city.latitude, city.longitude]);

  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-line bg-bg/60 p-4">
      <div className="flex h-8 items-center">{header || <p className="truncate text-sm font-medium">{t(city.label)}</p>}</div>

      {error && <p className="mt-3 text-sm text-bad">{t("Couldn't load the weather.")}</p>}
      {!data && !error && <p className="mt-3 text-sm text-muted">{t("Loading…")}</p>}
      {data && (
        <>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-4xl">{describe(data.current.weather_code)[1]}</span>
            <div className="min-w-0">
              <p className="text-3xl font-semibold tabular-nums">{temp(data.current.temperature_2m, unit)}°</p>
              <p className="truncate text-xs text-muted">
                {t(describe(data.current.weather_code)[0])} ·{" "}
                {t("feels {t}°", { t: temp(data.current.apparent_temperature, unit) })}
              </p>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">
            {t("Humidity {h}% · Wind {w}", { h: data.current.relative_humidity_2m, w: wind(data.current.wind_speed_10m, unit) })}
          </p>
          <div className="mt-3 grid grid-cols-5 gap-1 border-t border-line pt-3 text-center text-xs">
            {data.daily.time.map((day, i) => (
              <div key={day} className="min-w-0">
                <p className="truncate text-muted">
                  {i === 0 ? t("Today") : new Date(day + "T00:00").toLocaleDateString(locale, { weekday: "short" })}
                </p>
                <p className="my-1 text-base">{describe(data.daily.weather_code[i])[1]}</p>
                <p className="tabular-nums">
                  {temp(data.daily.temperature_2m_max[i], unit)}°{" "}
                  <span className="text-muted">{temp(data.daily.temperature_2m_min[i], unit)}°</span>
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Weather({ cities, defaultCustom }) {
  const { t } = usePrefs();
  const [custom, setCustom] = useState(defaultCustom);
  const [unit, setUnit] = useState("C");

  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem(CITY_KEY));
      if (c && typeof c.latitude === "number") setCustom(c);
      const u = localStorage.getItem(UNIT_KEY);
      if (u === "C" || u === "F") setUnit(u);
    } catch {}
  }, []);

  function chooseCity(c) {
    setCustom(c);
    try {
      localStorage.setItem(CITY_KEY, JSON.stringify(c));
    } catch {}
  }

  function chooseUnit(u) {
    setUnit(u);
    try {
      localStorage.setItem(UNIT_KEY, u);
    } catch {}
  }

  const seg = (active) =>
    `h-7 w-9 rounded-md text-xs font-medium transition-colors ${active ? "bg-accent text-bg" : "text-muted hover:text-ink"}`;

  return (
    <Card
      title="Weather"
      action={
        <div role="group" aria-label={t("Temperature unit")} className="flex rounded-lg border border-line bg-bg p-0.5">
          <button type="button" onClick={() => chooseUnit("C")} aria-pressed={unit === "C"} className={seg(unit === "C")}>
            °C
          </button>
          <button type="button" onClick={() => chooseUnit("F")} aria-pressed={unit === "F"} className={seg(unit === "F")}>
            °F
          </button>
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cities.map((c) => (
          <CityWeather key={c.label} city={c} unit={unit} />
        ))}
        <CityWeather city={custom} unit={unit} header={<CityPicker city={custom} onPick={chooseCity} />} />
      </div>
    </Card>
  );
}
