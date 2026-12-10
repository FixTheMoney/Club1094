import { getQuote } from "@/lib/stocks";

// GET /api/stocks/quotes?symbols=AAPL,7203.T,^N225
export async function GET(request) {
  const symbols = [...new Set((new URL(request.url).searchParams.get("symbols") || "")
    .split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 30);

  const results = await Promise.allSettled(symbols.map(getQuote));
  const quotes = {};
  const failed = [];
  results.forEach((r, i) => (r.status === "fulfilled" ? (quotes[symbols[i]] = r.value) : failed.push(symbols[i])));

  return Response.json(
    { quotes, failed },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
  );
}
