"use client";

import { useEffect, useState } from "react";
import Card from "./Card";
import { usePrefs } from "./Prefs";

// English sentence (used as the translation key) for each event type
function describe(e) {
  const p = e.payload || {};
  switch (e.type) {
    case "PushEvent":
      return ["Pushed {n} commit(s) to", { n: p.size ?? p.commits?.length ?? "" }];
    case "PullRequestEvent":
      return [`${p.action === "closed" && p.pull_request?.merged ? "Merged" : cap(p.action)} a pull request in`];
    case "IssuesEvent":
      return [`${cap(p.action)} an issue in`];
    case "IssueCommentEvent":
      return ["Commented on an issue in"];
    case "WatchEvent":
      return ["Starred"];
    case "CreateEvent":
      return [`Created a ${p.ref_type}${p.ref_type === "repository" ? "" : " in"}`];
    case "ForkEvent":
      return ["Forked"];
    case "ReleaseEvent":
      return ["Published a release in"];
    default:
      return [e.type.replace("Event", "")];
  }
}

const cap = (s = "") => s.charAt(0).toUpperCase() + s.slice(1);

function ago(date, locale) {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  const s = (Date.now() - new Date(date)) / 1000;
  if (s < 3600) return rtf.format(-Math.max(1, Math.round(s / 60)), "minute");
  if (s < 86400) return rtf.format(-Math.round(s / 3600), "hour");
  return rtf.format(-Math.round(s / 86400), "day");
}

export default function GitHubActivity({ username }) {
  const { t, locale } = usePrefs();
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`https://api.github.com/users/${username}/events/public?per_page=8`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setEvents)
      .catch(() => setError(true));
  }, [username]);

  return (
    <Card
      title="GitHub activity"
      action={
        <a href={`https://github.com/${username}`} target="_blank" rel="noreferrer" className="text-xs text-accent">
          @{username}
        </a>
      }
    >
      {error && <p className="text-sm text-bad">{t("Couldn't load GitHub activity.")}</p>}
      {!events && !error && <p className="text-sm text-muted">{t("Loading…")}</p>}
      {events && events.length === 0 && <p className="text-sm text-muted">{t("No recent public activity.")}</p>}
      {events && (
        <ul className="space-y-3">
          {events.slice(0, 6).map((e) => (
            <li key={e.id} className="text-sm">
              <p>
                {t(...describe(e))}{" "}
                <a href={`https://github.com/${e.repo.name}`} target="_blank" rel="noreferrer" className="text-accent">
                  {e.repo.name}
                </a>
              </p>
              <p className="text-xs text-muted">{ago(e.created_at, locale)}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
