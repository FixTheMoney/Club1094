// ─────────────────────────────────────────────────────────────
//  Edit this file to make the dashboard yours.
// ─────────────────────────────────────────────────────────────

export const config = {
  // Shown in the greeting ("Good morning, Marc")
  name: "Marc",

  // Weather location (default: Tokyo). Find coordinates on any map site.
  location: {
    label: "Tokyo",
    latitude: 35.6762,
    longitude: 139.6503,
  },

  // World clocks. Use IANA time zone names (e.g. "Asia/Singapore").
  timeZones: [
    { label: "Japan Time", zone: "Asia/Tokyo" },
    { label: "Pacific Time", zone: "America/Los_Angeles" },
    { label: "Eastern Time", zone: "America/New_York" },
    { label: "London Time", zone: "Europe/London" },
  ],
  // Starting choice for the selectable clock (you can change it on the page)
  customTimeZone: "Europe/Paris",

  // Your GitHub username — public activity is shown in the GitHub card.
  // Set to "" to hide the card.
  githubUsername: "vercel",

  // Starting bookmarks for the bar at the top of the page.
  // After the first visit, edits you make on the page are saved in your
  // browser, so changing this list only affects new browsers.
  bookmarks: [
    { label: "Gmail", url: "https://mail.google.com" },
    { label: "Calendar", url: "https://calendar.google.com" },
    { label: "Drive", url: "https://drive.google.com" },
    { label: "YouTube", url: "https://youtube.com" },
    { label: "GitHub", url: "https://github.com" },
    { label: "Vercel", url: "https://vercel.com/dashboard" },
    { label: "Claude", url: "https://claude.ai" },
  ],

  // Quick links
  links: [
    { label: "GitHub", url: "https://github.com" },
    { label: "Vercel", url: "https://vercel.com/dashboard" },
    { label: "Gmail", url: "https://mail.google.com" },
    { label: "Calendar", url: "https://calendar.google.com" },
    { label: "Notion", url: "https://notion.so" },
    { label: "YouTube", url: "https://youtube.com" },
  ],

  // Currency symbol used in the business metrics
  currency: "$",
};
