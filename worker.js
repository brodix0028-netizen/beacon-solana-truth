export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const H = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" };
    if (request.method === "OPTIONS") return new Response(null, { headers: H });

    if (path === "/api/prices" || path === "/api/price") {
      try {
        const r = await fetch("https://pro-api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin&vs_currencies=usd", {
          headers: { "x-cg-pro-api-key": env.COINGECKO_API_KEY }
        });
        const d = await r.json();
        return new Response(JSON.stringify({ ok: true, data: d }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: H });
      }
    }

    if (path === "/api/scan") {
      const q = url.searchParams.get("q") || "";
      try {
        const r = await fetch("https://api.dexscreener.com/latest/dex/search?q=" + encodeURIComponent(q));
        const d = await r.json();
        return new Response(JSON.stringify({ ok: true, data: d }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: H });
      }
    }

    return new Response(JSON.stringify({ ok: false, error: "not found" }), { headers: H });
  }
}
