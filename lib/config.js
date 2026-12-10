// ─────────────────────────────────────────────────────────────
//  Edit this file to make the dashboard yours.
// ─────────────────────────────────────────────────────────────

export const config = {
  // Shown in the greeting ("Good morning, Marc")
  name: "Marc",

  // Cities used by both the world clocks and the weather.
  // Coordinates are for the weather; timezone (IANA name) is for the clock.
  cities: [
    { label: "Tokyo", latitude: 35.6762, longitude: 139.6503, timezone: "Asia/Tokyo" },
    { label: "San Diego", latitude: 32.7157, longitude: -117.1611, timezone: "America/Los_Angeles" },
    { label: "Phoenix", latitude: 33.4484, longitude: -112.074, timezone: "America/Phoenix" },
    { label: "New York", latitude: 40.7128, longitude: -74.006, timezone: "America/New_York" },
    { label: "London", latitude: 51.5072, longitude: -0.1276, timezone: "Europe/London" },
  ],
  // Starting choice for the searchable city in each section.
  // You change it on the page; each section remembers its own choice.
  customCity: { label: "Paris", latitude: 48.8566, longitude: 2.3522, timezone: "Europe/Paris" },

  // Stocks tab. Use Yahoo Finance symbols: US stocks as-is (AAPL),
  // Tokyo stocks with .T (7203.T), indices with ^ (^N225), currencies with =X.
  stocks: {
    // Market overview strip at the top of the tab
    indices: [
      { symbol: "^N225", label: "Nikkei 225" },
      { symbol: "^GSPC", label: "S&P 500" },
      { symbol: "^IXIC", label: "Nasdaq" },
      { symbol: "^DJI", label: "Dow Jones" },
      { symbol: "JPY=X", label: "USD/JPY" },
    ],
    // Starting watchlist (you can add and remove symbols on the page)
    watchlist: ["AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "TSLA", "7203.T", "6758.T", "9984.T"],
  },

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
