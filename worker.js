export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/prices") {
      const r = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin&vs_currencies=usd");
      const d = await r.json();
      return new Response(JSON.stringify({ ok:true, data: d }), { headers: { "Content-Type": "application/json" } });
    }
    return new Response("BEACON OK", { status: 200 });
  }
};
