// ─────────────────────────────────────────────────────────────
//  Stock data, fetched on the server (never from the browser).
//
//  Uses Yahoo Finance's free public endpoints, so no API key is needed.
//  These endpoints are unofficial: if they ever stop working, replace the
//  three functions below with another provider (Finnhub, Twelve Data,
//  Alpha Vantage…) and return the same shapes. Nothing else needs to change.
//  Prices can be delayed (often ~15–20 min, depending on the exchange).
// ─────────────────────────────────────────────────────────────

const HOSTS = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"];
const HEADERS = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36",
  Accept: "application/json",
};

async function yahoo(path, revalidate = 60) {
  let lastError;
  for (const host of HOSTS) {
    try {
      const res = await fetch(host + path, { headers: HEADERS, next: { revalidate } });
      if (res.ok) return await res.json();
      lastError = new Error(`Yahoo ${res.status}`);
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

// Chart ranges offered on the page → data interval
export const RANGES = {
  "1d": "5m",
  "5d": "30m",
  "1mo": "1d",
  "6mo": "1d",
  "1y": "1d",
  "5y": "1wk",
};

// Price history plus details for one symbol.
export async function getChart(symbol, range = "1d") {
  const r = RANGES[range] ? range : "1d";
  const data = await yahoo(
    `/v8/finance/chart/${encodeURIComponent(symbol)}?range=${r}&interval=${RANGES[r]}&includePrePost=false`,
    r === "1d" ? 60 : 900
  );
  const res = data?.chart?.result?.[0];
  if (!res) throw new Error(data?.chart?.error?.description || "No data");

  const m = res.meta || {};
  const q = res.indicators?.quote?.[0] || {};
  const points = (res.timestamp || [])
    .map((t, i) => ({ t: t * 1000, c: q.close?.[i] }))
    .filter((p) => typeof p.c === "number");

  return {
    symbol: m.symbol || symbol,
    name: m.longName || m.shortName || m.symbol || symbol,
    currency: m.currency || "",
    type: m.instrumentType || "EQUITY",
    exchange: m.fullExchangeName || m.exchangeName || "",
    timezone: m.exchangeTimezoneName || "UTC",
    time: m.regularMarketTime ? m.regularMarketTime * 1000 : points.at(-1)?.t ?? null,
    price: m.regularMarketPrice ?? points.at(-1)?.c ?? null,
    // For 1d this is yesterday's close; for longer ranges it's the close before the range starts
    baseline: m.chartPreviousClose ?? m.previousClose ?? points[0]?.c ?? null,
    open: q.open?.find((v) => typeof v === "number") ?? null,
    dayHigh: m.regularMarketDayHigh ?? null,
    dayLow: m.regularMarketDayLow ?? null,
    volume: m.regularMarketVolume ?? null,
    high52: m.fiftyTwoWeekHigh ?? null,
    low52: m.fiftyTwoWeekLow ?? null,
    points,
  };
}

// Today's quote for one symbol, with a small intraday sparkline.
export async function getQuote(symbol) {
  const c = await getChart(symbol, "1d");
  const prevClose = c.baseline;
  const change = c.price != null && prevClose != null ? c.price - prevClose : null;
  const step = Math.max(1, Math.ceil(c.points.length / 48));
  return {
    symbol: c.symbol,
    name: c.name,
    currency: c.currency,
    type: c.type,
    exchange: c.exchange,
    timezone: c.timezone,
    time: c.time,
    price: c.price,
    prevClose,
    change,
    changePct: change != null && prevClose ? (change / prevClose) * 100 : null,
    open: c.open,
    dayHigh: c.dayHigh,
    dayLow: c.dayLow,
    volume: c.volume,
    high52: c.high52,
    low52: c.low52,
    spark: c.points.filter((_, i) => i % step === 0 || i === c.points.length - 1).map((p) => p.c),
  };
}

// Symbol search ("toyota" → 7203.T, TM, …)
export async function searchSymbols(query, lang = "en") {
  const data = await yahoo(
    `/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=8&newsCount=0&listsCount=0&lang=${lang === "ja" ? "ja-JP" : "en-US"}`,
    3600
  );
  const allowed = ["EQUITY", "ETF", "INDEX", "MUTUALFUND", "CURRENCY", "CRYPTOCURRENCY", "FUTURE"];
  return (data?.quotes || [])
    .filter((q) => q.symbol && allowed.includes(q.quoteType))
    .map((q) => ({
      symbol: q.symbol,
      name: q.longname || q.shortname || q.symbol,
      exchange: q.exchDisp || q.exchange || "",
      type: q.quoteType,
    }));
}
