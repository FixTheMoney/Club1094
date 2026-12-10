// Tiny trend line. Green if the last value is above the baseline, red if below.
export default function Sparkline({ values, baseline, width = 80, height = 28, className = "" }) {
  if (!values || values.length < 2) return <div style={{ width, height }} className={className} />;
  const all = baseline != null ? [...values, baseline] : values;
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  const x = (i) => (i / (values.length - 1)) * width;
  const y = (v) => 2 + (height - 4) * (1 - (v - min) / span);
  const up = values.at(-1) >= (baseline ?? values[0]);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={`shrink-0 ${className}`} aria-hidden="true">
      {baseline != null && (
        <line x1="0" x2={width} y1={y(baseline)} y2={y(baseline)} strokeDasharray="2 3" style={{ stroke: "var(--line)" }} strokeWidth="1" />
      )}
      <path d={d} fill="none" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" style={{ stroke: up ? "var(--good)" : "var(--bad)" }} />
    </svg>
  );
}
