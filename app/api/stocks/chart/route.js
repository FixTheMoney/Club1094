import { getChart } from "@/lib/stocks";

// GET /api/stocks/chart?symbol=AAPL&range=1mo
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const symbol = params.get("symbol");
  const range = params.get("range") || "1d";
  if (!symbol) return Response.json({ error: "Missing symbol" }, { status: 400 });
  try {
    const chart = await getChart(symbol, range);
    return Response.json(chart, {
      headers: { "Cache-Control": `public, s-maxage=${range === "1d" ? 60 : 900}, stale-while-revalidate=300` },
    });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 502 });
  }
}
