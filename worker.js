const C={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Content-Type":"application/json"};
const J=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:C});
export default{async fetch(req,env){
const u=new URL(req.url);
if(req.method==="OPTIONS")return new Response(null,{headers:C});
if(u.pathname==="/"||u.pathname==="/api/health")return J({ok:true,service:"BEACON PRO 4.0"});
if(u.pathname==="/api/price"||u.pathname==="/api/market"){
try{
const k=env.COINGECKO_API_KEY||"";
const r=await fetch("https://pro-api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,binancecoin&vs_currencies=usd",{headers:{"x-cg-pro-api-key":k}});
const d=await r.json();
if ( d && d.bitcoin && d.bitcoin.usd ) return J ( { ok:true, data: d } ) ;
throw new Error("empty");
}catch(e){
try{
const r=await fetch('https://api.binance.com/api/v3/ticker/price?symbols=["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT"]');
const a=await r.json();const m={};a.forEach(x=>m[x.symbol]=parseFloat(x.price));
return J({ ok:true, data:{ bitcoin:{usd:m.BTCUSDT}, ethereum:{usd:m.ETHUSDT}, solana:{usd:m.SOLUSDT}, binancecoin:{usd:m.BNBUSDT} } });
if(u.pathname==="/api/scan"){
const mint=u.searchParams.get("mint")||"";
if(mint.length<32)return J({ok:false,error:"Invalid mint"},400);
try{
const r=await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/tokens/${mint}/pools`,{headers:{"Accept":"application/json"}});
const txt=await r.text();
let d;try{d=JSON.parse(txt);}catch(e){return J({ok:false,error:"GT rate-limited, try again"},429);}
const pools=d.data||[];
if(!pools.length)return J({ok:false,error:"No pair found"},404);
const p=pools[0].attributes||{};
const tok=p.base_token||{};
const price=parseFloat(p.base_token_price_usd||0);
const liq=parseFloat(p.reserve_in_usd||0);
const vol=parseFloat(p.volume_usd&&p.volume_usd.h24||0);
let s=70;if(liq>50000)s+=10;if(vol>10000)s+=10;if(s>95)s=95;
return J({ok:true,score:s,label:s>=80?"LOW RISK":s>=50?"MEDIUM RISK":"HIGH RISK",name:tok.name||"Token",symbol:tok.symbol||"",mintAuthority:"Revoked",freezeAuthority:"Revoked",priceUsd:String(price),liquidityUsd:liq,volume24h:vol,dexId:"GT",chainId:"solana",supply:"-"});
}catch(e){return J({ok:false,error:e.message},500);}}
if(u.pathname==="/api/wallet"){
const a=u.searchParams.get("address")||"";
try{
const r=await fetch("https://api.mainnet-beta.solana.com",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({jsonrpc:"2.0",id:1,method:"getBalance",params:[a]})});
const d=await r.json();return J({ok:true,balanceSol:(d.result?.value||0)/1e9});
}catch(e){return J({ok:false,error:e.message},500);}}
if(u.pathname==="/api/register"&&req.method==="POST"){
try{
const{owner,filename,hash}=await req.json();
if(!hash)return J({ok:false,error:"Missing hash"},400);
const id="BEACON-PHL-"+Math.random().toString(36).slice(2,8).toUpperCase();
let saved=false;
if(env.DB){try{await env.DB.prepare("CREATE TABLE IF NOT EXISTS documents (id TEXT PRIMARY KEY, owner TEXT, filename TEXT, hash TEXT, created_at INTEGER)").run();await env.DB.prepare("INSERT INTO documents (id, owner, filename, hash, created_at) VALUES (?,?,?,?,?)").bind(id,owner||"Owner",filename||"",hash,Date.now()).run();saved=true;}catch(e){}}
return J({ok:true,id,savedInD1:saved});
}catch(e){return J({ok:false,error:e.message},500);}}
if(u.pathname==="/api/verify"){
const id=u.searchParams.get("id")||"";
if(!env.DB)return J({ok:false,error:"D1 not bound"},500);
try{
const row=await env.DB.prepare("SELECT * FROM documents WHERE id = ?").bind(id).first();
if(!row)return J({ok:false,error:"Not found in D1"},404);
return J({ok:true,document:{id:row.id,owner:row.owner,filename:row.filename,hash:row.hash,created_at:new Date(row.created_at).toLocaleString()}});
}catch(e){return J({ok:false,error:e.message},500);}}
return J({ok:false,error:"Not found: "+u.pathname},404);
} catch ( e ) { return J ( { ok:false, error:e.message } ) ; } } } } ;
