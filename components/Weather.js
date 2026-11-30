"use client";

import { useEffect, useState } from "react";
import Card from "./Card";
import { usePrefs } from "./Prefs";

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

export default function Weather({ location }) {
  const { t, locale } = usePrefs();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}` +
      `&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`;
    fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setError(true));
  }, [location.latitude, location.longitude]);

  return (
    <Card title={t("Weather · {place}", { place: t(location.label) })}>
      {error && <p className="text-sm text-bad">{t("Couldn't load the weather.")}</p>}
      {!data && !error && <p className="text-sm text-muted">{t("Loading…")}</p>}
      {data && (
        <>
          <div className="flex items-center gap-4">
            <span className="text-5xl">{describe(data.current.weather_code)[1]}</span>
            <div>
              <p className="text-4xl font-semibold">{Math.round(data.current.temperature_2m)}°</p>
              <p className="text-sm text-muted">
                {t(describe(data.current.weather_code)[0])} · {t("feels {t}°", { t: Math.round(data.current.apparent_temperature) })}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">
            {t("Humidity {h}% · Wind {w} km/h", { h: data.current.relative_humidity_2m, w: Math.round(data.current.wind_speed_10m) })}
          </p>
          <div className="mt-4 grid grid-cols-5 gap-1 border-t border-line pt-4 text-center text-xs">
            {data.daily.time.map((day, i) => (
              <div key={day}>
                <p className="text-muted">
                  {i === 0 ? t("Today") : new Date(day + "T00:00").toLocaleDateString(locale, { weekday: "short" })}
                </p>
                <p className="my-1 text-lg">{describe(data.daily.weather_code[i])[1]}</p>
                <p>
                  {Math.round(data.daily.temperature_2m_max[i])}°{" "}
                  <span className="text-muted">{Math.round(data.daily.temperature_2m_min[i])}°</span>
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}
