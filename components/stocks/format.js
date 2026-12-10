// Number formatting for prices. Indices and exchange rates show as plain
// numbers; stocks show in their own currency (¥ without decimals, $ with two).

export function fmtPrice(value, q, locale) {
  if (value == null || Number.isNaN(value)) return "—";
  if (!q || q.type === "INDEX" || q.type === "CURRENCY" || !q.currency) {
    const digits = q?.type === "CURRENCY" ? (value < 10 ? 4 : 2) : 2;
    return value.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: q.currency.toUpperCase() }).format(value);
  } catch {
    return value.toLocaleString(locale, { maximumFractionDigits: 2 });
  }
}

// Same as fmtPrice but without a currency symbol (for chart axes)
export function fmtAxis(value, locale) {
  const abs = Math.abs(value);
  const digits = abs >= 1000 ? 0 : abs >= 10 ? 2 : 4;
  return value.toLocaleString(locale, { maximumFractionDigits: digits, minimumFractionDigits: abs >= 1000 ? 0 : 2 });
}

export function fmtChange(value, locale) {
  if (value == null) return "—";
  const s = Math.abs(value).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: Math.abs(value) < 1 ? 4 : 2,
  });
  return (value >= 0 ? "+" : "−") + s;
}

export function fmtPct(value) {
  if (value == null) return "—";
  return (value >= 0 ? "+" : "−") + Math.abs(value).toFixed(2) + "%";
}

export function fmtVolume(value, locale) {
  if (value == null) return "—";
  return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export const trendColor = (v) => (v == null || v === 0 ? "text-muted" : v > 0 ? "text-good" : "text-bad");
