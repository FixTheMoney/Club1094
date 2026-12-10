import { searchSymbols } from "@/lib/stocks";

// GET /api/stocks/search?q=toyota&lang=en
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") || "").trim();
  if (q.length < 1) return Response.json({ results: [] });
  try {
    const results = await searchSymbols(q, params.get("lang") || "en");
    return Response.json({ results }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
  } catch (e) {
    return Response.json({ results: [], error: String(e.message || e) }, { status: 502 });
  }
}
