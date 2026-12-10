"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePrefs } from "../Prefs";
import { useActiveTab } from "../Tabs";
import Card from "../Card";
import Sparkline from "./Sparkline";
import StockChart from "./StockChart";
import SymbolSearch from "./SymbolSearch";
import { fmtChange, fmtPct, fmtPrice, fmtVolume, trendColor } from "./format";

const KEYS = { watchlist: "dashboard-watchlist", selected: "dashboard-stock-selected", range: "dashboard-stock-range" };
const RANGES = [
  { id: "1d", label: "1D" },
  { id: "5d", label: "5D" },
  { id: "1mo", label: "1M" },
  { id: "6mo", label: "6M" },
  { id: "1y", label: "1Y" },
  { id: "5y", label: "5Y" },
];
const REFRESH_MS = 60_000;

function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export default function StocksDashboard({ indices, defaultWatchlist }) {
  const { t, locale } = usePrefs();
  const active = useActiveTab() === "stocks";

  const [watchlist, setWatchlist] = useState(defaultWatchlist);
  const [selected, setSelected] = useState(defaultWatchlist[0] || indices[0]?.symbol);
  const [range, setRange] = useState("1d");
  const [quotes, setQuotes] = useState({});
  const [quotesState, setQuotesState] = useState("loading"); // loading | ok | error
  const [charts, setCharts] = useState({}); // "SYMBOL|range" → chart data
  const [chartError, setChartError] = useState(false);

  // Restore saved choices
  useEffect(() => {
    const w = load(KEYS.watchlist, null);
    if (Array.isArray(w)) setWatchlist(w);
    const s = load(KEYS.selected, null);
    if (typeof s === "string") setSelected(s);
    const r = load(KEYS.range, null);
    if (RANGES.some((x) => x.id === r)) setRange(r);
  }, []);

  const symbols = useMemo(
    () => [...new Set([...indices.map((i) => i.symbol), ...watchlist, selected].filter(Boolean))],
    [indices, watchlist, selected]
  );

  // Quotes for the overview strip and watchlist, refreshed every minute while this tab is open
  const refreshQuotes = useCallback(() => {
    fetch(`/api/stocks/quotes?symbols=${encodeURIComponent(symbols.join(","))}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setQuotes((q) => ({ ...q, ...d.quotes }));
        setQuotesState(Object.keys(d.quotes || {}).length ? "ok" : "error");
      })
      .catch(() => setQuotesState((s) => (s === "ok" ? "ok" : "error")));
  }, [symbols]);

  useEffect(() => {
    if (!active) return;
    refreshQuotes();
    const id = setInterval(() => !document.hidden && refreshQuotes(), REFRESH_MS);
    return () => clearInterval(id);
  }, [active, refreshQuotes]);

  // Chart for the selected symbol and range (1D refreshes with the quotes)
  const chartKey = `${selected}|${range}`;
  useEffect(() => {
    if (!active || !selected) return;
    let cancelled = false;
    const get = () =>
      fetch(`/api/stocks/chart?symbol=${encodeURIComponent(selected)}&range=${range}`)
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => {
          if (cancelled) return;
          setCharts((c) => ({ ...c, [chartKey]: d }));
          setChartError(false);
        })
        .catch(() => !cancelled && setChartError(true));
    setChartError(false);
    get();
    const id = range === "1d" ? setInterval(() => !document.hidden && get(), REFRESH_MS) : null;
    return () => {
      cancelled = true;
      if (id) clearInterval(id);
    };
  }, [active, selected, range, chartKey]);

  function select(symbol) {
    setSelected(symbol);
    save(KEYS.selected, symbol);
  }
  function chooseRange(r) {
    setRange(r);
    save(KEYS.range, r);
  }
  function addSymbol(symbol) {
    const next = watchlist.includes(symbol) ? watchlist : [...watchlist, symbol];
    setWatchlist(next);
    save(KEYS.watchlist, next);
    select(symbol);
  }
  function removeSymbol(symbol) {
    const next = watchlist.filter((s) => s !== symbol);
    setWatchlist(next);
    save(KEYS.watchlist, next);
    if (symbol === selected) select(next[0] || indices[0]?.symbol);
  }

  const q = quotes[selected];
  const chart = charts[chartKey];
  const price = (v, quote = q) => fmtPrice(v, quote, locale);
  const indexLabel = (symbol) => indices.find((i) => i.symbol === symbol)?.label;
  const title = indexLabel(selected) ? t(indexLabel(selected)) : q?.name || chart?.name || selected;

  // Performance over the chosen range (for ranges longer than a day)
  const rangeChange =
    range !== "1d" && chart?.points?.length > 1
      ? ((chart.points.at(-1).c - chart.points[0].c) / chart.points[0].c) * 100
      : null;

  const asOf =
    q?.time &&
    new Date(q.time).toLocaleString(locale, {
      timeZone: q.timezone,
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });

  const pos52 = q?.high52 > q?.low52 ? Math.min(100, Math.max(0, ((q.price - q.low52) / (q.high52 - q.low52)) * 100)) : null;

  const stats = [
    { label: "Open", value: price(q?.open) },
    { label: "Day high", value: price(q?.dayHigh) },
    { label: "Day low", value: price(q?.dayLow) },
    { label: "Prev. close", value: price(q?.prevClose) },
    { label: "Volume", value: q?.volume ? fmtVolume(q.volume, locale) : "—" },
  ];

  return (
    <div className="space-y-4">
      {quotesState === "error" && (
        <p className="rounded-xl border border-bad/40 bg-bad/10 px-4 py-3 text-sm text-bad">
          {t("Couldn't load market data. It will retry every minute.")}
        </p>
      )}

      {/* ── Market overview ───────────────────────── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {indices.map((idx) => {
          const iq = quotes[idx.symbol];
          const isSel = selected === idx.symbol;
          return (
            <button
              key={idx.symbol}
              type="button"
              onClick={() => select(idx.symbol)}
              aria-pressed={isSel}
              className={`flex min-w-0 flex-col rounded-2xl border bg-panel p-4 text-left transition-colors hover:border-accent/60 ${
                isSel ? "border-accent" : "border-line"
              }`}
            >
              <span className="truncate text-sm text-muted">{t(idx.label)}</span>
              <span className="mt-1 text-xl font-semibold tabular-nums">{iq ? price(iq.price, iq) : "—"}</span>
              <span className="mt-1 flex items-end justify-between gap-2">
                <span className={`text-xs tabular-nums ${trendColor(iq?.change)}`}>
                  {iq ? `${fmtChange(iq.change, locale)} (${fmtPct(iq.changePct)})` : " "}
                </span>
                <Sparkline values={iq?.spark} baseline={iq?.prevClose} width={56} height={22} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* ── Chart ─────────────────────────────────── */}
        <section className="flex min-w-0 flex-col rounded-2xl border border-line bg-panel p-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">{title}</h2>
              <p className="text-xs text-muted">
                <span className="font-mono">{selected}</span>
                {q?.exchange && ` · ${q.exchange}`}
                {q?.currency && q.type !== "INDEX" && ` · ${q.currency.toUpperCase()}`}
              </p>
            </div>
            <div role="group" aria-label={t("Chart range")} className="flex rounded-lg border border-line bg-bg p-0.5">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => chooseRange(r.id)}
                  aria-pressed={range === r.id}
                  className={`h-7 min-w-9 rounded-md px-2 text-xs font-medium transition-colors ${
                    range === r.id ? "bg-accent text-bg" : "text-muted hover:text-ink"
                  }`}
                >
                  {t(r.label)}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-4xl font-semibold tracking-tight tabular-nums">{q ? price(q.price) : "—"}</span>
            {q && (
              <span className={`text-sm font-medium tabular-nums ${trendColor(q.change)}`}>
                {fmtChange(q.change, locale)} ({fmtPct(q.changePct)}) <span className="font-normal text-muted">{t("today")}</span>
              </span>
            )}
            {rangeChange != null && (
              <span className={`text-sm tabular-nums ${trendColor(rangeChange)}`}>
                · {fmtPct(rangeChange)}{" "}
                <span className="text-muted">{t("over {range}", { range: t(RANGES.find((r) => r.id === range).label) })}</span>
              </span>
            )}
          </div>
          {asOf && <p className="mt-1 text-xs text-muted">{t("As of {time}", { time: asOf })}</p>}

          <div className="mt-4 flex min-h-[300px] flex-1 flex-col">
            {chart ? (
              <StockChart
                key={chartKey}
                points={chart.points}
                baseline={chart.baseline}
                range={range}
                timezone={chart.timezone}
                formatPrice={(v) => price(v, chart)}
              />
            ) : (
              <div className="flex flex-1 items-center justify-center text-sm text-muted">
                {chartError ? <span className="text-bad">{t("Couldn't load the chart.")}</span> : t("Loading…")}
              </div>
            )}
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 text-sm sm:grid-cols-3 xl:grid-cols-6">
            {stats.map((s) => (
              <div key={s.label} className="min-w-0">
                <dt className="text-xs text-muted">{t(s.label)}</dt>
                <dd className="truncate tabular-nums">{s.value}</dd>
              </div>
            ))}
            <div className="col-span-2 min-w-0 sm:col-span-1">
              <dt className="text-xs text-muted">{t("52-week range")}</dt>
              <dd>
                {pos52 != null ? (
                  <>
                    <div className="relative mt-2 h-1 rounded-full bg-line">
                      <span
                        className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent"
                        style={{ left: `${pos52}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between gap-2 text-[11px] tabular-nums text-muted">
                      <span>{price(q.low52)}</span>
                      <span>{price(q.high52)}</span>
                    </div>
                  </>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </dl>
        </section>

        {/* ── Watchlist ─────────────────────────────── */}
        <Card title="Watchlist" action={<span className="text-xs text-muted">{watchlist.length}</span>} className="min-w-0">
          <SymbolSearch onAdd={addSymbol} existing={watchlist} />
          <ul className="-mx-2 mt-3 max-h-[560px] overflow-y-auto">
            {watchlist.length === 0 && <li className="px-2 py-3 text-sm text-muted">{t("Your watchlist is empty. Search above to add stocks.")}</li>}
            {watchlist.map((symbol) => {
              const wq = quotes[symbol];
              const isSel = symbol === selected;
              return (
                <li key={symbol} className={`group flex items-center rounded-lg ${isSel ? "bg-bg" : "hover:bg-bg/60"}`}>
                  <button
                    type="button"
                    onClick={() => select(symbol)}
                    aria-current={isSel}
                    className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-2 text-left"
                  >
                    <span className="min-w-0 flex-1">
                      <span className={`block font-mono text-sm font-semibold ${isSel ? "text-accent" : ""}`}>{symbol}</span>
                      <span className="block truncate text-xs text-muted">{wq?.name || " "}</span>
                    </span>
                    <Sparkline values={wq?.spark} baseline={wq?.prevClose} width={56} height={24} className="hidden sm:block lg:hidden xl:block" />
                    <span className="w-24 shrink-0 text-right">
                      <span className="block text-sm tabular-nums">{wq ? price(wq.price, wq) : "—"}</span>
                      <span className={`block text-xs tabular-nums ${trendColor(wq?.changePct)}`}>{wq ? fmtPct(wq.changePct) : " "}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeSymbol(symbol)}
                    aria-label={t("Remove {symbol}", { symbol })}
                    title={t("Remove {symbol}", { symbol })}
                    className="flex h-9 w-8 shrink-0 items-center justify-center text-muted hover:text-bad sm:opacity-0 sm:focus:opacity-100 sm:group-hover:opacity-100"
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <p className="pb-4 text-center text-xs text-muted">
        {t("Market data from Yahoo Finance, may be delayed. For information only, not investment advice.")}
      </p>
    </div>
  );
}
