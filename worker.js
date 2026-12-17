export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const H = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
    if (request.method === "OPTIONS") return new Response(null, { headers: H });

    // PRICES - Pro muna, pag fail may Free + Paprika backup
    if (path === "/api/prices" || path === "/api/price") {
      let d = null;
      // TRY 1 - CoinGecko Pro mo - may API KEY
      try {
        const r = await fetch("https://pro-api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin&vs_currencies=usd", {
          headers: { "x-cg-pro-api-key": env.COINGECKO_API_KEY }
        });
        const j = await r.json();
        if (j.bitcoin && j.bitcoin.usd) d = j;
      } catch (e) {}
      // TRY 2 - Free CoinGecko pag patay si Pro
      if (!d) {
        try {
          const r2 = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin&vs_currencies=usd");
          const j2 = await r2.json();
          if (j2.bitcoin && j2.bitcoin.usd) d = j2;
        } catch (e) {}
      }
      // TRY 3 - CoinPaprika pag patay pareho
      if (!d) {
        try {
          const ids = { "btc-bitcoin":"bitcoin", "eth-ethereum":"ethereum", "sol-solana":"solana", "bnb-binance-coin":"binancecoin" };
          const out = {};
          for (const [paprikaId, key] of Object.entries(ids)) {
            const r3 = await fetch(`https://api.coinpaprika.com/v1/tickers/${paprikaId}`);
            const j3 = await r3.json();
            out[key] = { usd: j3.quotes.USD.price };
          }
          d = out;
        } catch (e) {}
      }
      if (!d) return new Response(JSON.stringify({ ok:false, error:"Price feed offline" }), { headers: H });
      return new Response(JSON.stringify({ ok:true, data:d }), { headers: H });
    }

    // SCAN - DexScreener - may 2 backup na
    if (path === "/api/scan") {
      const q = url.searchParams.get("q") || "";
      let d = null;
      try {
        const r = await fetch("https://api.dexscreener.com/latest/dex/search?q=" + encodeURIComponent(q));
        const j = await r.json();
        if (j.pairs && j.pairs.length) d = j;
      } catch (e) {}
      if (!d && q.length > 30) {
        try {
          const r2 = await fetch("https://api.dexscreener.com/latest/dex/tokens/" + encodeURIComponent(q));
          const j2 = await r2.json();
          if (j2.pairs && j2.pairs.length) d = j2;
        } catch (e) {}
      }
      if (!d) return new Response(JSON.stringify({ ok:false, error:"No pair found", data:{ pairs:[] } }), { headers: H });
      return new Response(JSON.stringify({ ok:true, data:d }), { headers: H });
    }

    // VERIFY - Register - SAME TABLE MO, SAME ID FORMAT MO
    if (path === "/api/verify/register" && request.method === "POST") {
      try {
        const { owner, hash, filename } = await request.json();
        const id = "BEACON-PHL-" + Math.random().toString(36).slice(2, 7).toUpperCase();
        await env.DB.prepare("INSERT INTO verifications (id, owner, hash, filename, created_at) VALUES (?,?,?,?,?)")
          .bind(id, owner, hash, filename, Date.now()).run();
        return new Response(JSON.stringify({ ok:true, id, hash }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok:false, error:e.message }), { headers: H });
      }
    }

    // VERIFY - Check by ID - D1
    if (path === "/api/verify/check") {
      const id = url.searchParams.get("id") || "";
      try {
        const row = await env.DB.prepare("SELECT * FROM verifications WHERE id=?").bind(id).first();
        if (!row) return new Response(JSON.stringify({ ok:false, error:"Not found in D1" }), { headers: H });
        return new Response(JSON.stringify({ ok:true, data:row }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok:false, error:e.message }), { headers: H });
      }
    }

    // VERIFY - Compare File Hash - D1
    if (path === "/api/verify/compare" && request.method === "POST") {
      try {
        const { id, hash } = await request.json();
        const row = await env.DB.prepare("SELECT * FROM verifications WHERE id=?").bind(id).first();
        if (!row) return new Response(JSON.stringify({ ok:false, error:"ID not found" }), { headers: H });
        const match = row.hash === hash;
        return new Response(JSON.stringify({ ok:true, match, stored:row.hash, provided:hash, data:row }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok:false, error:e.message }), { headers: H });
      }
    }

    return new Response(JSON.stringify({ ok:false, error:"not found" }), { headers: H });
  }
};
