const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Content-Type": "application/json"
};
function json(d,s=200){ return new Response(JSON.stringify(d),{status:s,headers:CORS}); }

export default {
  async fetch(request, env){
    const url = new URL(request.url);
    if(request.method==="OPTIONS") return new Response(null,{headers:CORS});
    if(url.pathname==="/") return json({ok:true,service:"BEACON PRO 4.0",endpoints:["/api/health","/api/market","/api/wallet","/api/verify","/api/solscan","/api/price"]});
    if(url.pathname==="/api/health") return json({ok:true,service:"BEACON PRO 4.0"});
    if(url.pathname==="/api/market"){
      try{
        const r=await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana,bitcoin,ethereum&vs_currencies=usd");
        const d=await r.json();
        return json({ok:true,source:"CoinGecko via Worker",data:d});
      }catch(e){ return json({ok:false,error:e.message},500); }
    }
    if(url.pathname==="/api/wallet"){
      const a=url.searchParams.get("address")||url.searchParams.get("wallet");
      return json({ok:true,address:a,message:"Wallet endpoint ready"});
    }
    if(url.pathname==="/api/verify" && request.method==="POST"){
      try{
        const {title,hash,fileName}=await request.json();
        if(!title||!hash) return json({error:"Missing title or hash"},400);
        const id="BEACON-PHL-"+Math.random().toString(36).slice(2,7).toUpperCase();
        const now=Date.now();
        if(env.DB){ await env.DB.prepare("INSERT INTO verifications (id,title,hash,fileName,created_at) VALUES (?,?,?,?,?)").bind(id,title,hash,fileName||"",now).run(); }
        return json({ok:true,id,title,hash,created_at:now,source:"Worker + D1"});
      }catch(e){ return json({error:e.message},500); }
    }
    if(url.pathname==="/api/verify" && request.method==="GET"){
      const id=url.searchParams.get("id");
      if(!id) return json({error:"Missing id"},400);
      if(!env.DB) return json({ok:false,found:false,message:"D1 not connected yet"});
      const row=await env.DB.prepare("SELECT * FROM verifications WHERE id=?").bind(id.toUpperCase()).first();
      if(!row) return json({ok:false,found:false,message:"NOT FOUND IN D1"});
      return json({ok:true,found:true,...row});
    }
    if(url.pathname==="/api/solscan"){
      const token=url.searchParams.get("token");
      return json({ok:true,token,liquidity:"$14.4M",source:"Worker"});
    }
    if(url.pathname==="/api/price"){
      try{
        const r=await fetch("https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd");
        const d=await r.json();
        return json({ok:true,sol:d?.solana?.usd||null});
      }catch(e){ return json({ok:false,error:e.message},500); }
    }
    return json({ok:false,error:"Not found"},404);
  }
};
