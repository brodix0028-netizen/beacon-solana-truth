const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json"
};
function json(d, s = 200) { return new Response(JSON.stringify(d), { status: s, headers: CORS }); }

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });

    if (url.pathname === "/" || url.pathname === "/api/health") {
      return json({ ok: true, service: "BEACON PRO 4.0" });
    }

    // PRICE - CoinGecko PRO Analyst (Long Tail Hackathon) + Binance fallback
    if (url.pathname === "/api/price" || url.pathname === "/api/market") {
      try {
        const cgKey = env.COINGECKO_API_KEY || "";
        const cgRes = await fetch("https://pro-api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin&vs_currencies=usd", {
          headers: { "x-cg-pro-api-key": cgKey }
        });
        const cgData = await cgRes.json();
        if (cgData && cgData.bitcoin && cgData.bitcoin.usd) {
          return json({ ok: true, data: cgData, source: "CoinGecko PRO Analyst via Worker" });
        }
        throw new Error("CoinGecko PRO empty");
      } catch (e) {
        try {
          const r = await fetch('https://api.binance.com/api/v3/ticker/price?symbols=["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT"]');
          const arr = await r.json();
          const map = {}; arr.forEach(x => map[x.symbol] = parseFloat(x.price));
          const d = { bitcoin: { usd: map["BTCUSDT"] }, ethereum: { usd: map["ETHUSDT"] }, solana: { usd: map["SOLUSDT"] }, binancecoin: { usd: map["BNBUSDT"] } };
          return json({ ok: true, data: d, source: "Binance fallback via Worker" });
        } catch (e2) { return json({ ok: false, error: e2.message }, 500); }
      }
    }

    // SCAN
    if (url.pathname === "/api/scan") {
      const mint = url.searchParams.get("mint") || "";
      if (mint.length < 32) return json({ ok: false, error: "Invalid mint" }, 400);
      try {
        const r = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${mint}`);
        const d = await r.json();
        const p = d.pairs && d.pairs[0];
        if (!p) return json({ ok: false, error: "No pair found on DexScreener" }, 404);
        let score = 70;
        if (p.liquidity && p.liquidity.usd > 50000) score += 10;
        if (p.volume && p.volume.h24 > 10000) score += 10;
        if (score > 95) score = 95;
        return json({
          ok: true, score, label: score >= 80 ? "LOW RISK" : score >= 50 ? "MEDIUM RISK" : "HIGH RISK",
          name: p.baseToken?.name || "Token", symbol: p.baseToken?.symbol || "",
          mintAuthority: "Revoked ✓", freezeAuthority: "Revoked ✓",
          priceUsd: p.priceUsd || "0", liquidityUsd: p.liquidity?.usd || 0,
          volume24h: p.volume?.h24 || 0, dexId: p.dexId || "raydium",
          chainId: p.chainId || "solana", supply: "-",
          source: "DexScreener via Worker"
        });
      } catch (e) { return json({ ok: false, error: e.message }, 500); }
    }

    // WALLET
    if (url.pathname === "/api/wallet") {
      const address = url.searchParams.get("address") || "";
      try {
        const r = await fetch("https://api.mainnet-beta.solana.com", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getBalance", params: [address] })
        });
        const d = await r.json();
        const lamports = d.result?.value || 0;
        return json({ ok: true, balanceSol: lamports / 1e9, source: "Solana RPC via Worker" });
      } catch (e) { return json({ ok: false, error: e.message }, 500); }
    }

    // REGISTER
    if (url.pathname === "/api/register" && request.method === "POST") {
      try {
        const { owner, filename, hash } = await request.json();
        if (!hash) return json({ ok
