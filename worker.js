    // PRICE - CoinGecko Pro ONLY, Long Tail Hackathon, WALANG Binance
    if (path === "/api/prices" || path === "/api/price" || path === "/api/market") {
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
