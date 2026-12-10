import { config } from "@/lib/config";
import { getMetrics } from "@/lib/metrics";
import Card from "@/components/Card";
import Greeting from "@/components/Greeting";
import WorldClocks from "@/components/WorldClocks";
import SearchBar from "@/components/SearchBar";
import BookmarksBar from "@/components/BookmarksBar";
import Weather from "@/components/Weather";
import Todos from "@/components/Todos";
import Links from "@/components/Links";
import GitHubActivity from "@/components/GitHubActivity";
import KpiCards from "@/components/KpiCards";
import LineChart from "@/components/LineChart";
import BarList from "@/components/BarList";
import OrdersTable from "@/components/OrdersTable";
import { formatValue } from "@/lib/format";
import { T } from "@/components/Prefs";
import Tabs from "@/components/Tabs";
import StocksDashboard from "@/components/stocks/StocksDashboard";

// Re-fetch metrics at most once an hour on Vercel
export const revalidate = 3600;

export default async function Home() {
  const m = await getMetrics();
  const yearRevenue = m.revenueByMonth.reduce((s, d) => s + d.value, 0);

  return (
    <>
    {/* ── Bookmarks bar (full width, stays at the top) ── */}
    <BookmarksBar defaults={config.bookmarks} />

    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Greeting name={config.name} />

      {/* ── Search ─────────────────────────────────── */}
      <SearchBar />

      {/* ── Tabs: Main / Stocks ────────────────────── */}
      <Tabs
        panels={{
          main: (
            <>
            {/* ── World clocks ───────────────────────────── */}
            <WorldClocks cities={config.cities} defaultCustom={config.customCity} />

            {/* ── Personal hub ───────────────────────────── */}
            {/* ── Weather (full row) ─────────────────────── */}
            <Weather cities={config.cities} defaultCustom={config.customCity} />

            <div className="grid gap-4 md:grid-cols-2">
              <Todos />
              <div className="space-y-4">
                <Links links={config.links} />
                {config.githubUsername && <GitHubActivity username={config.githubUsername} />}
              </div>
            </div>

            {/* ── Business metrics ───────────────────────── */}
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">
                <T>Business overview</T>
              </h2>
              <KpiCards kpis={m.kpis} />

              <div className="grid gap-4 lg:grid-cols-3">
                <Card
                  title="Revenue by month"
                  className="lg:col-span-2"
                  action={<span className="text-xs text-muted"><T vars={{ amount: formatValue(yearRevenue, "currency") }}>{"{amount} this year"}</T></span>}
                >
                  <LineChart data={m.revenueByMonth} format="currency" />
                </Card>
                <Card title="Sales by channel">
                  <BarList data={m.salesByChannel} format="currency" />
                </Card>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <Card title="Active users" className="lg:col-span-1">
                  <LineChart data={m.usersByMonth} color="var(--good)" height={260} />
                </Card>
                <Card title="Recent orders" className="lg:col-span-2">
                  <OrdersTable orders={m.recentOrders} />
                </Card>
              </div>
            </div>

            <footer className="pb-4 text-center text-xs text-muted">
              <T>Weather by Open-Meteo · Edit lib/config.js and lib/metrics.js to customize</T>
            </footer>
            </>
          ),
          stocks: <StocksDashboard indices={config.stocks.indices} defaultWatchlist={config.stocks.watchlist} />,
        }}
      />
    </main>
    </>
  );
}
