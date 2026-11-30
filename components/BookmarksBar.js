"use client";

import { useEffect, useRef, useState } from "react";
import { usePrefs } from "./Prefs";

const STORAGE_KEY = "dashboard-bookmarks";

// Make "example.com" into "https://example.com"
function normalizeUrl(raw) {
  const s = raw.trim();
  if (!s) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s;
  try {
    return new URL(withScheme).href;
  } catch {
    return "";
  }
}

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

// Site icon, falling back to a letter if it can't load
function Favicon({ url, label }) {
  const [failed, setFailed] = useState(false);
  const host = hostOf(url);
  if (failed || !host) {
    return (
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-accent/25 text-[10px] font-semibold uppercase text-accent">
        {(label || host || "?").charAt(0)}
      </span>
    );
  }
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${host}&sz=32`}
      alt=""
      width={16}
      height={16}
      className="h-4 w-4 shrink-0"
      onError={() => setFailed(true)}
    />
  );
}

// Small form used for both adding and editing a bookmark
function Editor({ initial, onSave, onDelete, onClose }) {
  const { t } = usePrefs();
  const [label, setLabel] = useState(initial?.label || "");
  const [url, setUrl] = useState(initial?.url || "");
  const [error, setError] = useState("");
  const panel = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    const onClick = (e) => panel.current && !panel.current.contains(e.target) && onClose();
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, [onClose]);

  function submit(e) {
    e.preventDefault();
    const clean = normalizeUrl(url);
    if (!clean) return setError(t("Enter a valid web address."));
    onSave({ label: label.trim() || hostOf(clean), url: clean });
  }

  const field =
    "w-full rounded-lg border border-line bg-bg px-3 py-2 text-base outline-none focus:border-accent sm:text-sm";

  return (
    <div className="fixed inset-x-0 top-12 z-50 flex justify-center px-4">
      <form
        ref={panel}
        onSubmit={submit}
        className="w-full max-w-sm space-y-3 rounded-xl border border-line bg-panel p-4 shadow-2xl shadow-black/25"
      >
        <p className="text-sm font-medium">{t(initial ? "Edit bookmark" : "Add bookmark")}</p>
        <label className="block space-y-1">
          <span className="text-xs text-muted">{t("Name")}</span>
          <input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t("e.g. Gmail")} className={field} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-muted">{t("URL")}</span>
          <input
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              setError("");
            }}
            placeholder={t("e.g. mail.google.com")}
            inputMode="url"
            autoCapitalize="off"
            className={field}
          />
        </label>
        {error && <p className="text-xs text-bad">{error}</p>}
        <div className="flex items-center gap-2 pt-1">
          {onDelete && (
            <button type="button" onClick={onDelete} className="rounded-lg px-3 py-2 text-sm text-bad hover:bg-bad/10">
              {t("Delete")}
            </button>
          )}
          <span className="flex-1" />
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-bg">
            {t("Cancel")}
          </button>
          <button className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-bg hover:opacity-90">{t("Save")}</button>
        </div>
      </form>
    </div>
  );
}

export default function BookmarksBar({ defaults }) {
  const { t } = usePrefs();
  const [items, setItems] = useState(defaults);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(null); // null | "new" | index
  const [editMode, setEditMode] = useState(false); // for touch screens
  const [menu, setMenu] = useState(null); // right-click menu { index, x, y }
  const dragFrom = useRef(null);
  const [dragOver, setDragOver] = useState(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (Array.isArray(saved)) setItems(saved);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {}
  }, [items, loaded]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener("click", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("keydown", close);
    };
  }, [menu]);

  function save(b) {
    if (editing === "new") setItems([...items, b]);
    else setItems(items.map((it, i) => (i === editing ? b : it)));
    setEditing(null);
  }

  function remove(index) {
    setItems(items.filter((_, i) => i !== index));
    setEditing(null);
  }

  function move(from, to) {
    if (from === null || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
  }

  const iconBtn = "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted hover:bg-bg hover:text-accent";

  return (
    <>
      <nav
        aria-label={t("Bookmarks")}
        className="sticky top-0 z-40 flex h-10 items-center gap-1 border-b border-line bg-panel/90 px-2 backdrop-blur sm:px-4"
      >
        <ul className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((b, i) => (
            <li
              key={b.url + i}
              draggable
              onDragStart={(e) => {
                dragFrom.current = i;
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(i);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                move(dragFrom.current, i);
                dragFrom.current = null;
                setDragOver(null);
              }}
              onDragEnd={() => {
                dragFrom.current = null;
                setDragOver(null);
              }}
              className={`shrink-0 rounded-md ${dragOver === i ? "ring-1 ring-accent" : ""}`}
            >
              <a
                href={b.url}
                title={`${b.label}\n${b.url}`}
                onClick={(e) => {
                  if (editMode) {
                    e.preventDefault();
                    setEditing(i);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setMenu({ index: i, x: e.clientX, y: e.clientY });
                }}
                className={`flex h-7 max-w-[11rem] items-center gap-2 rounded-md px-2 text-[13px] text-ink/80 hover:bg-bg hover:text-ink ${
                  editMode ? "border border-dashed border-line" : ""
                }`}
              >
                <Favicon url={b.url} label={b.label} />
                <span className="truncate">{b.label}</span>
              </a>
            </li>
          ))}
          {items.length === 0 && loaded && (
            <li className="px-2 text-[13px] text-muted">{t("No bookmarks yet. Press + to add one.")}</li>
          )}
        </ul>

        <button type="button" onClick={() => setEditing("new")} title={t("Add bookmark")} aria-label={t("Add bookmark")} className={iconBtn}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => setEditMode(!editMode)}
          title={t(editMode ? "Done editing" : "Edit bookmarks")}
          aria-label={t(editMode ? "Done editing" : "Edit bookmarks")}
          aria-pressed={editMode}
          className={`${iconBtn} ${editMode ? "bg-accent/20 text-accent" : ""}`}
        >
          {editMode ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20h4L19 9l-4-4L4 16v4z" />
              <path d="M13.5 6.5l4 4" />
            </svg>
          )}
        </button>
      </nav>

      {editMode && (
        <p className="border-b border-line bg-accent/10 px-4 py-1.5 text-center text-xs text-accent">
          {t("Tap a bookmark to edit or delete it. Drag to reorder. Press ✓ when you're done.")}
        </p>
      )}

      {menu && (
        <div
          role="menu"
          style={{ left: Math.min(menu.x, (typeof window !== "undefined" ? window.innerWidth : 9999) - 150), top: menu.y }}
          className="fixed z-50 w-36 overflow-hidden rounded-lg border border-line bg-panel py-1 text-sm shadow-2xl shadow-black/25"
        >
          <button role="menuitem" onClick={() => setEditing(menu.index)} className="block w-full px-3 py-1.5 text-left hover:bg-bg">
            {t("Edit…")}
          </button>
          <a role="menuitem" href={items[menu.index]?.url} target="_blank" rel="noreferrer" className="block px-3 py-1.5 hover:bg-bg">
            {t("Open in new tab")}
          </a>
          <button role="menuitem" onClick={() => remove(menu.index)} className="block w-full px-3 py-1.5 text-left text-bad hover:bg-bg">
            {t("Delete")}
          </button>
        </div>
      )}

      {editing !== null && (
        <Editor
          key={String(editing)}
          initial={editing === "new" ? null : items[editing]}
          onSave={save}
          onDelete={editing === "new" ? null : () => remove(editing)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
