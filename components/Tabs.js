"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePrefs } from "./Prefs";

// Lets a panel know whether it's the visible one (e.g. to pause refreshing)
const ActiveTab = createContext("main");
export const useActiveTab = () => useContext(ActiveTab);

const TABS = [
  {
    id: "main",
    label: "Main",
    icon: <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />,
  },
  {
    id: "stocks",
    label: "Stocks",
    icon: <path d="M4 19h16M5 15l4-4 3 3 7-7M15 7h4v4" />,
  },
];

// Tabs under the search bar. The open tab is kept in the address (#stocks),
// so a tab can be bookmarked and the back button works.
export default function Tabs({ panels }) {
  const { t } = usePrefs();
  const [active, setActive] = useState("main");
  // A tab's content is only built the first time it's opened, then kept
  const [visited, setVisited] = useState({ main: true });

  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.slice(1);
      const next = TABS.some((tab) => tab.id === id) ? id : "main";
      setActive(next);
      setVisited((v) => ({ ...v, [next]: true }));
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  function open(id) {
    if (id === "main") {
      // Clear the #hash for the main tab (falls back to #main where that isn't allowed)
      try {
        history.pushState(null, "", window.location.pathname + window.location.search);
        window.dispatchEvent(new HashChangeEvent("hashchange"));
      } catch {
        window.location.hash = "main";
      }
    } else {
      window.location.hash = id;
    }
  }

  return (
    <div className="space-y-8">
      <div role="tablist" aria-label="Dashboard" className="-mt-2 flex gap-1 border-b border-line">
        {TABS.map((tab) => {
          const selected = active === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`panel-${tab.id}`}
              onClick={() => open(tab.id)}
              className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                selected ? "border-accent text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={selected ? "text-accent" : ""}>
                {tab.icon}
              </svg>
              {t(tab.label)}
            </button>
          );
        })}
      </div>

      {TABS.map(
        (tab) =>
          visited[tab.id] && (
            <div
              key={tab.id}
              id={`panel-${tab.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${tab.id}`}
              hidden={active !== tab.id}
              className="space-y-8"
            >
              <ActiveTab.Provider value={active}>{panels[tab.id]}</ActiveTab.Provider>
            </div>
          )
      )}
    </div>
  );
}
