"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefs } from "../Prefs";
import { fmtAxis } from "./format";

const MIN_HEIGHT = 300;
const PAD = { top: 12, right: 64, bottom: 28, left: 8 };

// Round tick values for the price axis
function niceTicks(min, max, count = 4) {
  const span = max - min || Math.abs(max) || 1;
  const raw = span / count;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const ticks = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(v);
  return ticks;
}

// Interactive price chart: hover (or touch) to read any point.
export default function StockChart({ points, baseline, range, timezone, formatPrice }) {
  const { locale } = usePrefs();
  const box = useRef(null);
  const [width, setWidth] = useState(640);
  const [HEIGHT, setHeight] = useState(MIN_HEIGHT);
  const [hover, setHover] = useState(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    // Fill the space given: full width, and taller when the card has room
    const ro = new ResizeObserver(([e]) => {
      setWidth(Math.max(260, e.contentRect.width));
      setHeight(Math.max(MIN_HEIGHT, Math.min(520, e.contentRect.height)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!points || points.length < 2) return <div ref={box} className="h-full min-h-[300px]" />;

  const innerW = width - PAD.left - PAD.right;
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const closes = points.map((p) => p.c);
  const showBaseline = range === "1d" && baseline != null;
  let min = Math.min(...closes, ...(showBaseline ? [baseline] : []));
  let max = Math.max(...closes, ...(showBaseline ? [baseline] : []));
  const padY = (max - min) * 0.08 || max * 0.01 || 1;
  min -= padY;
  max += padY;

  const x = (i) => PAD.left + (i / (points.length - 1)) * innerW;
  const y = (v) => PAD.top + innerH * (1 - (v - min) / (max - min));
  const start = range === "1d" && baseline != null ? baseline : closes[0];
  const up = closes.at(-1) >= start;
  const color = up ? "var(--good)" : "var(--bad)";

  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.c).toFixed(1)}`).join("");
  const area = `${line}L${x(points.length - 1)},${PAD.top + innerH}L${x(0)},${PAD.top + innerH}Z`;
  const ticks = niceTicks(min, max, width < 480 ? 3 : 4);

  // Time labels, in the exchange's own time zone
  const fmtTime = (t, long) => {
    const d = new Date(t);
    const o = { timeZone: timezone };
    if (range === "1d") return d.toLocaleTimeString(locale, { ...o, hour: "2-digit", minute: "2-digit" });
    if (range === "5d")
      return long
        ? d.toLocaleString(locale, { ...o, weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
        : d.toLocaleDateString(locale, { ...o, weekday: "short" });
    if (range === "5y") return long ? d.toLocaleDateString(locale, { ...o, year: "numeric", month: "short", day: "numeric" }) : d.toLocaleDateString(locale, { ...o, year: "numeric" });
    if (range === "1y" && !long) return d.toLocaleDateString(locale, { ...o, month: "short" });
    return d.toLocaleDateString(locale, { ...o, ...(long ? { year: "numeric" } : {}), month: "short", day: "numeric" });
  };

  // ~5 evenly spaced x labels, skipping repeats (e.g. the same weekday twice)
  const labelCount = width < 480 ? 3 : 5;
  const xLabels = [];
  for (let k = 0; k < labelCount; k++) {
    const i = Math.round((k / (labelCount - 1)) * (points.length - 1));
    const text = fmtTime(points[i].t);
    if (!xLabels.some((l) => l.text === text)) xLabels.push({ i, text });
  }

  function onMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const i = Math.round(((px - PAD.left) / innerW) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  }

  const hp = hover != null ? points[hover] : null;
  const tipLeft = hp ? Math.min(Math.max(x(hover) - 80, 0), width - 160) : 0;

  return (
    <div ref={box} className="relative h-full min-h-[300px] w-full select-none">
      <svg
        width={width}
        height={HEIGHT}
        className="absolute inset-0 block touch-pan-y"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        role="img"
      >
        <defs>
          <linearGradient id="stock-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.28 }} />
            <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
          </linearGradient>
        </defs>

        {ticks.map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={PAD.left + innerW} y1={y(v)} y2={y(v)} style={{ stroke: "var(--line)" }} />
            <text x={PAD.left + innerW + 8} y={y(v)} dy="0.32em" fontSize="11" style={{ fill: "var(--muted)" }}>
              {fmtAxis(v, locale)}
            </text>
          </g>
        ))}

        {xLabels.map((l, k) => (
          <text
            key={l.i}
            x={x(l.i)}
            y={HEIGHT - 8}
            fontSize="11"
            textAnchor={k === 0 ? "start" : k === xLabels.length - 1 ? "end" : "middle"}
            style={{ fill: "var(--muted)" }}
          >
            {l.text}
          </text>
        ))}

        {showBaseline && (
          <line x1={PAD.left} x2={PAD.left + innerW} y1={y(baseline)} y2={y(baseline)} strokeDasharray="3 4" style={{ stroke: "var(--muted)" }} strokeWidth="1" />
        )}

        <path d={area} fill="url(#stock-area)" />
        <path d={line} fill="none" style={{ stroke: color }} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />

        {hp && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + innerH} style={{ stroke: "var(--muted)" }} strokeDasharray="2 3" />
            <circle cx={x(hover)} cy={y(hp.c)} r="4.5" style={{ fill: "var(--panel)", stroke: color }} strokeWidth="2" />
          </>
        )}
      </svg>

      {hp && (
        <div
          className="pointer-events-none absolute top-0 w-40 rounded-lg border border-line bg-panel px-3 py-2 text-center shadow-lg shadow-black/20"
          style={{ left: tipLeft }}
        >
          <p className="text-sm font-semibold tabular-nums">{formatPrice(hp.c)}</p>
          <p className="text-xs text-muted">{fmtTime(hp.t, true)}</p>
        </div>
      )}
    </div>
  );
}
