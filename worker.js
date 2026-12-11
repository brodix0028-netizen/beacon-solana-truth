export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const H = { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" };
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: H });
    }

    // PRICE - para sa Price tab mo
    if (path === "/api/prices" || path === "/api/price" || path === "/api/market") {
      try {
        const r = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin&vs_currencies=usd");
        const d = await r.json();
        if (d && d.bitcoin) {
          return new Response(JSON.stringify({ ok: true, data: d }), { headers: H });
        }
        throw new Error("empty");
      } catch (e) {
        try {
          const r2 = await fetch("https://api.binance.com/api/v3/ticker/price?symbols=[\"BTCUSDT\",\"ETHUSDT\",\"SOLUSDT\",\"BNBUSDT\"]");
          const a = await r2.json();
          const m = {};
          a.forEach(function (x) { m[x.symbol] = parseFloat(x.price); });
          const out = { bitcoin: { usd: m.BTCUSDT }, ethereum: { usd: m.ETHUSDT }, solana: { usd: m.SOLUSDT }, binancecoin: { usd: m.BNBUSDT } };
          return new Response(JSON.stringify({ ok: true, data: out }), { headers: H });
        } catch (e2) {
          return new Response(JSON.stringify({ ok: false, error: e2.message }), { headers: H });
        }
      }
    }

    // SCAN - REAL, parehong endpoint para hindi ka na magkamali
    // Frontend mo tumatawag ng /api/scan?mint=XXX, yung iba /api/solscan?token=XXX
    if (path === "/api/scan" || path === "/api/solscan") {
      const token = url.searchParams.get("mint") || url.searchParams.get("token") || "";
      if (!token || token.length < 32) {
        return new Response(JSON.stringify({ ok: false, error: "Invalid mint" }), { headers: H });
      }
      try {
        const dexRes = await fetch("https://api.dexscreener.com/latest/dex/tokens/" + token);
        const dexJson = await dexRes.json();
        const pair = dexJson.pairs && dexJson.pairs[0] ? dexJson.pairs[0] : null;
        if (!pair) {
          return new Response(JSON.stringify({ ok: false, error: "No DexScreener data for this mint" }), { headers: H });
        }
        const out = {
          ok: true,
          token: token,
          mint: token,
          name: pair.baseToken.name,
          symbol: pair.baseToken.symbol,
          priceUsd: pair.priceUsd,
          liquidityUsd: pair.liquidity ? pair.liquidity.usd : 0,
          volume24h: pair.volume ? pair.volume.h24 : 0,
          marketCap: pair.marketCap || 0,
          dex: pair.dexId,
          pairAddress: pair.pairAddress,
          url: pair.url
        };
        return new Response(JSON.stringify(out), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: H });
      }
    }

    // WALLET - REAL via Solana RPC
    if (path === "/api/wallet") {
      const addr = url.searchParams.get("address") || "";
      try {
        const rpcRes = await fetch("https://api.mainnet-beta.solana.com", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getBalance", params: [addr] })
        });
        const rpcJson = await rpcRes.json();
        const lamports = rpcJson.result ? rpcJson.result.value : 0;
        return new Response(JSON.stringify({ ok: true, address: addr, balance: (lamports / 1000000000) + " SOL", sol: lamports / 1000000000 }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: H });
      }
    }

    // VERIFY - D1
    if (path === "/api/verify") {
      const addr = url.searchParams.get("address") || "";
      try {
        if (env.DB) {
          const row = await env.DB.prepare("SELECT * FROM verifications WHERE address = ?").bind(addr).first();
          if (row) return new Response(JSON.stringify({ ok: true, found: true, data: row }), { headers: H });
        }
        return new Response(JSON.stringify({ ok: true, found: false }), { headers: H });
      } catch (e) {
        return new Response(JSON.stringify({ ok: true, found: false }), { headers: H });
      }
    }

    return new Response("BEACON OK", { status: 200 });
  }
};
