"use client";

import { usePrefs } from "./Prefs";

export default function Card({ title, action, className = "", children }) {
  const { t } = usePrefs();
  return (
    <section className={`min-w-0 rounded-2xl border border-line bg-panel p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-muted">{typeof title === "string" ? t(title) : title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
