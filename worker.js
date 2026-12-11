export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const H = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" };
    if (request.method === "OPTIONS") return new Response(null, { headers: H });

    // PRICES - CoinGecko Pro lang, walang Binance, walang fallback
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

    // SCAN - DexScreener lang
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

    // VERIFY - Register Document - D1
    if (path === "/api/verify/register" && request.method === "POST") {
      try {
        const { owner, hash, filename } = await request.json();
        const id = "BEACON-PHL-" + Math.random().toString(36).slice(2, 7).toUpperCase();
        await env.DB.prepare("INSERT INTO verifications (id, owner, hash, filename, created_at) VALUES (?,?,?,?,?)")
          .bind(id, owner, hash, filename, Date.now()).run();
        return new Response(JSON.stringify({ ok: true, id, hash }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: H });
      }
    }

    // VERIFY - Check by ID - D1
    if (path === "/api/verify/check") {
      const id = url.searchParams.get("id") || "";
      try {
        const row = await env.DB.prepare("SELECT * FROM verifications WHERE id=?").bind(id).first();
        if (!row) return new Response(JSON.stringify({ ok: false, error: "Not found in D1" }), { headers: H });
        return new Response(JSON.stringify({ ok: true, data: row }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: H });
      }
    }

    // VERIFY - Compare File Hash - D1
    if (path === "/api/verify/compare" && request.method === "POST") {
      try {
        const { id, hash } = await request.json();
        const row = await env.DB.prepare("SELECT * FROM verifications WHERE id=?").bind(id).first();
        if (!row) return new Response(JSON.stringify({ ok: false, error: "ID not found" }), { headers: H });
        const match = row.hash === hash;
        return new Response(JSON.stringify({ ok: true, match, stored: row.hash, provided: hash, data: row }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: H });
      }
    }

    return new Response(JSON.stringify({ ok: false, error: "not found" }), { headers: H });
  }
          }
